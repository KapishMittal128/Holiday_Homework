import { useRef, useState, useCallback } from 'react'
import { motion, useScroll, useTransform, useMotionValue, useSpring } from 'framer-motion'
import { CINEMATIC } from '../constants/content'

// ─── Interactive Server Rack ───
// Clean micro-interactions: hover highlights slots, cursor parallax on racks
function ServerRack({ label, slotCount, slotPrefix, offsetX, offsetY }) {
  const [hoveredSlot, setHoveredSlot] = useState(null)

  return (
    <motion.div
      style={{ x: offsetX, y: offsetY }}
      className="flex flex-col items-center gap-2"
    >
      <span className="font-mono text-[11px] font-black text-black uppercase tracking-[0.15em]">{label}</span>
      <div className="border-3 border-black bg-white p-2 flex flex-col gap-1.5 shadow-brutal" style={{ borderWidth: 3 }}>
        {[...Array(slotCount)].map((_, i) => (
          <motion.div
            key={i}
            onHoverStart={() => setHoveredSlot(i)}
            onHoverEnd={() => setHoveredSlot(null)}
            animate={{
              backgroundColor: hoveredSlot === i ? '#FF3300' : '#000000',
              scale: hoveredSlot === i ? 1.03 : 1,
            }}
            transition={{ duration: 0.15 }}
            className="flex items-center justify-between px-3 py-1.5 cursor-default"
            style={{ width: 140 }}
          >
            <span
              className="font-mono text-[9px] font-bold tracking-wider"
              style={{ color: hoveredSlot === i ? 'black' : 'white' }}
            >
              {slotPrefix}-{i + 1}
            </span>
            <motion.div
              className="w-2 h-2 rounded-full border"
              style={{
                borderColor: hoveredSlot === i ? 'black' : '#FF3300',
                backgroundColor: hoveredSlot === i ? 'black' : '#FF3300',
              }}
              animate={{ scale: [1, 1.4, 1] }}
              transition={{ duration: 2, repeat: Infinity, delay: i * 0.3 }}
            />
          </motion.div>
        ))}
      </div>
    </motion.div>
  )
}

// ─── Full interactive network diagram ───
function NetworkDiagram() {
  const containerRef = useRef(null)
  const mouseX = useMotionValue(0)
  const mouseY = useMotionValue(0)

  // Parallax per rack
  const leftX = useSpring(useTransform(mouseX, [-1, 1], [6, -6]), { stiffness: 120, damping: 20 })
  const leftY = useSpring(useTransform(mouseY, [-1, 1], [4, -4]), { stiffness: 120, damping: 20 })
  const rightX = useSpring(useTransform(mouseX, [-1, 1], [-6, 6]), { stiffness: 120, damping: 20 })
  const rightY = useSpring(useTransform(mouseY, [-1, 1], [-4, 4]), { stiffness: 120, damping: 20 })
  const hubScale = useSpring(useTransform(mouseY, [-1, 1], [0.96, 1.04]), { stiffness: 100, damping: 20 })
  const [cloudHovered, setCloudHovered] = useState(false)

  const handleMouseMove = useCallback((e) => {
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return
    mouseX.set(((e.clientX - rect.left) / rect.width) * 2 - 1)
    mouseY.set(((e.clientY - rect.top) / rect.height) * 2 - 1)
  }, [mouseX, mouseY])

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className="relative w-full max-w-3xl mx-auto"
    >
      {/* SVG connection lines (behind everything) */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 700 340" preserveAspectRatio="xMidYMid meet">
        {/* Left to center */}
        <line x1="195" y1="175" x2="310" y2="175" stroke="black" strokeWidth="2" strokeDasharray="6 4" />
        {/* Right to center */}
        <line x1="390" y1="175" x2="505" y2="175" stroke="black" strokeWidth="2" strokeDasharray="6 4" />
        {/* Center to cloud */}
        <line x1="350" y1="135" x2="350" y2="60" stroke="black" strokeWidth="2" strokeDasharray="6 4" />
        {/* Data packets */}
        <rect width="6" height="6" fill="#FF3300">
          <animateMotion dur="2.2s" repeatCount="indefinite" path="M200,172 L305,172" />
        </rect>
        <rect width="6" height="6" fill="#FF3300">
          <animateMotion dur="2.2s" repeatCount="indefinite" path="M500,172 L395,172" begin="0.7s" />
        </rect>
        <rect width="5" height="5" fill="black">
          <animateMotion dur="2.8s" repeatCount="indefinite" path="M347,130 L347,65" />
        </rect>
        <rect width="5" height="5" fill="#FF3300">
          <animateMotion dur="2.8s" repeatCount="indefinite" path="M353,65 L353,130" begin="1.2s" />
        </rect>
      </svg>

      <div className="relative flex items-center justify-between gap-4 px-4 py-8">
        {/* Left rack */}
        <ServerRack label="EDGE NODE" slotCount={5} slotPrefix="SENS" offsetX={leftX} offsetY={leftY} />

        {/* Center hub + cloud */}
        <div className="flex flex-col items-center gap-6 flex-shrink-0">
          {/* Cloud */}
          <motion.div
            onHoverStart={() => setCloudHovered(true)}
            onHoverEnd={() => setCloudHovered(false)}
            animate={{
              backgroundColor: cloudHovered ? '#FF3300' : '#FFFFFF',
              scale: cloudHovered ? 1.06 : 1,
            }}
            transition={{ duration: 0.2 }}
            className="px-6 py-2 border-3 border-black font-mono text-xs font-black uppercase tracking-widest cursor-default shadow-brutal"
            style={{ borderWidth: 3, color: cloudHovered ? 'white' : 'black' }}
          >
            LOCAL AI
          </motion.div>

          {/* Hub */}
          <motion.div
            className="w-14 h-14 border-black bg-black flex items-center justify-center shadow-brutal"
            style={{ borderWidth: 3, scale: hubScale }}
          >
            <motion.div
              className="w-4 h-4 bg-[#FF3300] rounded-full"
              animate={{ scale: [1, 1.4, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
          </motion.div>
        </div>

        {/* Right rack */}
        <ServerRack label="COMMS" slotCount={4} slotPrefix="SAT" offsetX={rightX} offsetY={rightY} />
      </div>

      {/* Status */}
      <div className="flex items-center justify-center gap-6 mt-2">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 bg-[#FF3300] border border-black" />
          <span className="font-mono text-[10px] font-bold text-black/60 uppercase tracking-wider">Active</span>
        </div>
        <span className="font-mono text-[10px] font-bold text-black/40 uppercase tracking-wider">
          Edge Inference Active
        </span>
      </div>
    </div>
  )
}

// Stagger variants
const containerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12, delayChildren: 0.3 } },
}
const itemVariants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
}

export default function Cinematic() {
  const sectionRef = useRef(null)
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  })
  const illustrationY = useTransform(scrollYProgress, [0, 0.5], [30, 0])

  return (
    <section
      ref={sectionRef}
      id="architecture"
      className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden bg-[#E5E5E5] border-y-8 border-black"
    >
      <div className="absolute top-0 left-0 right-0 h-[4px] bg-black" />

      <div className="relative z-10 max-w-[1400px] mx-auto px-6 md:px-10 py-24 flex flex-col items-center text-center gap-12">
        {/* Label */}
        <motion.span
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center gap-2 px-3 py-1 bg-white text-black font-mono font-black border-2 border-black tracking-[0.2em] uppercase shadow-brutal"
        >
          <span className="w-2 h-2 border border-black bg-[#FF3300]" />
          {CINEMATIC.label}
        </motion.span>

        {/* Interactive network diagram */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          style={{ y: illustrationY }}
          className="w-full"
        >
          <NetworkDiagram />
        </motion.div>

        {/* Text */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.4 }}
          className="flex flex-col items-center gap-4"
        >
          <motion.h2
            variants={itemVariants}
            className="font-black font-sans text-black leading-[0.9] tracking-tighter uppercase"
            style={{ fontSize: 'clamp(3.5rem, 8vw, 7.5rem)' }}
          >
            {CINEMATIC.headline}
            <br />
            <span className="text-[#FF3300]">{CINEMATIC.headlineLine2}</span>
          </motion.h2>

          <motion.p
            variants={itemVariants}
            className="text-black/70 font-body font-bold text-lg md:text-xl max-w-xl leading-tight mt-2"
          >
            {CINEMATIC.sub}
          </motion.p>
        </motion.div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-[4px] bg-black" />
    </section>
  )
}
