"use client"

import { useState, useEffect } from "react"
import MessageContext from "@/lib/contexts/MessageContext"
import Message from "./Message/Message"

import styles from './MessageContainer.module.scss'

const MessageContainer = ({ children }) => {
    const [messages, setMessages] = useState([])

    const addMessage = data => {
        const id = Date.now()
        SpatialNavigation.disable('contextMenu')
        SpatialNavigation.add(`message-${id}`, {
            selector: `
                #message-${id} button:not(.media-button):not(.thumbnail),
                #message-${id} input,
                #message-${id} a
            `,
            defaultElement: `#message-${id} button`,
            restrict: 'self-only'
        })
        setMessages([...messages, { ...data, id: id }])
    }

    const replaceMessage = data => {
        const id = Date.now()
        SpatialNavigation.disable('contextMenu')
        SpatialNavigation.add(`message-${id}`, {
            selector: `
                #message-${id} button:not(.media-button),
                #message-${id} input
            `,
            defaultElement: `#message-${id} button`
        })
        setMessages([{ ...data, id: id }])
    }

    const popMessage = () => {
        setMessages(messages.slice(0, -1))
    }

    const initSpatialNav = async () => {
        while (typeof SpatialNavigation === 'undefined') {
             await new Promise(resolve => setTimeout(resolve, 100));
        }
        SpatialNavigation.enable('mainNav')
        SpatialNavigation.enable('switcher')
        SpatialNavigation.enable('navbar')

        if (messages.length > 0) {
            SpatialNavigation.disable('mainNav')
            SpatialNavigation.disable('switcher')
            SpatialNavigation.disable('navbar')
            messages.forEach((message, index) => {
                if (index == (messages.length - 1)) {
                    SpatialNavigation.init();
                    SpatialNavigation.enable(`message-${message.id}`);
                    SpatialNavigation.makeFocusable(`message-${message.id}`);
                    SpatialNavigation.focus(document.querySelector(`#message${message.id} button`));
                } else {
                    SpatialNavigation.disable(`message${message.id}`);
                }
            })

            document.body.classList.add('hasMessages')
        }
    }

    useEffect(() => {
        document.body.classList.remove('hasMessages')
        initSpatialNav()

        return () => {
            document.body.classList.remove('hasMessages')
        }
    }, [messages])

    return <MessageContext
        value={{
            addMessage: addMessage,
            replaceMessage: replaceMessage,
            popMessage: popMessage
        }}
    >
        <div className={`
            ${styles.MessageContainer}
            ${messages.length ? styles.enabled : ''}
        `}>
            {messages.map(message => {
                return <Message
                    key={message.id}
                    data={message}
                />
            })}
        </div>
        <div>
            {children}
        </div>
    </MessageContext>
}

export default MessageContainer