import { motion } from 'framer-motion'
import { BRAND, FOOTER } from '../constants/content'
import { notify } from './NotificationCenter'

export default function Footer() {
  return (
    <footer className="relative bg-[#E5E5E5] border-t-[12px] border-black overflow-hidden">
      <div className="max-w-[1400px] mx-auto px-6 md:px-10 py-16 md:py-20">
        <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-12">

          {/* Left — Brand + links */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 0.6 }}
            className="flex flex-col gap-6"
          >
            {/* Logo row */}
            <div className="flex items-center gap-3">
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none" className="border-2 border-black">
                <rect width="28" height="28" fill="#FF3300" />
                <rect x="4" y="4" width="8.5" height="8.5" fill="black" />
                <rect x="15.5" y="4" width="8.5" height="8.5" fill="black" />
                <rect x="4" y="15.5" width="8.5" height="8.5" fill="black" />
                <rect x="15.5" y="15.5" width="8.5" height="8.5" fill="black" />
              </svg>
              <span className="font-black font-sans text-black tracking-tighter uppercase text-xl">{BRAND.trademark}</span>
            </div>

            {/* Footer links */}
            <nav className="flex flex-wrap gap-x-6 gap-y-2">
              {FOOTER.links.map((link) => (
                <motion.button
                  key={link}
                  onClick={() => notify(`Accessing secure ${link} protocol...`)}
                  whileHover={{ x: 3, color: '#FF3300' }}
                  whileTap={{ scale: 0.95 }}
                  className="text-black/60 font-bold text-sm uppercase tracking-widest bg-transparent border-none p-0 cursor-pointer text-left"
                >
                  {link}
                </motion.button>
              ))}
            </nav>

            {/* Copyright */}
            <div className="flex items-center gap-3 text-black text-xs font-mono font-bold uppercase tracking-widest">
              <span>{BRAND.copyright}</span>
              <span className="w-1 h-1 bg-black" />
              <span>{BRAND.year}</span>
              <span className="w-1 h-1 bg-black" />
              <span>{FOOTER.tagline}</span>
            </div>
          </motion.div>

          {/* Right — Emblem */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8, rotate: -15 }}
            whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            whileHover={{ rotate: 10, scale: 1.05 }}
            className="cursor-default"
          >
            <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-28 h-28 md:w-36 md:h-36">
              <polygon points="35,8 85,8 112,35 112,85 85,112 35,112 8,85 8,35" fill="white" stroke="black" strokeWidth="4" />
              <polygon points="38,14 82,14 106,38 106,82 82,106 38,106 14,82 14,38" fill="none" stroke="black" strokeWidth="2" />
              <rect x="34" y="34" width="22" height="22" fill="#FF3300" stroke="black" strokeWidth="2" />
              <rect x="64" y="34" width="22" height="22" fill="white" stroke="black" strokeWidth="2" />
              <rect x="34" y="64" width="22" height="22" fill="white" stroke="black" strokeWidth="2" />
              <rect x="64" y="64" width="22" height="22" fill="white" stroke="black" strokeWidth="2" />
            </svg>
          </motion.div>
        </div>
      </div>
    </footer>
  )
}
