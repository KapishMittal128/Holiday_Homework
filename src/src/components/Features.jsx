import { useRef, useState } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { FEATURES } from '../constants/content'
import { playTick, playClick } from '../utils/sounds'
import { MedicalAssistUI, NavSurvivalUI, BlackoutOpsUI } from './FeatureUIs'

function FeatureCard({ card, index, onActivate }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      whileHover={{ y: -8, boxShadow: '12px 12px 0px 0px rgba(0,0,0,1)' }}
      onMouseEnter={playTick}
      whileTap={{ y: 0, boxShadow: '0px 0px 0px 0px rgba(0,0,0,1)', scale: 0.98 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ delay: index * 0.08, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      onClick={() => onActivate(card.title)}
      className="card-lift relative flex-shrink-0 w-[85vw] max-w-[500px] h-[480px] md:h-[520px] bg-white cursor-pointer border-4 border-black shadow-brutal"
    >
      {/* Image */}
      <div className="absolute inset-0">
        <img
          src={card.image}
          alt={card.title}
          className="w-full h-full object-cover opacity-80"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-white via-white/90 to-transparent" />
      </div>

      {/* Tag */}
      <div className="absolute top-6 left-6 z-10">
        <span className="px-3 py-1 bg-[#FF3300] border-2 border-black text-black text-xs font-black tracking-widest uppercase shadow-brutal">
          {card.tag}
        </span>
      </div>

      {/* Content */}
      <div className="absolute bottom-0 left-0 right-0 p-8 border-t-4 border-black bg-white z-10">
        <h3 className="font-black font-sans text-black text-3xl md:text-5xl leading-[0.9] tracking-tighter mb-4 uppercase">
          {card.title}
        </h3>
        <p className="text-[#FF3300] font-black text-sm uppercase tracking-widest mb-4 border-2 border-black px-2 py-1 inline-block">{card.sub}</p>
        <p className="text-black font-body font-bold text-base md:text-lg leading-snug max-w-sm">{card.description}</p>

        {/* Bottom arrow */}
        <div className="mt-8 flex items-center gap-2 text-black transition-colors duration-0 text-sm font-black uppercase tracking-widest">
          <span>Initialize</span>
          <svg width="18" height="18" viewBox="0 0 14 14" fill="none">
            <path d="M1 7H13M13 7L7.5 1.5M13 7L7.5 12.5" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter"/>
          </svg>
        </div>
      </div>
    </motion.div>
  )
}

export default function Features() {
  const outerRef = useRef(null)
  const [activeModal, setActiveModal] = useState(null)
  const { scrollYProgress } = useScroll({
    target: outerRef,
    offset: ['start start', 'end end'],
  })

  // Translate cards container: 0 → -(total width - viewport)
  // Each card ~720px + 32px gap = ~752px, 3 cards, move 2 card widths
  const cardX = useTransform(scrollYProgress, [0, 1], ['0%', '-63%'])

  return (
    <section
      ref={outerRef}
      id="features"
      className="relative"
      style={{ height: '350vh' }}
    >
      {/* Sticky viewport */}
      <div className="sticky top-0 h-screen overflow-hidden flex flex-col justify-center bg-[#F4F4F0]">
        {/* Section header */}
        <div className="max-w-[1400px] mx-auto px-6 md:px-10 mb-10 flex items-end justify-between">
          <div>
            <motion.span
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="text-xs font-mono font-black tracking-[0.2em] text-[#FF3300] uppercase bg-black text-white px-2 py-1 shadow-brutal"
            >
              {FEATURES.sectionLabel}
            </motion.span>
            <motion.h2
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="font-black font-sans text-black text-5xl md:text-6xl lg:text-7xl leading-[0.9] tracking-tighter mt-6 uppercase"
            >
              How SentinelAI
              <br />
              <span className="text-black/30">Empowers Operations.</span>
            </motion.h2>
          </div>
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3 }}
            className="hidden md:flex items-center gap-2 text-black text-sm"
          >
            <svg width="20" height="20" viewBox="0 0 16 16" fill="none">
              <path d="M2 8H14M8 2L14 8L8 14" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter"/>
            </svg>
            <span className="font-mono text-sm font-black uppercase tracking-widest">Scroll to explore</span>
          </motion.div>
        </div>

        {/* Horizontal scrolling cards */}
        <div className="pl-6 md:pl-10 overflow-visible">
          <motion.div
            style={{ x: cardX }}
            className="flex gap-6 md:gap-8 h-scroll-container w-max"
          >
            {FEATURES.cards.map((card, i) => (
              <FeatureCard 
                key={card.id} 
                card={card} 
                index={i} 
                onActivate={(title) => {
                  playClick()
                  setActiveModal(title)
                }}
              />
            ))}

            {/* End spacer card */}
            <div className="flex-shrink-0 w-24 md:w-32" />
          </motion.div>
        </div>

        {/* Bottom progress bar */}
        <div className="max-w-[1400px] mx-auto px-6 md:px-10 mt-10 w-full">
          <div className="flex items-center gap-4">
            <div className="flex-1 h-3 border-2 border-black bg-white overflow-hidden">
              <motion.div
                style={{ scaleX: scrollYProgress, transformOrigin: 'left' }}
                className="h-full bg-[#FF3300]"
              />
            </div>
            <motion.span
              style={{
                opacity: useTransform(scrollYProgress, [0, 0.1], [0, 1]),
              }}
              className="text-xs font-black font-mono text-black tabular-nums tracking-tighter"
            >
              {FEATURES.cards.length} SCENARIOS
            </motion.span>
          </div>
        </div>
      </div>

      {/* Feature UI Modal */}
      {activeModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black">
          <motion.div 
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="relative w-full h-full flex flex-col bg-black overflow-hidden"
          >
            <div className="flex justify-between items-center p-4 md:p-6 border-b-4 border-white bg-black">
              <span className="text-white font-mono font-black text-xl md:text-2xl uppercase tracking-widest">{activeModal} — Active</span>
              <button 
                onClick={() => { playClick(); setActiveModal(null) }} 
                className="text-black bg-white font-mono font-black px-6 py-3 border-4 border-white hover:bg-black hover:text-white transition-colors tracking-widest flex items-center gap-2 uppercase"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="square">
                  <path d="M15 18l-6-6 6-6" />
                </svg>
                Return to Core
              </button>
            </div>
            <div className="flex-1 flex overflow-hidden">
              {activeModal.includes('Medical') && <MedicalAssistUI />}
              {activeModal.includes('Navigation') && <NavSurvivalUI />}
              {activeModal.includes('Blackout') && <BlackoutOpsUI />}
            </div>
          </motion.div>
        </div>
      )}
    </section>
  )
}
