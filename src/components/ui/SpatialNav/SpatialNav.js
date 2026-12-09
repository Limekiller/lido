"use client"

import { useEffect } from "react"

const SpatialNav = () => {

    useEffect(() => {
        initSpatialNav()
    }, [])

    /**
     * Helper function to initialize all the spatial nav stuff
     */
    const initSpatialNav = async () => {
        let keyboard

        while (!document.querySelector('script[src="/js/spatialnav.js"]') || typeof SpatialNavigation == "undefined") { 
            await new Promise(resolve => setTimeout(resolve, 500)) 
        }

        SpatialNavigation.uninit()
        SpatialNavigation.init()

        // Create a separate section for every splide track on the page
        document.querySelectorAll('.splide').forEach(elem => {
            SpatialNavigation.add(elem.id, {selector: `#${elem.id} a`, leaveFor: {right: ""}})
        })

        // Create a separate section for the account chooser
        SpatialNavigation.add(
            'selector', {
                selector: `.switcher button, #profile`,
                leaveFor: {
                    left: '',
                    down: ''
                }
            }
        )
        SpatialNavigation.disable('selector')

        // Create a separate (default) section for the sidebar
        SpatialNavigation.add(
            'navbar', {
                selector: `.topOptions a, #profile`, 
                defaultElement: '#home',
                leaveFor: {
                    left: '',
                    down: ''
                },
                enterTo: 'default-element'
            }
        )
        SpatialNavigation.makeFocusable('navbar')
        SpatialNavigation.focus(document.querySelector('#home'))

        SpatialNavigation.add('add', {selector: `#add`})

        // Create a catch-all section for everything else
        SpatialNavigation.add(
            'mainNav', {
            selector: `
                .login a,
                .login button,
                .login input,
                #search,
                .pageContainer a, 
                .pageContainer input, 
                .pageContainer button, 
                .folderContainer, 
                .file
          `
        })
        SpatialNavigation.makeFocusable('mainNav')

        document.addEventListener('focus', () => {
            if (document.activeElement.id === 'search') {
                window.scrollTo({top: 0, behavior: 'smooth'})
                return
            }
            if (document.activeElement.closest('.pageContainer') && keyboard) {
                const position = document.activeElement.getBoundingClientRect()
                window.scrollTo({ left: position.left, top: position.top + window.scrollY - (window.innerHeight / 1.5), behavior: 'smooth' })
            }
        }, true)

        document.addEventListener('keydown', () => {
            keyboard = true;
        })
        document.addEventListener('mousemove', () => {
            keyboard = false;
        })
    }

    return <div></div>
}

export default SpatialNav