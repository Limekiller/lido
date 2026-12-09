"use client"

import { useSession } from "next-auth/react"

import styles from './Navbar.module.scss'
import Link from 'next/link'
import AccountSwitcher from "./AccountSwitcher/AccountSwitcher"

const Navbar = ({ users, hidden = false }) => {
    const session = useSession()

    return <div className={`${styles.Navbar} sidebar ${hidden ? styles.hidden : ''}`}>
        <div className={`${styles.topOptions} topOptions`}>
            <Link href='/' id='home'><span className="material-icons">cottage</span></Link>
            <div className={styles.divider} />
            <Link href='/movies' id='movies'><span className="material-icons">theaters</span></Link>
            <Link href='/tv'><span className="material-icons">tv</span></Link>
            <div className={styles.divider} />
            <Link href='/downloads'><span className="material-icons">cloud_download</span></Link>
            {session.data.user.admin ? <Link href='/settings'><span className="material-icons">settings</span></Link> : ""}
        </div>
        <div className={styles.bottomOptions}>
            <AccountSwitcher users={users} />
        </div>
    </div>
}

export default Navbar