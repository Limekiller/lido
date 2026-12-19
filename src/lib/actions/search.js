"use server"

import searchProviders from "@/lib/searchProviders/searchProviders"
import { verifySessionAction } from "../auth/lib";

export const search = async (query, source = 0) => {
    await verifySessionAction();

    let sourceFunc = "knaben";
    switch (source) {
        case 0:
            sourceFunc = "knaben";
            break;
        case 1:
            sourceFunc = "piratebay";
            break;
    }

    let results = []
    try {
        results = await searchProviders[sourceFunc](query)
    } catch (error) {
        return {
            result: "error",
            data: []
        }
    }

    return {
        result: "success",
        data: results
    }
}
