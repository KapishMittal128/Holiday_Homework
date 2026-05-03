import { useRef, useMemo, useCallback, useEffect } from 'react'
import { motion, useScroll, useTransform, useMotionValue, useSpring, useMotionValueEvent } from 'framer-motion'
import { playWormholeDrone } from '../utils/sounds'

/* ═══════════════════════════════════════════════════════
   ARCHITECTURE:
   - A thin scroll-trigger div sits in the document flow
     between sections (invisible, provides scroll range).
   - A position:fixed overlay covers the full viewport.
   - Overlay opacity is driven by the trigger's scroll
     progress — fades in, plays, fades out. Seamless.
   ═══════════════════════════════════════════════════════ */

function useCursorParallax(strength = 12) {
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const sx = useSpring(mx, { stiffness: 50, damping: 18 })
  const sy = useSpring(my, { stiffness: 50, damping: 18 })
  const onMove = useCallback((e) => {
    mx.set((e.clientX / window.innerWidth - 0.5) * strength * 2)
    my.set((e.clientY / window.innerHeight - 0.5) * strength * 2)
  }, [mx, my, strength])
  return { sx, sy, onMove }
}

function TransitionLabel({ text, progress, color = 'white' }) {
  const o = useTransform(progress, [0.3, 0.42, 0.58, 0.7], [0, 1, 1, 0])
  const y = useTransform(progress, [0.3, 0.42, 0.7], [40, 0, -40])
  return (
    <motion.span className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none select-none"
      style={{ opacity: o, y }}>
      <span className="font-mono font-black text-sm md:text-lg tracking-[0.45em] uppercase" style={{ color, textShadow: color === '#FF3300' ? '0 0 20px rgba(255,51,0,0.5)' : '0 0 15px rgba(255,255,255,0.3)' }}>{text}</span>
    </motion.span>
  )
}

/* ─────────────────────────────────────────────
   WORMHOLE — rings flying past the camera
   ───────────────────────────────────────────── */

function Ring({ progress, index }) {
  const zBase = -300 - index * 130
  const tz = useTransform(progress, [0.08, 0.88], [zBase, zBase + 2200])
  const o = useTransform(tz, z => z < -1400 ? 0 : z < -700 ? (z + 1400) / 700 : z > 500 ? Math.max(0, 1 - (z - 500) / 300) : 1)
  const s = useTransform(tz, z => Math.max(0.02, 1 + z / 500))
  const rot = useTransform(progress, [0, 1], [0, (index % 2 === 0 ? 1 : -1) * 200])
  const accent = index % 5 === 0
  return (
    <motion.div className="absolute rounded-full" style={{
      width: 300 + (index % 3) * 30,
      height: 300 + (index % 3) * 30,
      border: `${index < 4 ? 2.5 : 1}px solid ${accent ? '#FF3300' : 'rgba(255,255,255,0.18)'}`,
      translateZ: tz, scale: s, opacity: o, rotateZ: rot,
      boxShadow: accent ? '0 0 24px rgba(255,51,0,0.35), inset 0 0 12px rgba(255,51,0,0.08)' : 'none',
    }} />
  )
}

function WormholeContent({ progress }) {
  const { sx, sy, onMove } = useCursorParallax()
  const camRx = useTransform(progress, [0, 0.5, 1], [10, 0, -6])
  const rings = useMemo(() => Array.from({ length: 24 }, (_, i) => i), [])
  const particles = useMemo(() => Array.from({ length: 25 }, (_, i) => ({
    id: i, x: (Math.random() - 0.5) * 180, y: (Math.random() - 0.5) * 180,
    z: -500 - Math.random() * 2400, size: 1.5 + Math.random() * 2, d: Math.random() * 0.25,
  })), [])

  return (
    <div className="absolute inset-0" onMouseMove={onMove}>
      <motion.div className="absolute inset-0 flex items-center justify-center"
        style={{ perspective: 700, x: sx, y: sy }}>
        <motion.div className="relative w-full h-full flex items-center justify-center"
          style={{ transformStyle: 'preserve-3d', rotateX: camRx }}>
          {rings.map(i => <Ring key={i} progress={progress} index={i} />)}
          {particles.map(p => <WormholeParticle key={p.id} p={p} progress={progress} />)}
          {/* Vanishing point core */}
          <motion.div className="absolute rounded-full" style={{
            width: 6, height: 6, background: '#FF3300', translateZ: -3000,
            boxShadow: '0 0 50px 25px rgba(255,51,0,0.5), 0 0 100px 50px rgba(255,51,0,0.2)',
            opacity: useTransform(progress, [0.06, 0.18, 0.65, 0.82], [0, 1, 1, 0]),
          }} />
        </motion.div>
      </motion.div>
      {/* Speed streaks */}
      <motion.div className="absolute inset-0 pointer-events-none" style={{
        opacity: useTransform(progress, [0.12, 0.28, 0.7, 0.84], [0, 0.25, 0.25, 0]),
        background: 'repeating-conic-gradient(from 0deg at 50% 50%, transparent 0deg, rgba(255,255,255,0.02) 1.5deg, transparent 3deg)',
      }} />
      <TransitionLabel text="ENTERING NETWORK" progress={progress} />
    </div>
  )
}

function WormholeParticle({ p, progress }) {
  const tz = useTransform(progress, [p.d, 0.88], [p.z, p.z + 2000])
  const o = useTransform(tz, z => z < -1200 ? 0 : z > 400 ? 0 : 0.6)
  const s = useTransform(tz, z => Math.max(0.08, 1 + z / 400))
  return <motion.div className="absolute left-1/2 top-1/2 rounded-full bg-white"
    style={{ width: p.size, height: p.size, x: p.x, y: p.y, translateZ: tz, opacity: o, scale: s }} />
}

/* ─────────────────────────────────────────────
   NETWORK DIVE — layered grids, holographic core
   ───────────────────────────────────────────── */

function NetworkContent({ progress }) {
  const { sx, sy, onMove } = useCursorParallax(10)

  const pulses = useMemo(() => Array.from({ length: 10 }, (_, i) => ({
    id: i, isH: i < 5, pos: 12 + Math.random() * 76,
    speed: 2.5 + Math.random() * 3, size: 40 + Math.random() * 80, d: i * 0.05,
  })), [])

  return (
    <div className="absolute inset-0" onMouseMove={onMove}>
      <motion.div className="absolute inset-0 flex items-center justify-center"
        style={{ perspective: 650, x: sx, y: sy }}>
        <div className="relative w-full h-full" style={{ transformStyle: 'preserve-3d' }}>
          <GridLayer progress={progress} z={-300} rxS={75} rxE={48} d={0.06} a={0.55} />
          <GridLayer progress={progress} z={-100} rxS={60} rxE={38} d={0.1} a={0.35} />
          <GridLayer progress={progress} z={100} rxS={42} rxE={28} d={0.14} a={0.2} />
        </div>
      </motion.div>
      {/* Pulses */}
      {pulses.map(p => <Pulse key={p.id} progress={progress} c={p} />)}
      {/* Scanline */}
      <motion.div className="absolute inset-0 pointer-events-none z-20"
        style={{ opacity: useTransform(progress, [0.16, 0.26, 0.72, 0.82], [0, 0.12, 0.12, 0]) }}>
        <motion.div className="absolute left-0 right-0 h-[2px] bg-[#FF3300]/40"
          animate={{ top: ['0%', '100%'] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
          style={{ boxShadow: '0 0 18px rgba(255,51,0,0.3), 0 -18px 36px rgba(255,51,0,0.1)' }} />
      </motion.div>
      {/* Core orb */}
      <motion.div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-30"
        style={{
          opacity: useTransform(progress, [0.2, 0.32, 0.7, 0.84], [0, 1, 1, 0]),
          scale: useTransform(progress, [0.2, 0.45], [0.2, 1]),
        }}>
        <motion.div className="absolute -inset-12 rounded-full border border-[#FF3300]/25"
          animate={{ rotateY: 360 }} transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
          style={{ transformStyle: 'preserve-3d', rotateX: 70 }} />
        <motion.div className="w-8 h-8 rounded-full"
          animate={{ scale: [1, 1.18, 1] }} transition={{ duration: 3, repeat: Infinity }}
          style={{
            background: 'radial-gradient(circle, #FF3300 0%, rgba(255,51,0,0.35) 50%, transparent 70%)',
            boxShadow: '0 0 28px rgba(255,51,0,0.7), 0 0 56px rgba(255,51,0,0.3)',
          }} />
      </motion.div>
      <TransitionLabel text="ROUTING SIGNALS" progress={progress} color="#FF3300" />
    </div>
  )
}

function GridLayer({ progress, z, rxS, rxE, d, a }) {
  const o = useTransform(progress, [d, d + 0.12, 0.8, 0.92], [0, a, a, 0])
  const rx = useTransform(progress, [d, 0.5], [rxS, rxE])
  return <motion.div className="absolute" style={{
    width: '250vw', height: '250vh', translateZ: z, rotateX: rx, opacity: o,
    backgroundImage: 'linear-gradient(rgba(255,255,255,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.07) 1px, transparent 1px)',
    backgroundSize: '80px 80px',
  }} />
}

function Pulse({ progress, c }) {
  const o = useTransform(progress, [c.d + 0.15, c.d + 0.2, 0.74, 0.84], [0, 0.65, 0.65, 0])
  return (
    <motion.div className="absolute" style={{
      ...(c.isH ? { top: `${c.pos}%`, left: 0, right: 0, height: 2 } : { left: `${c.pos}%`, top: 0, bottom: 0, width: 2 }),
      opacity: o,
    }}>
      <motion.div className="absolute bg-[#FF3300] rounded-full"
        animate={c.isH ? { left: ['-10%', '110%'] } : { top: ['-10%', '110%'] }}
        transition={{ duration: c.speed, repeat: Infinity, ease: 'linear', delay: c.d }}
        style={{
          ...(c.isH ? { width: c.size, height: 2, top: 0 } : { width: 2, height: c.size, left: 0 }),
          boxShadow: '0 0 10px rgba(255,51,0,0.8)',
        }} />
    </motion.div>
  )
}

/* ─────────────────────────────────────────────
   SUPERNOVA — violent asymmetric explosion
   ───────────────────────────────────────────── */

function SupernovaContent({ progress }) {
  const { sx, sy, onMove } = useCursorParallax(8)
  const camRx = useTransform(progress, [0.1, 0.4, 0.8], [0, -12, 6])

  const rings = useMemo(() => Array.from({ length: 8 }, (_, i) => ({
    id: i, d: i * 0.055,
    sz: 200 + i * 190 + (i % 2) * 50,
    th: i < 2 ? 3 : i < 5 ? 2 : 1,
    acc: i % 3 === 0,
    rx: (Math.random() - 0.5) * 35,
    ry: (Math.random() - 0.5) * 22,
  })), [])

  const debris = useMemo(() => Array.from({ length: 40 }, (_, i) => {
    const a = Math.random() * Math.PI * 2
    const sp = 140 + Math.random() * 520
    return {
      id: i, ex: Math.cos(a) * sp, ey: Math.sin(a) * sp,
      size: 1.5 + Math.random() * 3.5, d: Math.random() * 0.22,
      red: Math.random() > 0.6, zE: 180 + Math.random() * 550,
      arc: (Math.random() - 0.5) * 110,
    }
  }), [])

  return (
    <div className="absolute inset-0" onMouseMove={onMove}>
      <motion.div className="absolute inset-0 flex items-center justify-center"
        style={{ perspective: 550, x: sx, y: sy }}>
        <motion.div className="relative w-full h-full flex items-center justify-center"
          style={{ transformStyle: 'preserve-3d', rotateX: camRx }}>
          {/* Pre-burst point */}
          <motion.div className="absolute rounded-full bg-white" style={{
            width: 6, height: 6,
            opacity: useTransform(progress, [0, 0.03, 0.19, 0.28], [0, 1, 1, 0]),
            scale: useTransform(progress, [0.03, 0.13, 0.17], [0.5, 1.5, 12]),
            boxShadow: '0 0 40px 20px rgba(255,255,255,0.9), 0 0 80px 40px rgba(255,51,0,0.5)',
          }} />
          {rings.map(r => <Shockwave key={r.id} progress={progress} c={r} />)}
          {debris.map(d => <Debris key={d.id} progress={progress} c={d} />)}
        </motion.div>
      </motion.div>
      {/* Flash */}
      <motion.div className="absolute inset-0 bg-white z-10 pointer-events-none"
        style={{ opacity: useTransform(progress, [0.14, 0.18, 0.25], [0, 0.85, 0]) }} />
      {/* Residual glow */}
      <motion.div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          width: 160, height: 160,
          opacity: useTransform(progress, [0.22, 0.32, 0.72, 0.86], [0, 1, 0.8, 0]),
          scale: useTransform(progress, [0.22, 0.52], [0.5, 3]),
          background: 'radial-gradient(circle, rgba(255,51,0,0.5) 0%, rgba(255,51,0,0.1) 40%, transparent 70%)',
        }} />
      {/* Full-screen shockwave */}
      <motion.div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none"
        style={{
          width: useTransform(progress, [0.17, 0.52], [0, 3000]),
          height: useTransform(progress, [0.17, 0.52], [0, 3000]),
          border: '2px solid rgba(255,255,255,0.07)',
          opacity: useTransform(progress, [0.17, 0.22, 0.36, 0.52], [0, 0.3, 0.12, 0]),
        }} />
      <TransitionLabel text="SYSTEM IGNITION" progress={progress} />
    </div>
  )
}

function Shockwave({ progress, c }) {
  const s = useTransform(progress, [0.19 + c.d, 0.52 + c.d], [0, 1])
  const o = useTransform(progress, [0.19 + c.d, 0.25 + c.d, 0.52 + c.d, 0.67 + c.d], [0, c.acc ? 0.9 : 0.35, c.acc ? 0.8 : 0.28, 0])
  const tz = useTransform(progress, [0.19 + c.d, 0.56 + c.d], [0, 200 + c.d * 800])
  return <motion.div className="absolute rounded-full" style={{
    width: c.sz, height: c.sz,
    border: `${c.th}px solid ${c.acc ? '#FF3300' : 'rgba(255,255,255,0.22)'}`,
    scale: s, opacity: o, translateZ: tz, rotateX: c.rx, rotateY: c.ry,
    boxShadow: c.acc ? '0 0 28px rgba(255,51,0,0.4), inset 0 0 18px rgba(255,51,0,0.08)' : 'none',
  }} />
}

function Debris({ progress, c }) {
  const p = useTransform(progress, [0.17 + c.d, 0.72], [0, 1])
  const x = useTransform(p, v => c.ex * v + c.arc * Math.sin(v * Math.PI))
  const y = useTransform(p, v => c.ey * v)
  const tz = useTransform(p, [0, 1], [0, c.zE])
  const o = useTransform(p, [0, 0.06, 0.5, 1], [0, 1, 0.8, 0])
  const s = useTransform(p, [0, 0.3, 1], [0.3, 1.3, 0.08])
  return <motion.div className="absolute rounded-full" style={{
    width: c.size, height: c.size, background: c.red ? '#FF3300' : 'white',
    x, y, translateZ: tz, opacity: o, scale: s,
    boxShadow: c.red ? '0 0 5px rgba(255,51,0,0.7)' : '0 0 3px rgba(255,255,255,0.5)',
  }} />
}

/* ═══════════════════════════════════════════════════════
   MAIN EXPORT — fixed overlay + scroll trigger
   ═══════════════════════════════════════════════════════ */

const VARIANTS = {
  wormhole: WormholeContent,
  grid: NetworkContent,
  supernova: SupernovaContent,
}

export default function SectionTransition({ variant = 'wormhole' }) {
  const triggerRef = useRef(null)
  const hasFired = useRef(false)
  const { scrollYProgress } = useScroll({
    target: triggerRef,
    offset: ['start end', 'end start'],
  })

  // Overlay fades in rapidly, holds, fades out rapidly
  const overlayOpacity = useTransform(scrollYProgress, [0.05, 0.15, 0.85, 0.95], [0, 1, 1, 0])
  const pointerEvents = useTransform(overlayOpacity, v => v > 0.01 ? 'auto' : 'none')

  // Sound triggers — fire once when entering transition (same drone for all)
  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    if (v > 0.18 && v < 0.25 && !hasFired.current) {
      hasFired.current = true
      playWormholeDrone(3.5)
    }
    if (v < 0.05 || v > 0.95) hasFired.current = false
  })

  const Content = VARIANTS[variant] || WormholeContent

  return (
    <>
      {/* Scroll trigger — in document flow, invisible, provides scroll range */}
      <div ref={triggerRef} className="relative" style={{ height: '150vh' }} aria-hidden="true" />

      {/* Fixed overlay — out of flow, covers entire viewport */}
      <motion.div className="fixed inset-0 z-50 overflow-hidden" style={{ opacity: overlayOpacity, pointerEvents }}>
        <div className="absolute inset-0 bg-black" />
        <Content progress={scrollYProgress} />
      </motion.div>
    </>
  )
}
