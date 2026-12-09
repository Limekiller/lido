export const getTimestampFromDuration = duration => {
    const hours = (Math.floor(duration / 3600)).toString()
    const minutes = (Math.floor(duration / 60) - (hours * 60)).toString()
    const seconds = Math.round(duration % 60).toString()
    return `${hours.padStart(2, '0')}:${minutes.padStart(2, '0')}:${seconds.padStart(2, 0)}`
}

export const getSeasonEpisodeFromTitle = title => {
    const name = title.split(/s[0-9]{2}\s?e[0-9]{2}/i)[0]

    const episodeString = title.split(name)[1].slice(0, 6).toLowerCase()
    if (episodeString) {
        const season = episodeString.split('e')[0].slice(1, 3)
        const episode = episodeString.split('e')[1]
        return [season, episode]
    }

    return [false, false]
}

export const clientLibFunctions = {
    getTimestampFromDuration: getTimestampFromDuration,
    getSeasonEpisodeFromTitle: getSeasonEpisodeFromTitle
}