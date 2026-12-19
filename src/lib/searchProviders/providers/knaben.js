"use server"

const knaben = async query => {
    let response = await fetch(`https://api.knaben.org/v2/search?q=${query}&c=2000000,3000000&o=seeders`)
    response = await response.json()

    let finalResults = []
    for (const result of response.hits.slice(0, 25)) {
        let category = result.category
        if (category.includes('TV')) {
            category = 'TV'
        } else if (category.includes('Movies')) {
            category = 'Movie'
        }
        if (!['Movie', 'TV'].includes(category)) {
            continue
        }

        finalResults.push({
            name: result.title,
            link: result.magnetUrl,
            seeders: result.seeders,
            leechers: result.peers,
            type: category
        })
    }

    console.log(finalResults)
    return finalResults
}

export default knaben