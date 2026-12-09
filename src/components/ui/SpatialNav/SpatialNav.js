"use client"

import { useEffect } from "react"

const sections = {
    'navbar': {
        selector: `.topOptions a, #profile`, 
        defaultElement: '#home',
        leaveFor: {
            left: '',
            down: ''
        },
        enterTo: 'default-element'
    },
    'selector': {
        selector: `.switcher button, #profile`,
        leaveFor: {
            left: '#profile',
            down: '',
            right: '@topbar',
            up: '@navbar'
        },
        disabled: true
    },
    'topbar': {
        selector: `#search, .breadcrumb, #viewchanger`, 
        leaveFor: {
            right: '',
            down: '@mainNav'
        },
        defaultElement: '#search'
    },
    'add': {selector: `#add`, leaveFor: {right: "", down: ""}},
    'mainNav': {
        selector: `
            .login a,
            .login button,
            .login input,
            .pageContainer div a:not(.breadcrumb), 
            .pageContainer button:not(#viewchanger):not(#add), 
            .pageContainer input, 
            .folderContainer, 
            .file
        `,
        leaveFor: {
            down: "",
            right: "@add"
        }
    }
}

const SpatialNav = () => {

    useEffect(() => {
        initSpatialNav()

        SpatialNavigation.disableAll = disableAll
        SpatialNavigation.enableAll = enableAll
    }, [])

    const disableAll = (forMessage = false) => {
        for (const [name, config] of Object.entries(sections)) {
            if (name === 'add' && forMessage) continue
            SpatialNavigation.disable(name)
        }
    }

    const enableAll = () => {
        for (const [name, config] of Object.entries(sections)) {
            SpatialNavigation.enable(name)
        }
    }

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

        // Add all sections
        for (const [name, config] of Object.entries(sections)) {
            SpatialNavigation.add(name, config)
        }

        // Create a separate section for every splide track on the page
        document.querySelectorAll('.splide').forEach(elem => {
            SpatialNavigation.add(elem.id, {selector: `#${elem.id} a`, leaveFor: {right: ""}, straightOnly: true})
        })

        SpatialNavigation.makeFocusable('mainNav')
        SpatialNavigation.focus(document.querySelector('#home'))

        document.addEventListener('focus', () => {
            if (document.activeElement.id === 'search') {
                window.scrollTo({top: 0, behavior: 'smooth'})
                return
            }
            if (document.activeElement.closest('.pageContainer') && keyboard) {
                if (document.activeElement.id === 'add') return
                const position = document.activeElement.getBoundingClientRect()
                window.scrollTo({ left: position.left, top: position.top + window.scrollY - (window.innerHeight / 1.75), behavior: 'smooth' })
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