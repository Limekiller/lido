const s_e_regex = /s[0-9]{2}\s?e[0-9]{2}/i

export const getTimestampFromDuration = duration => {
    const hours = (Math.floor(duration / 3600)).toString()
    const minutes = (Math.floor(duration / 60) - (hours * 60)).toString()
    const seconds = Math.round(duration % 60).toString()
    return `${hours.padStart(2, '0')}:${minutes.padStart(2, '0')}:${seconds.padStart(2, 0)}`
}

export const getSeasonEpisodeFromTitle = title => {
    let episodeString = s_e_regex.exec(title)
    if (episodeString && episodeString[0]) {
        episodeString = episodeString[0].toLowerCase()
        const season = parseInt(episodeString.split('e')[0].slice(1, 3))
        const episode = parseInt(episodeString.split('e')[1])
        return {season: season, episode: episode}
    }

    return false
}

export const guessDataFromTitle = fullTitle => {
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

    // also split on sXeY info if present
    title = title.split(s_e_regex)[0]

    let season = null
    let episode = null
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

    return {
        title: title,
        year: year,
        season: season,
        episode: episode
    }
}

export const clientLibFunctions = {
    getTimestampFromDuration: getTimestampFromDuration,
    guessDataFromTitle: guessDataFromTitle
}