"use client"

import { useState, useEffect, useContext, useRef } from 'react'
import MessageContext from '@/lib/contexts/MessageContext'

import styles from './NextVideoTimer.module.scss'
import PlayerWrapper from '../PlayerWrapper'

const NextVideoTimer = ({
    player,
    nextEpisode
}) => {
    const timerRef = useRef();
    const messageFunctions = useContext(MessageContext)

    const [show, setShow] = useState(false)
    const [userInput, setUserInput] = useState(false)

    useEffect(() => {
        const reportUserActivity = () => {
            if (player.duration - player.currentTime < 40) {
                setUserInput(true)
                setShow(false)
            }
        }

        const timeLeftChecker = e => {
            if (!nextEpisode || userInput || !player.duration) return
            if (player.duration - player.currentTime > 40) return

            setShow(true)
            timerRef.current.addEventListener('animationend', () => {
                clearInterval(nextEpChecker)
                messageFunctions.replaceMessage({
                    title: nextEpisode.name,
                    body: <PlayerWrapper
                        fileId={nextEpisode.id}
                        name={nextEpisode.name}
                        mimetype={nextEpisode.mimetype}
                        metadata={JSON.parse(nextEpisode.metadata)}
                    />,
                    hideBoilerplate: true
                })
                setTimeout(() => document.querySelector(`#playVideo`).click(), 5000)
            })
        }

        document.addEventListener('mousemove', reportUserActivity)
        document.addEventListener('keydown', reportUserActivity)
        const nextEpChecker = setInterval(timeLeftChecker, 2000)

        return () => {
            clearInterval(nextEpChecker)
            document.removeEventListener('mousemove', reportUserActivity)
            document.removeEventListener('keydown', reportUserActivity)
        }
    }, [nextEpisode, userInput])

    return nextEpisode && show ? <div className={`${styles.NextVideoTimer}`}>
        <span><b>Up next:</b> {
            JSON.parse(nextEpisode.metadata).episodeData ?
                `S${JSON.parse(nextEpisode.metadata).episodeData.season_number}E${JSON.parse(nextEpisode.metadata).episodeData.episode_number} ${JSON.parse(nextEpisode.metadata).episodeData.name}` :
                JSON.parse(nextEpisode.metadata).name || nextEpisode.name
        }
        </span>
        <div ref={timerRef} className={styles.timer}></div>
    </div>
        : ""
}

export default NextVideoTimer