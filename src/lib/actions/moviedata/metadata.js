"use server"

import { verifySessionAction } from "@/lib/auth/lib"
import { guessDataFromTitle } from "@/lib/client/lib"

const getFirstResultByYear = (results, year) => {
    for (const result of results) {
        if (result.media_type === 'person') continue
        if (result.release_date && result.release_date.includes(year)) {
            return result
        }
    }
}

export const fileInfo = async (fullTitle, authenticated = false) => {
    await verifySessionAction(authenticated);
    
    const metadata = guessDataFromTitle(fullTitle)

    let TMDBLink = `https://api.themoviedb.org/3/search/multi?query=${encodeURIComponent(metadata.title)}`
    let data = await fetch(TMDBLink, {
        headers: {
            'Authorization': `Bearer ${process.env.TMDB_API_KEY}`
        }
    })

    data = await data.json()

    if (metadata.year) {
        data = getFirstResultByYear(data.results, metadata.year)
    } else {
        for (const result of data.results) {
            if (result.media_type === 'person') continue
            data = result
            break
        }
    }

    // If it's an episode, let's also get data for the specific episode
    const seriesId = data?.id
    if (metadata.season && metadata.episode) {
        let episodeData = await fetch(`https://api.themoviedb.org/3/tv/${seriesId}/season/${metadata.season}/episode/${metadata.episode}`, {
            headers: {
                'Authorization': `Bearer ${process.env.TMDB_API_KEY}`
            }
        })
        episodeData = await episodeData.json()
        data.episodeData = episodeData
    }

    return data
}