import { useEffect } from 'react'

export default function PresentationMode({ isActive, setIsActive }) {
  useEffect(() => {
    if (!isActive) return

    let currentStep = 0
    // Define the sequence of actions/scrolls
    const steps = [
      () => window.scrollTo({ top: 0, behavior: 'smooth' }),
      () => document.getElementById('architecture')?.scrollIntoView({ behavior: 'smooth' }),
      () => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' }),
      () => document.getElementById('closing')?.scrollIntoView({ behavior: 'smooth' }),
      () => {
        // Stop presentation mode at the end
        setIsActive(false)
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    ]

    const interval = setInterval(() => {
      currentStep++
      if (currentStep < steps.length) {
        steps[currentStep]()
      } else {
        clearInterval(interval)
      }
    }, 4000) // 4 seconds per slide/section

    return () => clearInterval(interval)
  }, [isActive, setIsActive])

  return (
    <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50">
      <button
        onClick={() => setIsActive(!isActive)}
        className={`px-4 py-2 border-2 border-black font-mono text-xs font-black uppercase tracking-widest transition-colors shadow-brutal ${
          isActive ? 'bg-[#FF3300] text-black animate-pulse' : 'bg-black text-white hover:bg-white hover:text-black'
        }`}
      >
        {isActive ? 'PRESENTATION MODE: ACTIVE (Click to Cancel)' : 'START PRESENTATION MODE'}
      </button>
    </div>
  )
}
