import { prisma } from '@/lib/prisma'
import fs from 'fs-extra'
import Zip from 'adm-zip'
import { getRootCategory } from '@/lib/actions/category';
import { getSeasonEpisodeFromTitle } from '@/lib/client/lib';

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

const getSubsFromSubsource = async (id, name, categoryId, downloadId) => {
    // strip extension from name, if necessary
    const split = name.split('.')
    name = split[0]
    if (split.length > 1) {
        name = split.slice(0, -1).join('.')
    }

    // Get search results and select the first one
    
    const rootCat = await getRootCategory(categoryId)
    const type = rootCat ? 'series' : 'movie';
    let url = `https://api.subsource.net/api/v1/movies/search?searchType=text&q=${name}&type=${type}`

    let season = 1
    let episode = 0
    if (type === 'series') {
        const epInfo = getSeasonEpisodeFromTitle(name)
        if (epInfo) {
            season = epInfo.season
            episode = epInfo.episode
            if (season) {
                url = url += `&season=${season}`
            }
        }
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

    // Get subtitle search results for the movie ID and select the first one
    let searchResults = await fetch(`https://api.subsource.net/api/v1/subtitles?movieId=${movieId}&language=english`, {
        headers: {
            "X-API-Key": process.env.SUBSOURCE_API_KEY
        }
    })
    searchResults = await searchResults.json()
    if (searchResults.data.length === 0) {
        return false
    }
    const subId = searchResults.data[0].subtitleId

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

    // Extract SRT entries, and get first if it's a movie and the episode number if it's a series
    const zip = new Zip(`${tempPathName}/subtitles-${id}.zip`)
    const subtitleFiles = zip.getEntries().filter(
        e => !e.isDirectory && e.entryName.toLowerCase().endsWith('.srt')
    )
    subtitleFiles.sort((a, b) => a.entryName.localeCompare(b.entryName));
    const subtitleFile = subtitleFiles[type === 'series' && episode ? episode - 1 : 0] ?? null

    if (!subtitleFile) {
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
