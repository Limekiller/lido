"use client"

import { useEffect, useRef, useState } from "react"
import ToastContext from "@/lib/contexts/ToastContext"

import styles from './ToastContainer.module.scss'

const ToastContainer = ({ children }) => {
    const [toasts, setToasts] = useState([])
    const toastRef = useRef([])

    const createToast = data => {
        const time = data.time || 5000
        const id = Date.now()
        toastRef.current = [...toastRef.current, { ...data, id: id }]
        setToasts(toastRef.current)

        setTimeout(() => {
            toastRef.current = toastRef.current.filter(toast => toast.id !== id)
            setToasts(toastRef.current)
        }, time)
    }
    
    return <ToastContext
        value={{
            createToast: createToast
        }}
    >
        <div className={`
            ${styles.ToastContainer}
        `}>
            {toasts.map(toast => {
                return <div
                    className={`
                        ${styles.toast} 
                        ${toast.type && toast.type === 'alert' ? styles.alert : ''}
                    `}
                    key={toast.id}
                >
                    <span>{toast.message}</span>
                </div>
            })}
        </div>
        {children}
    </ToastContext>
}

export default ToastContainer