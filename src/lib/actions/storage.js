"use server"

import util from 'util'
import { verifySessionAction } from '../auth/lib';
const exec = util.promisify(require('child_process').exec)

export const get = async () => {
    await verifySessionAction();

    const output = await exec(`df -h ${process.env.STORAGE_PATH} | grep "/"`)
    const storageStats = output.stdout.split(/[ ]+/)

    return {
        result: "success",
        data: storageStats
    }
}
