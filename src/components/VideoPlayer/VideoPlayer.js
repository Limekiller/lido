"use client"

import '@videojs/react/video/skin.css';
import { Video, VideoSkin } from '@videojs/react/video';

import { useSession } from 'next-auth/react'
import { useEffect, useState, useRef, useContext, useCallback, useLayoutEffect } from 'react'
import MessageContext from '@/lib/contexts/MessageContext'
import ToastContext from '@/lib/contexts/ToastContext'

import styles from './VideoPlayer.module.scss'
import Overlay from './Overlay/Overlay'
import NextVideoTimer from './NextVideoTimer/NextVideoTimer'
import TimestampSelector from './TimestampSelector/TimestampSelector'

import { addToWatchLog } from '@/lib/actions/user/file'
import { Hotkey } from '@videojs/react';

const VideoPlayer = ({
    fileId,
    mimetype,
    metadata,
    name,
    partyModeActive = false,
    roomId,
    partyListeners,
    lastAction,
    usePlayer,
    chatOpen = false
}) => {
    const player = usePlayer();
    const session = useSession()
    const messageFunctions = useContext(MessageContext)
    const toastFunctions = useContext(ToastContext)
    const subtitlesEnabled = useRef(false)
    const videoEl = useRef()

    const [showOverlay, setShowOverlay] = useState(true)
    const [nextEpisode, setNextEpisode] = useState(null)
    const [thumbnailsActive, setthumbnailsActive] = useState(false)

    const reportUserActivity = () => {
        // In VideoJS 10, the equivalent to "reportUserActivity" returns a callback
        // that then has to be called in order to hide the controls. Come ON dude!
        const comeOn = player.requestControlsLock()
        comeOn()
    }

    const keyDownHandler = e => {
        if (document.querySelector('.videoPlayer').classList.contains('showingOverlay') && e.code !== 'Space') return
        if (document.activeElement.tagName === 'INPUT') return

        reportUserActivity()
        document.querySelector('.video-controls').classList.add('tv-control')
        const currTime = player.currentTime

        switch (e.code) {
            case "Space":
                e.preventDefault()
                player.paused ? player.play() : player.pause()
                document.querySelector(`#playVideo`).focus()
                break;

            case "Enter":
                if (document.querySelector('.timestampSelector').classList.contains('active')) break
                e.preventDefault()
                player.pause()
                document.querySelector(`#playVideo`).focus()
                break;

            case "ArrowUp":
                setthumbnailsActive(true)
                break;

            case "ArrowDown":
                if (document.querySelector('.timestampSelector').classList.contains('active')) {
                    setthumbnailsActive(false)
                } else {
                    toastFunctions.createToast({
                        message: `Subtitles ${subtitlesEnabled.current ? 'disabled' : 'enabled'}`
                    })
                    setSubtitles()
                }
                break;

            case "ArrowLeft":
                if (document.querySelector('.timestampSelector').classList.contains('active')) break;
                player.seek(currTime - (player.duration / 50))
                break;

            case "ArrowRight":
                if (document.querySelector('.timestampSelector').classList.contains('active')) break;
                player.seek(currTime + (player.duration / 50))
                break;

            default:
                break;
        }
    }

    const setSubtitles = () => {
        subtitlesEnabled.current = !subtitlesEnabled.current
        document.querySelector('.media-captions-button').click()
    }
    
    // Init player
    useEffect(() => {
        if (!player.target) return;
        if (!partyModeActive) player.play()

        const video = document.querySelector('video');
        video.addEventListener('pause', () => {
            if (video.seeking) return
            setthumbnailsActive(false)
            setShowOverlay(1)
            if (partyListeners) {
                partyListeners.pause()
            }
        })
        video.addEventListener('play', () => {
            if (document.querySelector('video').classList.contains('hasInitiatedPlay')) {
                setShowOverlay(0)
            }
            if (partyListeners) {
                partyListeners.play()
            }
        })
        video.addEventListener('seeked', () => {
            if (partyListeners) {
                partyListeners.seek(player.currentTime)
            }
        })
        video.addEventListener('touchend', reportUserActivity)

        // Disabling this the way the docs say doesn't actually work unsurprisingly
        document.querySelector('.media-context-menu-popup')?.remove()
        document.querySelector('.media-time-toggle').disabled = true;
    }, [player.target])

    // Set focus to play button when the overlay appears
    useEffect(() => {
        if (showOverlay) document.querySelector(`#playVideo`)?.focus()
    }, [showOverlay])

    // Init component
    useEffect(() => {
        const getNextEpisode = async () => {
            let download = await fetch(`/api/file/${fileId}/download`)
            download = await download.json()
            download = download.data

            let nextFile = null
            for (let i = 0; i < download['File']?.length; i++) {
                if (download['File'][i].id === fileId) {
                    nextFile = download['File']?.[i + 1]
                    break
                }
            }

            if (nextFile) setNextEpisode(nextFile)
        }
        getNextEpisode()

        // Add a duplicate to the history so we can close the window when going back in the browser
        // without also going back a page
        window.history.pushState(null, "", window.location.href)
        window.addEventListener('popstate', messageFunctions.popMessage)

        // We have to add the listener to the entire document because of the way lido-android works
        document.addEventListener('keydown', keyDownHandler)

        SpatialNavigation.disable('add')
        document.body.classList.add('videoPlaying')

        const timeout = setTimeout(() => {
            addToWatchLog(session.data.user.id, fileId)
        }, 3e4);
    
        return () => {
            document.removeEventListener('keydown', keyDownHandler)
            window.removeEventListener('popstate', messageFunctions.popMessage)
            SpatialNavigation.enable('add')
            document.body.classList.remove('videoPlaying')
            clearTimeout(timeout)
        }
    }, [])

    // Seems to be needed to unload the video from memory?
    // VideoJS 10 docs say that this gets done automatically but apparently not
    // What a surprise that this vibecoded bullshit sucks ass
    useLayoutEffect(() => {
        return () => {
            if (player.target && videoEl.current) {
                videoEl.current.removeAttribute('src')
                videoEl.current.load()
                videoEl.current.remove()
                player.destroy()
            }
        };
    }, []);

    // party control via ws
    useEffect(() => {
        switch (lastAction?.action) {
            case "play":
                player.play()
                setShowOverlay(false)
                break;
            case "pause":
                player.pause()
                break;
            case "seek":
                if (lastAction.args?.seekTime) {
                    player.seek(lastAction.args.seekTime)
                } else {
                    if (!player.paused) partyListeners.play()
                    partyListeners.seek(player.currentTime)
                }

            default:
                break;
        }
    }, [lastAction])

    return <div
        className={`
            ${styles.VideoPlayer} 
            ${partyModeActive ? 'partyModeActive' : ''}
            ${showOverlay ? 'showingOverlay' : ''}
            ${thumbnailsActive ? 'thumbnailsActive' : ''}
            videoPlayer
        `}
        onMouseMove={() => document.querySelector('.video-controls').classList.remove('tv-control')}
    >
        <div 
            style={{ 
                width: chatOpen ? 'calc(100vw - 270px)' : '100vw',
                height: '100vh'
            }}
        >
            <NextVideoTimer
                player={player}
                nextEpisode={nextEpisode}
            />

            <TimestampSelector
                mimetype={mimetype}
                fileId={fileId}
                duration={player.duration}
                playerRef={player}
                active={thumbnailsActive}
            />

            <VideoSkin className="app-video-player">
                <Overlay
                    player={player}
                    show={showOverlay}
                    metadata={metadata}
                    fileId={fileId}
                    name={name}
                    partyModeActive={partyModeActive}
                    mimetype={mimetype}
                    setShowOverlay={setShowOverlay}
                />

                <Video
                    className='video-js'
                    preload="auto"
                    id='video'
                    autoPlay={partyModeActive ? false : true}
                    crossOrigin="anonymous"
                    ref={videoEl}
                >
                    <track kind="captions" src={`/api/subtitles?id=${fileId}`} srcLang="en" />
                    <source
                        src={`/api/video/${fileId}?mime=${mimetype}` + (roomId ? `&room=${roomId}` : "")}
                    />

                    // The new, fucking terrible, vibecoded Video.js doesn't provide any way to deregister key listeners
                    // unless you want to essentially build your own player from scratch. So I just override all of the defaults
                    // with an action that does nothing and it works great! Fuck you Video.js and your dumbass pathetic loser
                    // developers. Do you need the bobot to fuck your wife?
                    <Hotkey keys="ArrowUp" action="speedUp" value={0} />
                    <Hotkey keys="ArrowDown" action="speedUp" value={0} />
                    <Hotkey keys="ArrowRight" action="speedUp" value={0} />
                    <Hotkey keys="ArrowLeft" action="speedUp" value={0} />
                </Video>
            </VideoSkin>
        </div>
    </div>
}

export default VideoPlayer