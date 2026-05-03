/* ═══════════════════════════════════════════════════════
   Web Audio sound engine for WinCore
   Generates synthesized sounds — no external files needed.
   All sounds use Web Audio API oscillators + noise.
   ═══════════════════════════════════════════════════════ */

let audioCtx = null

function getCtx() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)()
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume()
  }
  return audioCtx
}

/* ── Hover click/tick ── */
export function playTick() {
  const ctx = getCtx()
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(3200, ctx.currentTime)
  osc.frequency.exponentialRampToValueAtTime(1800, ctx.currentTime + 0.04)
  gain.gain.setValueAtTime(0.25, ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06)
  osc.connect(gain).connect(ctx.destination)
  osc.start()
  osc.stop(ctx.currentTime + 0.06)
}

/* ── Button click ── */
export function playClick() {
  const ctx = getCtx()
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'square'
  osc.frequency.setValueAtTime(800, ctx.currentTime)
  osc.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.08)
  gain.gain.setValueAtTime(0.22, ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1)
  osc.connect(gain).connect(ctx.destination)
  osc.start()
  osc.stop(ctx.currentTime + 0.1)
}

/* ── Wormhole ambient drone (low hum) ── */
export function playWormholeDrone(duration = 2) {
  const ctx = getCtx()
  const osc1 = ctx.createOscillator()
  const osc2 = ctx.createOscillator()
  const gain = ctx.createGain()
  const filter = ctx.createBiquadFilter()

  osc1.type = 'sawtooth'
  osc1.frequency.setValueAtTime(55, ctx.currentTime)
  osc2.type = 'sine'
  osc2.frequency.setValueAtTime(110, ctx.currentTime)

  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(200, ctx.currentTime)
  filter.frequency.linearRampToValueAtTime(800, ctx.currentTime + duration * 0.5)
  filter.frequency.linearRampToValueAtTime(150, ctx.currentTime + duration)

  gain.gain.setValueAtTime(0, ctx.currentTime)
  gain.gain.linearRampToValueAtTime(0.18, ctx.currentTime + 0.3)
  gain.gain.linearRampToValueAtTime(0.14, ctx.currentTime + duration * 0.7)
  gain.gain.linearRampToValueAtTime(0, ctx.currentTime + duration)

  osc1.connect(filter)
  osc2.connect(filter)
  filter.connect(gain).connect(ctx.destination)
  osc1.start()
  osc2.start()
  osc1.stop(ctx.currentTime + duration)
  osc2.stop(ctx.currentTime + duration)
}

/* ── Network / data transmission beeps ── */
export function playDataPing() {
  const ctx = getCtx()
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(1200 + Math.random() * 600, ctx.currentTime)
  osc.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + 0.15)
  gain.gain.setValueAtTime(0.2, ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15)
  osc.connect(gain).connect(ctx.destination)
  osc.start()
  osc.stop(ctx.currentTime + 0.15)
}

/* ── Supernova explosion boom ── */
export function playExplosion() {
  const ctx = getCtx()
  const bufferSize = ctx.sampleRate * 0.8
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const data = buffer.getChannelData(0)

  // White noise burst shaped as explosion
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.15))
  }

  const source = ctx.createBufferSource()
  source.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(2000, ctx.currentTime)
  filter.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.6)
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.3, ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8)
  source.connect(filter).connect(gain).connect(ctx.destination)
  source.start()

  // Sub-bass thump
  const sub = ctx.createOscillator()
  const subGain = ctx.createGain()
  sub.type = 'sine'
  sub.frequency.setValueAtTime(60, ctx.currentTime)
  sub.frequency.exponentialRampToValueAtTime(20, ctx.currentTime + 0.5)
  subGain.gain.setValueAtTime(0.35, ctx.currentTime)
  subGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5)
  sub.connect(subGain).connect(ctx.destination)
  sub.start()
  sub.stop(ctx.currentTime + 0.5)
}

/* ── Hyperspace whoosh ── */
export function playWhoosh() {
  const ctx = getCtx()
  const bufferSize = ctx.sampleRate * 0.6
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) {
    const env = Math.sin((i / bufferSize) * Math.PI)
    data[i] = (Math.random() * 2 - 1) * env * 0.3
  }
  const source = ctx.createBufferSource()
  source.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(500, ctx.currentTime)
  filter.frequency.linearRampToValueAtTime(4000, ctx.currentTime + 0.3)
  filter.frequency.linearRampToValueAtTime(200, ctx.currentTime + 0.6)
  filter.Q.value = 2
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.25, ctx.currentTime)
  source.connect(filter).connect(gain).connect(ctx.destination)
  source.start()
}

/* ── Window open creak ── */
export function playWindowOpen() {
  const ctx = getCtx()
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(150, ctx.currentTime)
  osc.frequency.linearRampToValueAtTime(400, ctx.currentTime + 0.2)
  osc.frequency.linearRampToValueAtTime(200, ctx.currentTime + 0.4)
  gain.gain.setValueAtTime(0, ctx.currentTime)
  gain.gain.linearRampToValueAtTime(0.18, ctx.currentTime + 0.05)
  gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4)
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 800
  filter.Q.value = 5
  osc.connect(filter).connect(gain).connect(ctx.destination)
  osc.start()
  osc.stop(ctx.currentTime + 0.4)
}
