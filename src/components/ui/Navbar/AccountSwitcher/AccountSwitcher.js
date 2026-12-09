import { useEffect, useState } from "react"
import { useSession, signIn, signOut } from "next-auth/react"
import Link from 'next/link'

import styles from './AccountSwitcher.module.scss'

const AccountSwitcher = ({ users }) => {
    const session = useSession()

    const [active, setActive] = useState(false)

    useEffect(() => {
        if (active) {
            // SpatialNavigation.setDefaultSection('switchNav')
            SpatialNavigation.enable('selector')
        } else {
            SpatialNavigation.disable('selector')
        }
    }, [active])

    return <div 
        className={styles.AccountSwitcher}
        onMouseEnter={() => setActive(true)}
        onMouseLeave={() => setActive(false)}
        onFocus={() => setActive(true)}
        onBlur={() => setActive(false)}
    >
        <Link 
            title="Profile settings"
            id="profile"
            href={session.data.user.originalSignIn && session.data.user.id !== -1 ? '/profile' : '#'}
            className={styles.profile}
            style={{
                position: 'relative',
                zIndex: 2
            }}
        >
            <img alt="User profile image" src={session.data.user.image ? `/api/file/${session.data.user.image}` : '/images/user.jpg'} />
        </Link>

        <div inert={!active} className={`${styles.switcher} ${active ? styles.active : ''} switcher`}>
            {users.map(user => {
                if (user.id === session.data.user.id) {
                    return
                }
                return <button 
                    title={`Switch to ${user.name}`}
                    key={user.id}  
                    className={`${styles.account} ${styles.profile} unstyled`}
                    onClick={() => signIn('account-switch', {id: user.id})}
                >
                    <img src={user.image ? `/api/file/${user.image}` : '/images/user.jpg'} alt={`User avatar for ${user.name}`} />
                </button>
            })}
            <button 
                title="Log out"
                className={`${styles.account} ${styles.profile} unstyled`}
                onClick={() => signOut()}
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                }}
            >
                <span className="material-icons">logout</span>
            </button>
        </div>
    </div>
}

export default AccountSwitcher