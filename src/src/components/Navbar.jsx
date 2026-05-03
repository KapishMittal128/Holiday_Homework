import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { NAV, BRAND } from '../constants/content'
import { playTick, playClick } from '../utils/sounds'

const WinLogo = () => (
  <svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" className="border-2 border-black">
    <rect width="28" height="28" fill="#FF3300" />
    <rect x="4" y="4" width="8.5" height="8.5" fill="black" />
    <rect x="15.5" y="4" width="8.5" height="8.5" fill="black" />
    <rect x="4" y="15.5" width="8.5" height="8.5" fill="black" />
    <rect x="15.5" y="15.5" width="8.5" height="8.5" fill="black" />
  </svg>
)

export default function Navbar() {
  const [scrollPct, setScrollPct] = useState(0)
  const [isScrolled, setIsScrolled] = useState(false)
  const [infoOpen, setInfoOpen] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY
      const docHeight = document.documentElement.scrollHeight - window.innerHeight
      const pct = docHeight > 0 ? Math.round((scrollTop / docHeight) * 100) : 0
      setScrollPct(pct)
      setIsScrolled(scrollTop > 20)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <motion.nav
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2, ease: 'easeOut' }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? 'bg-[#E5E5E5] border-b-4 border-black'
          : 'bg-transparent'
      }`}
    >
      <div className="max-w-[1400px] mx-auto px-6 md:px-10 h-16 flex items-center justify-between">
        {/* Left — Brand */}
        <motion.div
          className="flex items-center gap-3 no-select cursor-pointer"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => { playClick(); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
        >
          <WinLogo />
          <span className="font-black font-sans text-black tracking-tighter text-xl uppercase">
            {BRAND.trademark}
          </span>
        </motion.div>

        {/* Right — Nav items */}
        <div className="flex items-center gap-2">
          {NAV.links.map((link) => (
              link.label === 'Chatbot' ? (
                <motion.button
                  key={link.label}
                  onClick={(e) => {
                    e.preventDefault()
                    playClick()
                    window.dispatchEvent(new CustomEvent('sentinel-open-chatbot', { detail: { fullScreen: true } }))
                  }}
                  whileHover={{ y: -2, backgroundColor: '#000000', color: '#FFFFFF' }}
                  onMouseEnter={playTick}
                  whileTap={{ y: 1, scale: 0.96 }}
                  className="hidden sm:inline-flex items-center px-4 py-1.5 font-mono text-sm font-bold text-black border-2 border-transparent hover:border-black transition-all duration-0"
                >
                  {link.label}
                </motion.button>
              ) : (
                <motion.a
                  key={link.label}
                  href={link.href}
                  whileHover={{ y: -2, backgroundColor: '#000000', color: '#FFFFFF' }}
                  onMouseEnter={playTick}
                  whileTap={{ y: 1, scale: 0.96 }}
                  className="hidden sm:inline-flex items-center px-4 py-1.5 font-mono text-sm font-bold text-black border-2 border-transparent hover:border-black transition-all duration-0"
                >
                  {link.label}
                </motion.a>
              )
          ))}

          {/* Info dot — with tooltip */}
          <div className="relative">
            <motion.button
              onClick={() => setInfoOpen(o => !o)}
              whileTap={{ scale: 0.85, rotate: 90 }}
              whileHover={{ backgroundColor: '#FF3300' }}
              className="w-8 h-8 border-2 border-black bg-black text-white flex items-center justify-center transition-all duration-0 text-sm font-mono font-bold ml-1 shadow-brutal"
            >
              ?
            </motion.button>

            <AnimatePresence>
              {infoOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.9 }}
                  transition={{ duration: 0.2 }}
                  className="absolute top-full right-0 mt-2 w-64 bg-white border-4 border-black p-4 shadow-brutal z-50"
                >
                  <p className="text-xs font-mono font-black text-black uppercase tracking-wider mb-2">System Status</p>
                  <p className="text-xs font-body font-bold text-black/70">{NAV.infoTooltip}</p>
                  <div className="mt-3 flex items-center gap-2">
                    <span className="w-2 h-2 bg-[#00CC66] border border-black animate-pulse" />
                    <span className="text-[10px] font-mono font-bold text-black uppercase tracking-wider">Edge AI Active</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Scroll % */}
          <div className="hidden md:flex items-center gap-2 ml-3">
            <div className="w-16 h-3 border-2 border-black bg-white overflow-hidden">
              <motion.div
                className="h-full bg-[#FF3300]"
                animate={{ width: `${scrollPct}%` }}
                transition={{ duration: 0.1, ease: 'linear' }}
              />
            </div>
            <span className="text-xs font-black font-mono text-black w-8 text-right tabular-nums tracking-tighter">
              {scrollPct}%
            </span>
          </div>
        </div>
      </div>
    </motion.nav>
  )
}
