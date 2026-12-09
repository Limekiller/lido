export const getTimestampFromDuration = duration => {
    const hours = (Math.floor(duration / 3600)).toString()
    const minutes = (Math.floor(duration / 60) - (hours * 60)).toString()
    const seconds = Math.round(duration % 60).toString()
    return `${hours.padStart(2, '0')}:${minutes.padStart(2, '0')}:${seconds.padStart(2, 0)}`
}

export const getSeasonEpisodeFromTitle = title => {
    const s_e_regex = /s[0-9]{2}\s?e[0-9]{2}/i
    let episodeString = s_e_regex.exec(title)
    if (episodeString[0]) {
        episodeString = episodeString[0].toLowerCase()
        const season = parseInt(episodeString.split('e')[0].slice(1, 3))
        const episode = parseInt(episodeString.split('e')[1])
        return {season: season, episode: episode}
    }

    return false
}

export const clientLibFunctions = {
    getTimestampFromDuration: getTimestampFromDuration,
    getSeasonEpisodeFromTitle: getSeasonEpisodeFromTitle
}