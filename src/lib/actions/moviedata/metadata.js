"use server"

import { verifySessionAction } from "@/lib/auth/lib"
import { getSeasonEpisodeFromTitle } from "@/lib/client/lib"

const getFirstResultByYear = (results, year) => {
    for (const result of results) {
        if (result.media_type === 'person') continue
        if (result.release_date && result.release_date.includes(year)) {
            return result
        }
    }
}

export const fileInfo = async fullTitle => {
    await verifySessionAction();
    
    // Get filename if path is absolute
    fullTitle = decodeURI(fullTitle).split('/').slice(-1).join()
    // Remove file extension
    fullTitle = fullTitle.split('.')
    if (fullTitle.length > 1) {
        fullTitle = fullTitle.slice(0, -1).join('.')
    } else {
        fullTitle = fullTitle[0]
    }
    // Split at any four-digit numbers and get first part
    let title = fullTitle.split(/[0-9]{4}/)[0]
    let year = fullTitle.split(title)[1]?.slice(0, 4)

    let season
    let episode
    if (year == '' || year == '1080') {
        year = ''
        const results = getSeasonEpisodeFromTitle(fullTitle)
        if (results) {
            season = results.season
            episode = results.episode
        }
    }

    // Replace periods with spaces
    title = title.replaceAll('.', ' ')

    let TMDBLink = `https://api.themoviedb.org/3/search/multi?query=${encodeURIComponent(title)}`
    let data = await fetch(TMDBLink, {
        headers: {
            'Authorization': `Bearer ${process.env.TMDB_API_KEY}`
        }
    })

    data = await data.json()

    if (year) {
        data = getFirstResultByYear(data.results, year)
    } else {
        for (const result of data.results) {
            if (result.media_type === 'person') continue
            data = result
            break
        }
    }

    // If it's an episode, let's also get data for the specific episode
    const seriesId = data?.id
    if (season && episode) {
        let episodeData = await fetch(`https://api.themoviedb.org/3/tv/${seriesId}/season/${season}/episode/${episode}`, {
            headers: {
                'Authorization': `Bearer ${process.env.TMDB_API_KEY}`
            }
        })
        episodeData = await episodeData.json()
        data.episodeData = episodeData
    }

    return data
}