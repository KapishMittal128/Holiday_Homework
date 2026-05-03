import { useState, useRef } from 'react'
import { useSmoothScroll } from './hooks/useSmoothScroll'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import SectionTransition from './components/SectionTransition'
import Cinematic from './components/Cinematic'
import Features from './components/Features'
import Closing from './components/Closing'
import Footer from './components/Footer'
import ChatbotInterface from './components/ChatbotInterface'
import NotificationCenter from './components/NotificationCenter'

export default function App() {
  // Initialise Lenis smooth scroll globally
  useSmoothScroll()

  const heroSectionRef = useRef(null)

  return (
    <>
      <div className="noise">
        <Navbar />

        <main>
        {/* Hero — ref passed so scroll animations target this section */}
        <div ref={heroSectionRef}>
          <Hero sectionRef={heroSectionRef} />
        </div>

        {/* ─── Transition: Hero → Cinematic ─── */}
        <SectionTransition variant="wormhole" />

        <Cinematic />

        {/* ─── Transition: Cinematic → Features ─── */}
        <SectionTransition variant="grid" />

        <Features />

        {/* ─── Transition: Features → Closing ─── */}
        <SectionTransition variant="supernova" />

        <Closing />
      </main>

      <Footer />
    </div>
    <NotificationCenter />
    <ChatbotInterface />
    </>
  )
}
