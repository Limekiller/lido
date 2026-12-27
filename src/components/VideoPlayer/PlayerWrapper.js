"use client"

import { Container, createPlayer, Gesture } from '@videojs/react';
import { videoFeatures } from '@videojs/react/video';
import VideoPlayer from './VideoPlayer';

const { Player, usePlayer } = createPlayer({ features: videoFeatures });

// Dumbass useless wrapper class that we didn't use to need until VideoJS shit everything up
// with their awful slop bullshit

const PlayerWrapper = ({
    fileId,
    mimetype,
    metadata,
    name,
    partyModeActive = false,
    roomId,
    partyListeners,
    lastAction,
    chatOpen = false
}) => {

    return <Player>
        <Container>
            <Gesture type="tap" region="center" action="speedUp" value={0} />
            <Gesture type="doubletap" region="left" action="toggleFullscreen" />
            <Gesture type="doubletap" region="right" action="toggleFullscreen" />

            <VideoPlayer
                usePlayer={usePlayer}
                fileId={fileId}
                name={name}
                mimetype={mimetype}
                metadata={metadata}
                partyModeActive={partyModeActive}
                roomId={roomId}
                partyListeners={partyListeners}
                lastAction={lastAction}
                chatOpen={chatOpen}
            />
        </Container>
    </Player>
}

export default PlayerWrapper