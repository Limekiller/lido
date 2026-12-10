import { prisma } from '@/lib/prisma'
import fs from 'fs-extra'
import Zip from 'adm-zip'
import { getRootCategory } from '@/lib/actions/category';
import { guessDataFromTitle } from '@/lib/client/lib';

/**
 * Convert SRT to VTT
 * Thanks to https://github.com/silviapfeiffer
 **/
const srt2webvtt = (data) => {
    let srt = data.replace(/\r+/g, '');
    srt = srt.trim();
    const cuelist = srt.split('\n\n');
    let result = "";
    if (cuelist.length > 0) {
        result += "WEBVTT\n\n";
        for (let i = 0; i < cuelist.length; i++) {
            result += convertSrtCue(cuelist[i]);
        }
    }
    return result;
};

const convertSrtCue = (caption) => {
    let cue = "";
    const s = caption.split(/\n/);
    while (s.length > 3) {
        for (let i = 3; i < s.length; i++) {
            s[2] += `\n${s[i]}`;
        }
        s.splice(3, s.length - 3);
    }
    let line = 0;
    if (!s[0].match(/\d+:\d+:\d+/) && s[1].match(/\d+:\d+:\d+/)) {
        cue += `${s[0].match(/\w+/)}\n`;
        line += 1;
    }
    if (s[line].match(/\d+:\d+:\d+/)) {
        const m = s[1].match(/(\d+):(\d+):(\d+)(?:,(\d+))?\s*--?>\s*(\d+):(\d+):(\d+)(?:,(\d+))?/);
        if (m) {
            cue += `${m[1]}:${m[2]}:${m[3]}.${m[4]} --> ${m[5]}:${m[6]}:${m[7]}.${m[8]}\n`;
            line += 1;
        } else {
            return "";
        }
    } else {
        return "";
    }
    if (s[line]) {
        cue += `${s[line]}\n\n`;
    }
    return cue;
}

const getImdbId = async (id) => {
    let savedMetadata = null
    const result = await prisma.file.findUnique({where: { id: id }, select: { metadata: true }})
    if (result && result.metadata) {
        try {
            savedMetadata = JSON.parse(result.metadata)
        } catch {}
    }

    let imdbId = null
    if (savedMetadata) {
        let tmdbResults = await fetch(`https://api.themoviedb.org/3/movie/${savedMetadata.id}/external_ids`, {
            headers: {
                "Authorization": `Bearer ${process.env.TMDB_API_KEY}`
            }
        })
        tmdbResults = await tmdbResults.json()
        imdbId = tmdbResults.imdb_id
    }

    return imdbId
}

const getBestSubMatch = (searchResults, ourRelease, type, season = 0, episode = 0) => {
    season = String(season).padStart(2, 0)
    episode = String(episode).padStart(2, 0)

    // Try to match exact release
    let subId = null
    for (let result of searchResults.data) {
        if (result.releaseInfo.includes(ourRelease)) {
            subId = result.subtitleId
            break
        }
    }
    // We couldn't? If it's a series, try to get one that includes the s_e_ info
    // Otherwise, just get the first one
    if (!subId) {
        subId = searchResults.data[0].subtitleId
        if (type === 'series') {
            for (let result of searchResults.data) {
                if (result.releaseInfo[0].toLowerCase().includes(`s${season}e${episode}`)) {
                    subId = result.subtitleId
                    break
                }
            }
        }
    }
    return subId
}

const getSubsFromSubsource = async (id, name, categoryId, downloadId) => {

    let url = `https://api.subsource.net/api/v1/movies/search`
    const metadata = guessDataFromTitle(name)
    const rootCat = await getRootCategory(categoryId)
    const type = rootCat ? 'series' : 'movie';
    const download = await prisma.download.findUnique({where: {id: downloadId}})

    // First, try to get the IMDB ID from the saved metadata so we can get the exact movie or show
    const imdbId = await getImdbId(id)
    if (imdbId) {
        url += `?searchType=imdb&imdb=${imdbId}`
    } else {
        // We couldn't get the IMDB ID... Let's use the parsed title as before
        url += `?searchType=text&q=${metadata.title}`
    }
    url += `&type=${type}`

    if (type === 'series' && metadata.season) {
        url += `&season=${metadata.season}`
    }

    let movieResults = await fetch(url, {
        headers: {
            "X-API-Key": process.env.SUBSOURCE_API_KEY
        }
    })
    movieResults = await movieResults.json()
    if (movieResults.data.length === 0) {
        return false
    }
    const movieId = movieResults.data[0].movieId

    // Get subtitle search results for the movie ID
    let searchResults = await fetch(`https://api.subsource.net/api/v1/subtitles?movieId=${movieId}&language=english`, {
        headers: {
            "X-API-Key": process.env.SUBSOURCE_API_KEY
        }
    })
    searchResults = await searchResults.json()
    if (searchResults.data.length === 0) {
        return false
    }
    const subId = getBestSubMatch(
        searchResults, 
        download.name, 
        type, 
        metadata.season, 
        metadata.episode
    )

    // Unfortunately it provides downloads as a .zip containing the subtitle files, so we have to download it,
    // write it to disk, extract the entry we want and THEN convert it to vtt for videojs

    // Download zip to disk
    let subtitles = await fetch(`https://api.subsource.net/api/v1/subtitles/${subId}/download`, {
        headers: {
            "X-API-Key": process.env.SUBSOURCE_API_KEY
        }
    })
    subtitles = await subtitles.arrayBuffer()
    const tempPathName = `${process.env.STORAGE_PATH}/temp/subtitles-${id}`
    fs.mkdirSync(tempPathName)
    fs.writeFileSync(`${tempPathName}/subtitles-${id}.zip`, Buffer.from(subtitles))

    // Extract SRT entries
    const zip = new Zip(`${tempPathName}/subtitles-${id}.zip`)
    const subtitleFiles = zip.getEntries().filter(
        e => !e.isDirectory && e.entryName.toLowerCase().endsWith('.srt')
    )
    subtitleFiles.sort((a, b) => a.entryName.localeCompare(b.entryName));
    // If there's multiple files and it's a series, get the episodeth-entry. Otherwise just get the first one
    let subtitleFile = subtitleFiles[0] ?? null
    if (subtitleFiles.length > 1 && type === 'series') {
        subtitleFile = subtitleFiles[metadata.episode ? metadata.episode - 1 : 0] ?? null
    }

    if (!subtitleFile) {
        fs.rmSync(tempPathName, { recursive: true, force: true })
        return false
    }

    // Convert to .vtt and write to disk and database
    const subtitleData = zip.readAsText(subtitleFile)
    const vttData = srt2webvtt(subtitleData)
    const storedSubFile = await prisma.file.create({
        data: {
            name: `${name}.vtt`,
            categoryId: categoryId,
            downloadId: downloadId,
            mimetype: "text/vtt",
            area: "subtitles",
            parentId: id
        }
    })
    fs.writeFileSync(`${process.env.STORAGE_PATH}/subtitles/${storedSubFile.id}.vtt`, vttData)

    fs.rmSync(tempPathName, { recursive: true, force: true })
    return vttData
}

export const GET = async req => {
    const searchParams = req.nextUrl.searchParams
    const id = searchParams.get('id')

    const subTitleFile = await prisma.file.findFirst({
        where: {
            parentId: id,
            area: "subtitles"
        }
    })

    if (subTitleFile) {
        const buffer = fs.readFileSync(`${process.env.STORAGE_PATH}/subtitles/${subTitleFile.id}.vtt`)
        return new Response(buffer, {
            headers: {
                'content-type': 'text/vtt'
            }
        })
    } else {
        // No subtitles found--let's see if we can find and download some from subsource
        const movieFile = await prisma.file.findUnique({
            where: {
                id: id
            }
        })

        let title = movieFile.name
        try {
            title = JSON.parse(movieFile.metadata).metadata.title
        } catch (error) {}

        const subData = await getSubsFromSubsource(id, title, movieFile.categoryId, movieFile.downloadId)
        if (subData) {
            return new Response(Buffer.from(subData), {
                headers: {
                    'content-type': 'text/vtt'
                }
            })
        }
    }

    return Response.json({
        result: "error",
        data: {
            message: "No subtitles found"
        }
    }, { status: 404 })
}
