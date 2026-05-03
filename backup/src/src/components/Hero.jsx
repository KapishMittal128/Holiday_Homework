import { useRef, useState, useCallback, useEffect } from 'react'
import { motion, useScroll, useTransform, useMotionValue, useSpring, AnimatePresence } from 'framer-motion'
import { HERO } from '../constants/content'
import { playTick, playClick, playWhoosh, playWindowOpen } from '../utils/sounds'

// ─── Spaceship Ride + Easter Egg ───
// Phase 1: Window expands to fill screen
// Phase 2: Starfield warp speed
// Phase 3: Easter egg reveal
function SpaceRideOverlay({ onClose }) {
  const [phase, setPhase] = useState('warp') // 'warp' → 'reveal'

  useEffect(() => {
    const timer = setTimeout(() => setPhase('reveal'), 2800)
    return () => clearTimeout(timer)
  }, [])

  return (
    <motion.div className="fixed inset-0 z-[100] overflow-hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
      {/* Black backdrop */}
      <div className="absolute inset-0 bg-black" />

      {/* ── Phase: Warp / Starfield ── */}
      <AnimatePresence>
        {phase === 'warp' && (
          <motion.div
            className="absolute inset-0 z-10"
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
          >
            {/* Star streaks */}
            {[...Array(60)].map((_, i) => {
              const angle = (i / 60) * 360
              const dist = 20 + Math.random() * 30
              const radians = (angle * Math.PI) / 180
              const endX = Math.cos(radians) * dist
              const endY = Math.sin(radians) * dist

              return (
                <motion.div
                  key={i}
                  className="absolute left-1/2 top-1/2 bg-white"
                  style={{
                    width: 2,
                    height: 2 + Math.random() * 3,
                    originX: '50%',
                    originY: '50%',
                    rotate: angle + 90,
                  }}
                  initial={{ x: 0, y: 0, opacity: 0, scaleY: 1 }}
                  animate={{
                    x: [`${endX * 0.1}vw`, `${endX}vw`],
                    y: [`${endY * 0.1}vh`, `${endY}vh`],
                    opacity: [0, 1, 1, 0.3],
                    scaleY: [1, 40 + Math.random() * 30],
                  }}
                  transition={{
                    duration: 2.5,
                    delay: 0.2 + Math.random() * 0.6,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                />
              )
            })}

            {/* ── BLACK HOLE with accretion disk ── */}
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center">
              {/* Outer glow / gravitational lensing */}
              <motion.div
                className="absolute rounded-full"
                initial={{ width: 0, height: 0, opacity: 0 }}
                animate={{ width: 320, height: 320, opacity: 0.3 }}
                transition={{ duration: 1.8, delay: 0.4, ease: 'easeOut' }}
                style={{
                  background: 'radial-gradient(circle, transparent 30%, rgba(255,51,0,0.15) 50%, transparent 70%)',
                }}
              />

              {/* Accretion disk — spinning ellipse */}
              <motion.div
                className="absolute rounded-full"
                initial={{ width: 0, height: 0, opacity: 0 }}
                animate={{ width: 240, height: 60, opacity: 1 }}
                transition={{ duration: 1.2, delay: 0.6, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  background: 'linear-gradient(90deg, transparent 0%, rgba(255,51,0,0.8) 20%, rgba(255,200,50,0.9) 50%, rgba(255,51,0,0.8) 80%, transparent 100%)',
                  boxShadow: '0 0 40px rgba(255,51,0,0.6), 0 0 80px rgba(255,51,0,0.3)',
                  filter: 'blur(1px)',
                }}
              >
                <motion.div
                  className="w-full h-full"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
                />
              </motion.div>

              {/* Second accretion ring — slightly tilted */}
              <motion.div
                className="absolute rounded-full"
                initial={{ width: 0, height: 0, opacity: 0, rotate: 30 }}
                animate={{ width: 200, height: 40, opacity: 0.5, rotate: 30 }}
                transition={{ duration: 1.4, delay: 0.8, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  border: '1px solid rgba(255,51,0,0.4)',
                  boxShadow: '0 0 15px rgba(255,51,0,0.2)',
                }}
              />

              {/* Event horizon — the black core */}
              <motion.div
                className="absolute rounded-full bg-black z-10"
                initial={{ width: 0, height: 0 }}
                animate={{ width: 50, height: 50 }}
                transition={{ duration: 1, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  boxShadow: '0 0 30px 15px rgba(0,0,0,0.9), inset 0 0 20px rgba(255,51,0,0.1)',
                }}
              />

              {/* Orbiting light particles around the black hole */}
              {[...Array(6)].map((_, i) => (
                <motion.div
                  key={`orbit-${i}`}
                  className="absolute"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0, 0.8, 0], rotate: 360 }}
                  transition={{
                    opacity: { duration: 2, repeat: Infinity, delay: i * 0.4 },
                    rotate: { duration: 3 + i * 0.5, repeat: Infinity, ease: 'linear', delay: i * 0.3 },
                  }}
                  style={{
                    width: 80 + i * 20,
                    height: 80 + i * 20,
                  }}
                >
                  <div
                    className="absolute rounded-full"
                    style={{
                      width: 3,
                      height: 3,
                      background: i % 2 === 0 ? '#FF3300' : 'white',
                      top: 0,
                      left: '50%',
                      boxShadow: `0 0 6px ${i % 2 === 0 ? 'rgba(255,51,0,0.8)' : 'rgba(255,255,255,0.8)'}`,
                    }}
                  />
                </motion.div>
              ))}
            </div>

            {/* Diagnostic overlay — left side */}
            <div className="absolute top-8 left-8 flex flex-col gap-1.5">
              {[
                { text: 'CHECKING KERNEL INTEGRITY', delay: 0.3 },
                { text: 'LOADING EASTER_EGG MODULE', delay: 0.7 },
                { text: 'BYPASSING STANDARD PROTOCOL', delay: 1.1 },
                { text: 'ALLOCATING HIDDEN SECTOR', delay: 1.5 },
                { text: 'ESTABLISHING SECURE TUNNEL', delay: 1.9 },
              ].map((line, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 0.4, x: 0 }}
                  transition={{ delay: line.delay, duration: 0.3 }}
                  className="font-mono text-[10px] text-white/50 tracking-widest uppercase flex items-center gap-2"
                >
                  <span>{line.text}</span>
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: line.delay + 0.4 }}
                    className="text-[#FF3300]"
                  >
                    OK
                  </motion.span>
                </motion.div>
              ))}
            </div>

            {/* Speed text */}
            <motion.div
              className="absolute bottom-12 left-1/2 -translate-x-1/2 text-center"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.5 }}
            >
              <span className="font-mono text-white/40 text-xs font-bold tracking-[0.3em] uppercase">
                ENTERING HYPERSPACE
              </span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Phase: Easter Egg Reveal ── */}
      <AnimatePresence>
        {phase === 'reveal' && (
          <motion.div
            className="absolute inset-0 z-20 flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1 }}
          >
            {/* Soft ambient stars */}
            {[...Array(30)].map((_, i) => (
              <motion.div
                key={`star-${i}`}
                className="absolute w-1 h-1 bg-white/40 rounded-full"
                style={{
                  left: `${5 + Math.random() * 90}%`,
                  top: `${5 + Math.random() * 90}%`,
                }}
                animate={{ opacity: [0.2, 0.8, 0.2] }}
                transition={{ duration: 2 + Math.random() * 2, repeat: Infinity, delay: Math.random() }}
              />
            ))}

            <motion.div className="flex flex-col items-center gap-8 text-center px-8 relative z-10">
              {/* Logo */}
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                className="w-20 h-20 border-3 border-white/80 p-2.5"
                style={{ borderWidth: 3 }}
              >
                <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
                  <rect x="0" y="0" width="56" height="56" fill="#FF3300" />
                  <rect x="64" y="0" width="56" height="56" fill="white" />
                  <rect x="0" y="64" width="56" height="56" fill="white" />
                  <rect x="64" y="64" width="56" height="56" fill="white" />
                </svg>
              </motion.div>

              {/* Title */}
              <motion.h2
                initial={{ y: 50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="font-black font-sans text-white leading-[0.9] tracking-tighter uppercase"
                style={{ fontSize: 'clamp(3.5rem, 10vw, 8rem)' }}
              >
                EASTER EGG
              </motion.h2>

              <motion.p
                initial={{ y: 30, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.5, duration: 0.5 }}
                className="text-white/50 font-body font-bold text-lg max-w-md"
              >
                You found it. Not everyone looks this closely.
              </motion.p>

              {/* Accent line */}
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: 0.7, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                className="w-32 h-[3px] bg-[#FF3300]"
              />

              {/* Close */}
              <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1 }}
                onClick={onClose}
                className="mt-4 px-6 py-3 border-2 border-white/60 text-white font-mono font-black text-xs uppercase tracking-widest hover:bg-white hover:text-black transition-colors duration-200"
              >
                Return to Base ×
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

// ─── Window Portal ───
// Hover: panes swing open like shutters
// Click: launches the space ride
function WindowPortal({ scrollStyle, onEnter }) {
  const [isHovered, setIsHovered] = useState(false)

  return (
    <div className="flex items-center justify-center">
      <motion.div
        style={scrollStyle}
        initial={{ opacity: 0, scale: 0.8, y: 40 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        onHoverStart={() => { setIsHovered(true); playWindowOpen() }}
        onHoverEnd={() => setIsHovered(false)}
        onClick={() => { playWhoosh(); onEnter() }}
        className="relative w-56 h-56 md:w-72 md:h-72 lg:w-80 lg:h-80 cursor-pointer select-none"
        title="Click to enter"
      >
        {/* Outer frame */}
        <div className="absolute inset-0 border-4 border-black bg-black shadow-brutal overflow-hidden"
          style={{ perspective: 800 }}
        >
          {/* Glow core (visible when open) */}
          <motion.div
            className="absolute inset-0 flex items-center justify-center"
            animate={{ opacity: isHovered ? 1 : 0 }}
            transition={{ duration: 0.4 }}
          >
            <div className="w-full h-full"
              style={{ background: 'radial-gradient(circle at center, #FF3300 0%, #220000 40%, #000 70%)' }}
            />
          </motion.div>

          {/* 4 panes — swing open like shutters on hover */}
          {/* Top-left — hinge on left edge */}
          <motion.div
            className="absolute top-0 left-0 w-1/2 h-1/2 bg-[#FF3300] border-r-2 border-b-2 border-black/50"
            style={{ transformOrigin: 'left center' }}
            animate={isHovered
              ? { rotateY: -75, opacity: 0.7 }
              : { rotateY: 0, opacity: 1 }
            }
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          />
          {/* Top-right — hinge on right edge */}
          <motion.div
            className="absolute top-0 right-0 w-1/2 h-1/2 bg-white border-l-2 border-b-2 border-black/50"
            style={{ transformOrigin: 'right center' }}
            animate={isHovered
              ? { rotateY: 75, opacity: 0.7 }
              : { rotateY: 0, opacity: 1 }
            }
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: 0.05 }}
          />
          {/* Bottom-left — hinge on left edge */}
          <motion.div
            className="absolute bottom-0 left-0 w-1/2 h-1/2 bg-white border-r-2 border-t-2 border-black/50"
            style={{ transformOrigin: 'left center' }}
            animate={isHovered
              ? { rotateY: -75, opacity: 0.7 }
              : { rotateY: 0, opacity: 1 }
            }
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
          />
          {/* Bottom-right — hinge on right edge */}
          <motion.div
            className="absolute bottom-0 right-0 w-1/2 h-1/2 bg-white border-l-2 border-t-2 border-black/50"
            style={{ transformOrigin: 'right center' }}
            animate={isHovered
              ? { rotateY: 75, opacity: 0.7 }
              : { rotateY: 0, opacity: 1 }
            }
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
          />
        </div>

        {/* Hover label */}
        <AnimatePresence>
          {isHovered && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.25 }}
              className="absolute -bottom-10 left-1/2 -translate-x-1/2 whitespace-nowrap"
            >
              <span className="font-mono text-[10px] font-black text-black uppercase tracking-widest bg-white border-2 border-black px-3 py-1 shadow-brutal">
                Enter the portal ↵
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}

// ─── Animated stat ───
function AnimatedStat({ value, label }) {
  const [isHovered, setIsHovered] = useState(false)
  return (
    <motion.div
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      whileHover={{ y: -3 }}
      className="cursor-default select-none"
    >
      <motion.div
        className="text-4xl font-black text-black font-mono tracking-tighter"
        animate={isHovered ? { color: '#FF3300' } : { color: '#000000' }}
        transition={{ duration: 0.15 }}
      >
        {value}
      </motion.div>
      <div className="text-xs text-black mt-1 font-black uppercase tracking-widest">{label}</div>
    </motion.div>
  )
}

// ─── Sys.Arch Badge ───
function SysArchBadge() {
  const [open, setOpen] = useState(false)
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8, x: 20 }}
      animate={{ opacity: 1, scale: 1, x: 0 }}
      transition={{ delay: 1.2, duration: 0.5, ease: 'easeOut' }}
      className="fixed bottom-8 right-8 z-40 flex items-end gap-3"
    >
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, x: 20 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.8, x: 20 }}
            className="relative bg-white border-4 border-black px-3 py-2 text-right shadow-brutal"
          >
            <p className="text-xs font-mono text-black font-black uppercase tracking-tighter">{HERO.badge.status}</p>
            <p className="text-[10px] font-sans text-black font-bold uppercase">{HERO.badge.detail}</p>
            <div className="absolute -right-[6px] bottom-3 w-4 h-4 bg-white border-r-4 border-b-4 border-black rotate-[-45deg]" />
          </motion.div>
        )}
      </AnimatePresence>
      <motion.div
        className="relative shadow-brutal cursor-pointer"
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onMouseEnter={playTick}
        onClick={() => { playClick(); setOpen(o => !o) }}
      >
        <div className="w-12 h-12 bg-[#FF3300] flex items-center justify-center text-white text-sm font-black border-4 border-black">SA</div>
      </motion.div>
    </motion.div>
  )
}

// ─── Main Hero ───
export default function Hero({ sectionRef }) {
  const heroRef = useRef(null)
  const targetRef = sectionRef || heroRef
  const [easterEggOpen, setEasterEggOpen] = useState(false)

  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset: ['start start', 'end start'],
  })

  const logoY = useTransform(scrollYProgress, [0, 1], [0, -180])
  const logoRotateY = useTransform(scrollYProgress, [0, 0.6], [0, 35])
  const logoRotateZ = useTransform(scrollYProgress, [0, 0.5], [0, -15])
  const logoScale = useTransform(scrollYProgress, [0, 0.5], [1, 0.65])
  const logoOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0])
  const headlineY = useTransform(scrollYProgress, [0, 0.5], [0, -60])
  const headlineOpacity = useTransform(scrollYProgress, [0, 0.4], [1, 0])
  const smoothRotateY = useSpring(logoRotateY, { stiffness: 100, damping: 30 })

  // Cursor parallax
  const cursorX = useMotionValue(0)
  const cursorY = useMotionValue(0)
  const gridX = useSpring(useTransform(cursorX, [-1, 1], [10, -10]), { stiffness: 80, damping: 25 })
  const gridY = useSpring(useTransform(cursorY, [-1, 1], [10, -10]), { stiffness: 80, damping: 25 })

  const handleMouseMove = useCallback((e) => {
    const rect = heroRef.current?.getBoundingClientRect()
    if (!rect) return
    cursorX.set(((e.clientX - rect.left) / rect.width) * 2 - 1)
    cursorY.set(((e.clientY - rect.top) / rect.height) * 2 - 1)
  }, [cursorX, cursorY])

  return (
    <>
      <section
        ref={heroRef}
        id="hero"
        className="relative min-h-screen flex flex-col justify-center overflow-hidden bg-[#E5E5E5]"
        onMouseMove={handleMouseMove}
      >
        {/* Grid — cursor reactive */}
        <motion.div
          className="absolute inset-0 pointer-events-none"
          style={{
            x: gridX, y: gridY,
            backgroundImage: 'linear-gradient(rgba(0,0,0,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.08) 1px, transparent 1px)',
            backgroundSize: '80px 80px',
          }}
        />

        {/* Watermark */}
        <div className="absolute inset-0 flex items-center overflow-hidden pointer-events-none">
          <span className="font-black text-black/[0.03] no-select leading-none tracking-tighter whitespace-nowrap uppercase" style={{ fontSize: 'clamp(6rem, 18vw, 22rem)' }}>
            {HERO.watermark}
          </span>
        </div>

        {/* Content */}
        <div className="relative z-10 max-w-[1400px] mx-auto px-6 md:px-10 pt-24 pb-16 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center min-h-screen">
          {/* Left — Text */}
          <motion.div style={{ y: headlineY, opacity: headlineOpacity }}>
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3, duration: 0.6 }}
              className="inline-flex items-center gap-2 px-3 py-1 border-2 border-black bg-white text-black font-mono text-xs font-black tracking-[0.2em] uppercase mb-6 shadow-brutal"
            >
              <span className="w-2 h-2 bg-[#FF3300] animate-pulse border border-black" />
              Windows Native · Cloud Ready
            </motion.div>

            <div className="overflow-hidden mb-2">
              <motion.h1
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                transition={{ duration: 0.8, ease: [0.76, 0, 0.24, 1] }}
                className="font-black text-black leading-[0.85] uppercase font-sans"
                style={{ fontSize: 'clamp(4rem, 10vw, 8rem)' }}
              >
                {HERO.headline.split(' ')[0]} {HERO.headline.split(' ')[1]}
              </motion.h1>
            </div>

            <div className="overflow-hidden">
              <motion.h1
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                transition={{ duration: 0.8, delay: 0.1, ease: [0.76, 0, 0.24, 1] }}
                className="font-black text-winred leading-[0.85] uppercase font-sans"
                style={{ fontSize: 'clamp(4rem, 10vw, 8rem)' }}
              >
                {HERO.headline.split(' ').slice(2).join(' ')}
              </motion.h1>
            </div>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.6 }}
              className="mt-6 text-black/70 text-lg md:text-2xl font-bold leading-tight max-w-xl font-body"
            >
              {HERO.subHeadline}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.6 }}
              className="mt-10 flex items-center gap-6 flex-wrap"
            >
              <motion.a
                href="#features"
                whileHover={{ x: -4, y: -4, boxShadow: '8px 8px 0px 0px rgba(0,0,0,1)' }}
                whileTap={{ x: 4, y: 4, boxShadow: '0px 0px 0px 0px rgba(0,0,0,1)' }}
                className="btn-glow px-8 py-4 bg-[#FF3300] text-black border-2 border-black font-black uppercase tracking-widest text-sm inline-flex items-center gap-2"
              >
                Explore Features
                <svg width="18" height="18" viewBox="0 0 14 14" fill="none">
                  <path d="M1 7H13M13 7L7.5 1.5M13 7L7.5 12.5" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter"/>
                </svg>
              </motion.a>
              <motion.a
                href="#closing"
                whileHover={{ x: -2, y: -2, boxShadow: '4px 4px 0px 0px rgba(0,0,0,1)', backgroundColor: 'white' }}
                whileTap={{ x: 2, y: 2, boxShadow: '0px 0px 0px 0px rgba(0,0,0,1)' }}
                className="btn-glow px-8 py-4 bg-transparent text-black border-2 border-black font-black uppercase tracking-widest text-sm inline-flex items-center gap-2"
              >
                Read Docs
              </motion.a>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8, duration: 0.6 }}
              className="mt-14 flex items-center gap-8 border-t-4 border-black pt-8"
            >
              {[
                { value: '42+', label: 'Services' },
                { value: '99.9%', label: 'Uptime SLA' },
                { value: '<1ms', label: 'P99 Latency' },
              ].map((stat) => (
                <AnimatedStat key={stat.label} value={stat.value} label={stat.label} />
              ))}
            </motion.div>
          </motion.div>

          {/* Right — Windows Portal */}
          <WindowPortal
            scrollStyle={{
              y: logoY,
              scale: logoScale,
              opacity: logoOpacity,
              rotateY: smoothRotateY,
              rotateZ: logoRotateZ,
              perspective: 1000,
            }}
            onEnter={() => setEasterEggOpen(true)}
          />
        </div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.5, duration: 0.6 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
        >
          <span className="text-xs font-black font-mono text-black tracking-widest uppercase bg-white border-2 border-black px-2 shadow-brutal">Scroll</span>
          <motion.div
            animate={{ y: [0, 6, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
            className="w-1 h-8 bg-black"
          />
        </motion.div>
      </section>

      <SysArchBadge />

      {/* Space Ride Easter Egg */}
      <AnimatePresence>
        {easterEggOpen && (
          <SpaceRideOverlay onClose={() => setEasterEggOpen(false)} />
        )}
      </AnimatePresence>
    </>
  )
}
