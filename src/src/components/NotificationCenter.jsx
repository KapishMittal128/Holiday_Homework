import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export function notify(message) {
  window.dispatchEvent(new CustomEvent('sentinel-notify', { detail: message }))
}

export default function NotificationCenter() {
  const [notifications, setNotifications] = useState([])

  useEffect(() => {
    const handler = (e) => {
      const id = Date.now()
      setNotifications(prev => [...prev, { id, text: e.detail }])
      setTimeout(() => {
        setNotifications(prev => prev.filter(n => n.id !== id))
      }, 4000)
    }
    window.addEventListener('sentinel-notify', handler)
    return () => window.removeEventListener('sentinel-notify', handler)
  }, [])

  return (
    <div className="fixed top-24 right-8 z-[110] flex flex-col gap-2 pointer-events-none">
      <AnimatePresence>
        {notifications.map(n => (
          <motion.div
            key={n.id}
            initial={{ opacity: 0, x: 50, scale: 0.9 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="bg-black border-2 border-[#FF3300] p-4 shadow-brutal flex items-start gap-3 w-72"
          >
            <div className="w-2 h-2 mt-1 bg-[#FF3300] animate-pulse" />
            <span className="font-mono text-xs font-black uppercase text-white tracking-widest">{n.text}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
