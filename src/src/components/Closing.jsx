import { useRef } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { CLOSING } from '../constants/content'
import { notify } from './NotificationCenter'


// Split text into characters for reveal animation
function SplitText({ text, baseDelay = 0, className = '' }) {
  return (
    <span className={`inline-flex flex-wrap ${className}`}>
      {text.split('').map((char, i) => (
        <motion.span
          key={i}
          initial={{ opacity: 0, y: 30, rotateX: -60 }}
          whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{
            delay: baseDelay + i * 0.03,
            duration: 0.5,
            ease: [0.22, 1, 0.36, 1],
          }}
          style={{ display: 'inline-block', perspective: 400 }}
        >
          {char === ' ' ? '\u00A0' : char}
        </motion.span>
      ))}
    </span>
  )
}

export default function Closing() {
  const sectionRef = useRef(null)
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  })

  return (
    <section
      ref={sectionRef}
      id="closing"
      className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden bg-[#F4F4F0] border-t-8 border-black"
    >
      <div className="absolute top-0 left-0 right-0 h-[4px] bg-black" />

      {/* Grid */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(rgba(0,0,0,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.08) 1px, transparent 1px)',
          backgroundSize: '80px 80px',
        }}
      />

      {/* Content */}
      <div className="relative z-10 max-w-[1400px] mx-auto px-6 md:px-10 text-center flex flex-col items-center gap-8">

        {/* Label */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.5 }}
          className="px-3 py-1 bg-black text-white text-xs font-mono font-black tracking-widest uppercase shadow-brutal border-2 border-black"
        >
          TACTICAL OS v4.0 · FIELD DEPLOYMENT
        </motion.div>

        {/* Big headline */}
        <h2
          className="font-black font-sans text-black leading-[0.9] tracking-tighter uppercase"
          style={{ fontSize: 'clamp(4rem, 10vw, 11rem)' }}
        >
          <div>
            <SplitText text={CLOSING.line1} baseDelay={0} />
          </div>
          <div>
            <SplitText text={CLOSING.line2} baseDelay={0.15} className="text-[#FF3300]" />
          </div>
        </h2>

        {/* Sub */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ delay: 0.4, duration: 0.6 }}
          className="text-black/70 font-body font-bold text-lg md:text-2xl max-w-lg leading-tight"
        >
          {CLOSING.sub}
        </motion.p>

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ delay: 0.55, duration: 0.6 }}
          className="flex items-center gap-6 flex-wrap justify-center mt-6"
        >
          <motion.button
            onClick={() => notify('Access request initiated. Encrypted channel opened.')}
            whileHover={{ x: -4, y: -4, boxShadow: '8px 8px 0px 0px rgba(0,0,0,1)' }}
            whileTap={{ x: 4, y: 4, boxShadow: '0px 0px 0px 0px rgba(0,0,0,1)' }}
            className="btn-glow px-8 py-4 bg-[#FF3300] text-black border-2 border-black font-black uppercase tracking-widest text-sm"
          >
            {CLOSING.cta}
          </motion.button>
          <motion.a
            href="#features"
            whileHover={{ x: -2, y: -2, boxShadow: '4px 4px 0px 0px rgba(0,0,0,1)' }}
            whileTap={{ x: 2, y: 2, boxShadow: '0px 0px 0px 0px rgba(0,0,0,1)' }}
            className="btn-glow px-8 py-4 bg-white text-black border-2 border-black font-black uppercase tracking-widest text-sm"
          >
            {CLOSING.secondary}
          </motion.a>
        </motion.div>

        {/* Decorative bottom line */}
        <motion.div
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ delay: 0.7, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="mt-12 w-64 h-[3px] bg-black"
        />
      </div>
    </section>
  )
}
