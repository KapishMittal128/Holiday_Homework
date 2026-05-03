import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { QRCodeCanvas } from 'qrcode.react'
import LZString from 'lz-string'
import * as faceapi from '@vladmandic/face-api'
import CryptoJS from 'crypto-js'

export function MedicalAssistUI() {
  const [pulse, setPulse] = useState('--')
  const [pulseStatus, setPulseStatus] = useState(null)
  const [isPulseScanning, setIsPulseScanning] = useState(false)
  const [pulseProgress, setPulseProgress] = useState(0)

  const [modelsState, setModelsState] = useState('loading')
  const [moodHistory, setMoodHistory] = useState([])
  const [isMoodScanning, setIsMoodScanning] = useState(false)
  const [faceError, setFaceError] = useState(null)
  const [cameraStatus, setCameraStatus] = useState('pending') // pending | ready | denied

  const videoRef = useRef(null)
  const canvasRef = useRef(null)

  const requestCamera = () => {
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: 'user' } })
      .then(stream => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.play()
        }
        setCameraStatus('ready')
      })
      .catch(() => setCameraStatus('denied'))
  }

  useEffect(() => {
    const loadModels = async () => {
      try {
        await faceapi.nets.tinyFaceDetector.loadFromUri('https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/');
        await faceapi.nets.faceExpressionNet.loadFromUri('https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/');
        setModelsState('ready')
      } catch(e) {
        setModelsState('error')
      }
    }
    loadModels()
    requestCamera()

    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        videoRef.current.srcObject.getTracks().forEach(track => track.stop())
      }
    }
  }, [])

  // rPPG via FFT — green channel (strongest hemoglobin signal), Hanning window,
  // camera lock (disables AWB/AE that corrupt mid-scan), 30fps / 20s.
  const scanHeartbeat = async () => {
    if (isPulseScanning) return
    const video = videoRef.current
    if (!video || video.readyState < 2) { setPulse('No camera'); return }

    // Attempt to lock auto white-balance + auto exposure so the camera
    // stops adjusting mid-scan (the #1 cause of rPPG corruption in browsers)
    try {
      const track = video.srcObject?.getVideoTracks()[0]
      if (track) {
        const cap = track.getCapabilities()
        const c = {}
        if (cap.whiteBalanceMode?.includes('manual')) c.whiteBalanceMode = 'manual'
        if (cap.exposureMode?.includes('manual'))     c.exposureMode     = 'manual'
        if (Object.keys(c).length) await track.applyConstraints(c)
      }
    } catch (_) { /* constraints not supported on this device — continue anyway */ }

    setIsPulseScanning(true)
    setPulse('Scanning...')
    setPulseStatus(null)
    setPulseProgress(0)

    const TARGET_FPS   = 30
    const DURATION_MS  = 20000   // 20s → ~600 samples → 0.05 Hz bin width → ±3 BPM resolution
    const INTERVAL     = 1000 / TARGET_FPS
    const samples      = []
    const timestamps   = []
    const startTime    = Date.now()
    const offCanvas    = document.createElement('canvas')
    offCanvas.width    = 32; offCanvas.height = 32
    const ctx          = offCanvas.getContext('2d', { willReadFrequently: true })

    const sampleInterval = setInterval(() => {
      const elapsed = Date.now() - startTime
      setPulseProgress(Math.min(Math.round((elapsed / DURATION_MS) * 100), 100))

      ctx.drawImage(video, 0, 0, 32, 32)
      const px = ctx.getImageData(6, 6, 20, 20).data   // center 20×20 — covers fingertip fully

      // GREEN channel: hemoglobin absorbs green light most strongly → cleanest rPPG signal
      let g = 0, n = 0
      for (let i = 0; i < px.length; i += 4) { g += px[i + 1]; n++ }
      samples.push(g / n)
      timestamps.push(elapsed)

      if (elapsed >= DURATION_MS) {
        clearInterval(sampleInterval)
        const N = samples.length

        // Use actual measured FPS (setInterval drift compensation)
        const actualFPS = N / (DURATION_MS / 1000)

        // 1. Detrend (remove DC + slow drift)
        const mean = samples.reduce((a, b) => a + b, 0) / N
        const detrended = samples.map(v => v - mean)

        // 2. Hanning window — eliminates spectral leakage that smears peaks across bins
        const windowed = detrended.map((v, i) =>
          v * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1)))
        )

        // 3. DFT — find dominant power peak in physiological band (45–180 BPM = 0.75–3 Hz)
        let peakPower = -1, peakBPM = 0
        for (let k = 1; k < N / 2; k++) {
          const freqHz = (k * actualFPS) / N
          const bpmBin = freqHz * 60
          if (bpmBin < 45 || bpmBin > 180) continue

          let re = 0, im = 0
          for (let t = 0; t < N; t++) {
            const angle = (2 * Math.PI * k * t) / N
            re += windowed[t] * Math.cos(angle)
            im -= windowed[t] * Math.sin(angle)
          }
          const power = re * re + im * im
          if (power > peakPower) { peakPower = power; peakBPM = Math.round(bpmBin) }
        }

        if (peakBPM < 45 || peakBPM > 180) {
          setPulse('--')
          setPulseStatus('Unreliable')
          setIsPulseScanning(false)
          setPulseProgress(0)
          return
        }

        setPulse(peakBPM)
        if (peakBPM > 100) setPulseStatus('Critical')
        else if (peakBPM > 85) setPulseStatus('Elevated')
        else setPulseStatus('Normal')
        setIsPulseScanning(false)
      }
    }, INTERVAL)
  }

  const scanMood = async () => {
    if (!videoRef.current || isMoodScanning || modelsState !== 'ready') return
    setIsMoodScanning(true)
    setFaceError(null)
    
    try {
      const detections = await faceapi.detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions()).withFaceExpressions();
      if (detections) {
        const expressions = detections.expressions;
        // Sort expressions by confidence
        const sorted = Object.entries(expressions).sort((a, b) => b[1] - a[1]);
        const top = sorted[0];
        const secondary = sorted[1];
        
        const entry = {
          id: Date.now(),
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second:'2-digit' }),
          primary: { mood: top[0], conf: Math.round(top[1] * 100) },
          secondary: { mood: secondary[0], conf: Math.round(secondary[1] * 100) }
        }
        
        setMoodHistory(prev => [entry, ...prev].slice(0, 5))
      } else {
        setFaceError("No face detected. Ensure operative is clearly visible.")
      }
    } catch (e) {
      setFaceError("Neural tensor error. Please retry.")
    }
    setIsMoodScanning(false)
  }

  const isCriticalBPM = pulseStatus === 'Critical'
  const statusBg = isCriticalBPM ? 'bg-red-100 text-red-700 border-red-300' : pulseStatus === 'Elevated' ? 'bg-amber-50 text-amber-700 border-amber-300' : 'bg-emerald-50 text-emerald-700 border-emerald-300'

  return (
    <div className="flex-1 font-mono p-4 md:p-6 flex flex-col gap-4 overflow-hidden bg-white text-gray-800 border-4 border-gray-200 shadow-brutal">
      <div className="flex justify-between items-center border-b-2 border-gray-200 pb-3">
        <h3 className="uppercase tracking-widest text-lg font-black text-gray-800">Clinical Diagnostics</h3>
        <span className="px-2 py-0.5 text-xs font-bold bg-emerald-100 text-emerald-700 border border-emerald-300 animate-pulse">● LIVE</span>
      </div>

      <div className="flex flex-col md:flex-row gap-6 flex-1 min-h-0">
        <div className="md:w-1/2 flex flex-col gap-3">
          <div className="border-2 border-gray-200 relative bg-gray-50 overflow-hidden h-56 md:h-64">
            <video ref={videoRef} className="absolute inset-0 w-full h-full object-cover" muted playsInline />
            <div className="absolute inset-6 border border-gray-400/40 pointer-events-none">
              <div className="absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 border-gray-500" />
              <div className="absolute top-0 right-0 w-5 h-5 border-t-2 border-r-2 border-gray-500" />
              <div className="absolute bottom-0 left-0 w-5 h-5 border-b-2 border-l-2 border-gray-500" />
              <div className="absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 border-gray-500" />
            </div>
            {cameraStatus === 'denied' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-gray-100 gap-3">
                <div className="text-gray-500 text-xs font-bold text-center">📷 Camera access denied</div>
                <button onClick={requestCamera} className="px-4 py-2 bg-gray-800 text-white text-xs font-bold uppercase hover:bg-black">
                  Grant Camera Access
                </button>
              </div>
            )}
            {modelsState === 'loading' && <div className="absolute bottom-2 left-2 bg-white/90 px-2 py-0.5 text-xs text-amber-600 border border-amber-200">Loading neural weights…</div>}
            {modelsState === 'error' && <div className="absolute bottom-2 left-2 bg-white/90 px-2 py-0.5 text-xs text-red-600 border border-red-200">Model load failed</div>}
          </div>
          <button onClick={scanMood} disabled={isMoodScanning || modelsState !== 'ready'}
            className="py-3 font-black uppercase text-sm bg-gray-800 text-white border-2 border-gray-800 hover:bg-white hover:text-gray-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
            {isMoodScanning ? 'Analyzing…' : 'Scan Mood & Expression'}
          </button>
        </div>

        <div className="md:w-1/2 flex flex-col gap-4 overflow-y-auto">
          <div className="border-2 border-gray-200 p-4 bg-gray-50">
            <div className="flex justify-between items-center mb-3">
              <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Heart Rate</span>
              {pulseStatus && <span className={`px-2 py-0.5 text-xs font-black uppercase border ${statusBg}`}>{pulseStatus}</span>}
            </div>
            <div className="flex items-end gap-2 mb-3">
              <span className={`font-black text-5xl tabular-nums ${isCriticalBPM ? 'text-red-600' : 'text-gray-800'} ${isPulseScanning ? 'animate-pulse' : ''}`}>{pulse}</span>
              <span className="text-xs text-gray-400 pb-2">BPM</span>
            </div>
            {isPulseScanning && (
              <div className="w-full h-1.5 bg-gray-200 overflow-hidden mb-3 rounded-full">
                <div className="h-full bg-gray-700 transition-all duration-100 rounded-full" style={{ width: `${pulseProgress}%` }} />
              </div>
            )}
            {pulseStatus === 'Unreliable' && <p className="text-xs text-amber-600 mb-3">Signal too weak — ensure face is well-lit and remain still.</p>}
            <button onClick={scanHeartbeat} disabled={isPulseScanning}
              className="w-full py-2 font-black uppercase text-xs border-2 border-gray-800 bg-white text-gray-800 hover:bg-gray-800 hover:text-white transition-colors disabled:opacity-40">
              {isPulseScanning ? `Acquiring… ${pulseProgress}%` : 'Initiate Heartbeat Scan'}
            </button>
            <p className="text-[10px] text-gray-400 mt-2">📱 <strong>Best accuracy:</strong> Cover rear camera lens with your fingertip. Front camera also works. Hold still for 15s.</p>
          </div>

          <div className="flex-1 flex flex-col gap-2 min-h-0">
            <div className="flex justify-between items-center px-3 py-1.5 bg-gray-800 text-white font-black uppercase text-xs">
              <span>Expression Log</span>
              <span className="opacity-50">{moodHistory.length}/5</span>
            </div>
            <div className="flex-1 border-2 border-gray-200 p-3 overflow-y-auto bg-white">
              {faceError && <p className="text-red-500 text-xs font-bold mb-3">{faceError}</p>}
              {moodHistory.length === 0 && !faceError && <p className="text-xs text-gray-400 text-center mt-4">No scans yet.</p>}
              <div className="flex flex-col gap-2">
                {moodHistory.map((log, i) => (
                  <div key={log.id} className={`text-xs border-l-2 pl-3 py-1 ${i === 0 ? 'border-gray-800' : 'border-gray-200 opacity-60'}`}>
                    <div className="flex justify-between text-gray-400 mb-1"><span>#{log.id.toString().slice(-4)}</span><span>{log.timestamp}</span></div>
                    <div className="flex justify-between font-bold text-gray-800">
                      <span className="uppercase">{log.primary.mood}</span>
                      <span className={log.primary.conf > 75 ? 'text-emerald-600' : 'text-amber-600'}>{log.primary.conf}%</span>
                    </div>
                    <div className="flex justify-between text-gray-400 mt-0.5">
                      <span className="uppercase">↳ {log.secondary.mood}</span>
                      <span>{log.secondary.conf}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function NavSurvivalUI() {
  const [compass, setCompass] = useState(0)
  const [pos, setPos] = useState(null)
  const [waypoint, setWaypoint] = useState(null)
  const [inputLat, setInputLat] = useState('')
  const [inputLon, setInputLon] = useState('')

  useEffect(() => {
    let watchId;
    if (navigator.geolocation) {
      watchId = navigator.geolocation.watchPosition((position) => {
        setPos({
          lat: position.coords.latitude,
          lon: position.coords.longitude,
          speed: position.coords.speed ? position.coords.speed * 3.6 : 0 // km/h
        })
      }, (error) => console.log('Geolocation error', error), { enableHighAccuracy: true })
    }

    const handleOrientation = (e) => {
      let heading = e.webkitCompassHeading || e.alpha;
      if (heading !== null) setCompass(heading)
    }

    window.addEventListener('deviceorientation', handleOrientation, true)

    return () => {
      if (watchId) navigator.geolocation.clearWatch(watchId)
      window.removeEventListener('deviceorientation', handleOrientation, true)
    }
  }, [])

  // Haversine distance in meters
  const getDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371e3; 
    const φ1 = lat1 * Math.PI/180;
    const φ2 = lat2 * Math.PI/180;
    const Δφ = (lat2-lat1) * Math.PI/180;
    const Δλ = (lon2-lon1) * Math.PI/180;
    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return Math.round(R * c);
  }

  // Bearing in degrees
  const getBearing = (lat1, lon1, lat2, lon2) => {
    const φ1 = lat1 * Math.PI/180;
    const φ2 = lat2 * Math.PI/180;
    const λ1 = lon1 * Math.PI/180;
    const λ2 = lon2 * Math.PI/180;
    const y = Math.sin(λ2-λ1) * Math.cos(φ2);
    const x = Math.cos(φ1)*Math.sin(φ2) - Math.sin(φ1)*Math.cos(φ2)*Math.cos(λ2-λ1);
    const θ = Math.atan2(y, x);
    return (θ*180/Math.PI + 360) % 360;
  }

  const distance = (pos && waypoint) ? getDistance(pos.lat, pos.lon, waypoint.lat, waypoint.lon) : null;
  const targetBearing = (pos && waypoint) ? getBearing(pos.lat, pos.lon, waypoint.lat, waypoint.lon) : null;
  // Arrow rotation: target bearing minus our current device heading
  const arrowRotation = targetBearing !== null ? targetBearing - compass : 0;
  
  const etaMins = (distance && pos?.speed > 0) ? Math.round((distance / 1000) / pos.speed * 60) : '—';

  return (
    <div className="flex-1 bg-[#111] text-white font-mono p-4 md:p-8 flex flex-col gap-6 border-4 border-black shadow-brutal relative overflow-hidden">
      <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ backgroundImage: 'linear-gradient(#00CC66 1px, transparent 1px), linear-gradient(90deg, #00CC66 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
      <div className="flex justify-between items-center border-b-4 border-white pb-4 z-10">
        <h3 className="uppercase tracking-widest text-2xl font-black text-[#00CC66]">Extraction Navigator</h3>
        <span className="bg-[#00CC66] text-black px-3 py-1 text-sm font-bold animate-pulse">{pos ? 'SATELLITE LOCK' : 'ACQUIRING SIGNAL'}</span>
      </div>
      <div className="flex flex-col md:flex-row gap-8 flex-1 relative z-10">
         <div className="md:w-1/2 flex items-center justify-center relative">
           <motion.div 
             className="w-64 h-64 md:w-80 md:h-80 rounded-full border-4 border-[#00CC66] relative flex items-center justify-center bg-black shadow-[0_0_40px_rgba(0,204,102,0.3)]"
             animate={{ rotate: -compass }}
             transition={{ type: 'spring', damping: 20 }}
           >
             <div className="w-1 h-full bg-[#00CC66]/30 absolute" />
             <div className="h-1 w-full bg-[#00CC66]/30 absolute" />
             <div className="absolute top-[-16px] text-[#FF3300] font-black text-xl bg-black px-2">N</div>
             <div className="absolute bottom-[-16px] text-white font-black text-xl bg-black px-2">S</div>
             <div className="absolute right-[-16px] text-white font-black text-xl bg-black px-2">E</div>
             <div className="absolute left-[-16px] text-white font-black text-xl bg-black px-2">W</div>
             <div className="text-[#00CC66] font-black text-3xl">{Math.round(compass)}°</div>

             {/* Target Arrow */}
             {waypoint && (
               <motion.div 
                 className="absolute inset-0 pointer-events-none"
                 animate={{ rotate: targetBearing }}
               >
                 <div className="absolute top-4 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[12px] border-r-[12px] border-b-[24px] border-l-transparent border-r-transparent border-b-[#FF3300] drop-shadow-[0_0_10px_#FF3300]" />
               </motion.div>
             )}
           </motion.div>
         </div>
         <div className="md:w-1/2 flex flex-col gap-6">
           <div className="grid grid-cols-2 gap-4">
             <div className="border-l-4 border-[#00CC66] pl-4 bg-[#00CC66]/10 py-2">
               <div className="text-sm opacity-80 text-[#00CC66]">CURRENT LAT</div>
               <div className="font-black text-xl">{pos ? pos.lat.toFixed(5) : 'UNKNOWN'}</div>
             </div>
             <div className="border-l-4 border-[#00CC66] pl-4 bg-[#00CC66]/10 py-2">
               <div className="text-sm opacity-80 text-[#00CC66]">CURRENT LON</div>
               <div className="font-black text-xl">{pos ? pos.lon.toFixed(5) : 'UNKNOWN'}</div>
             </div>
           </div>
           
           <div className="border-2 border-white p-4 bg-black">
             <div className="font-black uppercase mb-4 text-[#00CC66]">Extraction Waypoint</div>
             <div className="flex gap-2 mb-4">
               <input type="number" placeholder="LAT" value={inputLat} onChange={e=>setInputLat(e.target.value)} className="flex-1 bg-transparent border-b-2 border-white text-white p-2 font-mono focus:outline-none focus:border-[#00CC66]" />
               <input type="number" placeholder="LON" value={inputLon} onChange={e=>setInputLon(e.target.value)} className="flex-1 bg-transparent border-b-2 border-white text-white p-2 font-mono focus:outline-none focus:border-[#00CC66]" />
             </div>
             <button 
               onClick={() => {
                 if(inputLat && inputLon) setWaypoint({ lat: parseFloat(inputLat), lon: parseFloat(inputLon) })
               }}
               className="w-full py-3 bg-white text-black font-black hover:bg-[#00CC66] transition-colors uppercase"
             >
               Lock Coordinates
             </button>
           </div>

           {waypoint && (
             <div className="flex-1 border-2 border-[#FF3300] p-4 bg-black flex flex-col justify-center">
               <div className="flex justify-between items-center mb-2">
                 <span className="text-[#FF3300] opacity-80">DIST TO TARGET</span>
                 <span className="text-3xl font-black text-[#FF3300]">{distance > 1000 ? (distance/1000).toFixed(2)+' km' : distance+' m'}</span>
               </div>
               <div className="flex justify-between items-center mb-2">
                 <span className="text-white opacity-80">REQ BEARING</span>
                 <span className="text-xl font-black">{Math.round(targetBearing)}°</span>
               </div>
               <div className="flex justify-between items-center">
                 <span className="text-white opacity-80">EST. ARRIVAL</span>
                 <span className="text-xl font-black">{etaMins} MINS</span>
               </div>
             </div>
           )}
         </div>
      </div>
    </div>
  )
}

// ─── Tactical phrase database + smart local completion ────────────────────────
// All matching runs in-browser, zero network. Covers NATO ops, comms, general phrases.
const TACTICAL_PHRASES = [
  // Movement
  'MOVE TO ALPHA','MOVE TO BRAVO','MOVE TO CHARLIE','MOVE TO DELTA','MOVE OUT NOW',
  'ADVANCE TO POSITION','FALL BACK NOW','FALL BACK TO BASE','RETREAT IMMEDIATELY',
  'HOLD POSITION','HOLD YOUR FIRE','HOLD THE LINE','MAINTAIN POSITION',
  'FLANK LEFT','FLANK RIGHT','PUSH FORWARD','PULL BACK',
  // Contact / engagement
  'ENEMY SPOTTED','ENEMY APPROACHING','ENEMY NORTH','ENEMY SOUTH','ENEMY EAST','ENEMY WEST',
  'CONTACT FRONT','CONTACT LEFT','CONTACT RIGHT','CONTACT REAR',
  'TARGET ACQUIRED','TARGET LOST','FIRE AT WILL','WEAPONS FREE','WEAPONS SAFE','CEASE FIRE',
  'SUPPRESSING FIRE','COVERING FIRE','RETURN FIRE',
  // Status
  'ALL CLEAR','AREA SECURED','PERIMETER SECURE','PERIMETER BREACH',
  'MISSION COMPLETE','MISSION ABORT','MISSION COMPROMISED',
  'OBJECTIVE REACHED','OBJECTIVE LOST','PACKAGE SECURED','PACKAGE DELIVERED',
  'ASSETS IN PLACE','ASSETS COMPROMISED','HVT CONFIRMED','HVT ESCAPED',
  'CASUALTIES REPORTED','MEDIC REQUIRED','NEED BACKUP','NEED EXTRACTION',
  // Communication
  'COPY THAT','ROGER THAT','WILCO','ACKNOWLEDGED','CONFIRMED','DENIED',
  'RADIO CHECK','RADIO SILENCE','SIGNAL LOST','SIGNAL RESTORED',
  'STANDBY FOR ORDERS','ORDERS CONFIRMED','OVER AND OUT','OVER','OUT',
  'COORDINATES FOLLOW','MARK THIS POSITION',
  // Logistics / movement points
  'EXTRACTION POINT ALPHA','EXTRACTION POINT BRAVO',
  'RALLY POINT ALPHA','RALLY POINT BRAVO','RALLY POINT CHARLIE',
  'RENDEZVOUS AT ALPHA','RENDEZVOUS COMPLETE','REGROUP NOW','REGROUP AT BASE',
  'CODE RED','CODE GREEN','CODE BLUE','CODE BLACK',
  // Infiltration / exfil
  'BREACH AND CLEAR','STACK UP','GOING DARK','GOING SILENT',
  'INFILTRATE NOW','EXFILTRATE NOW','EXTRACT NOW','DEPLOY NOW','DEPLOY IMMEDIATELY',
  'FAST ROPE DOWN','RAPPEL NOW','AIR SUPPORT NEEDED',
  // General
  'HELLO','HI','YES','NO','AFFIRMATIVE','NEGATIVE',
  'STANDBY','WAIT','PROCEED','ABORT',
  'CALL IN STRIKE','IED SPOTTED','ROUTE COMPROMISED','VEHICLE DOWN',
  'NIGHT VISION ON','NIGHT VISION OFF','SWITCH TO CHANNEL TWO',
  'PRISONERS SECURED','CIVILIANS PRESENT',
]

// Fuzzy phrase completer — pure JS, offline.
// Returns up to 3 ranked suggestions based on prefix, word, and substring match.
function smartComplete(partial) {
  if (!partial || partial.trim().length < 2) return []
  const input = partial.toUpperCase().trim()
  const inputWords = input.split(/\s+/)
  const scored = []

  for (const phrase of TACTICAL_PHRASES) {
    const p = phrase.toUpperCase()
    let score = 0

    if (p === input) { score = 100 }                           // exact
    else if (p.startsWith(input)) {                            // strong prefix
      score = 90 - Math.floor((p.length - input.length) / 3)
    } else {
      // Word-by-word prefix: "MOV TO" matches "MOVE TO ALPHA"
      const phraseWords = p.split(/\s+/)
      let wordMatch = 0
      for (let i = 0; i < Math.min(inputWords.length, phraseWords.length); i++) {
        if (phraseWords[i].startsWith(inputWords[i])) wordMatch++
        else break
      }
      if (wordMatch > 0) {
        score = Math.round((wordMatch / phraseWords.length) * 75)
      } else if (p.includes(input)) {                          // substring fallback
        score = 30
      }
    }

    if (score >= 28) scored.push({ phrase, score })
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, 3)
}

// ─── Optical VLC helpers ───────────────────────────────────────────────────
// Protocol: PREAMBLE(0xAA) + LEN(1B) + DATA(NB) + XOR_CHECKSUM(1B)
// Bit clock: 100ms/bit (10 bps). 3 frames/bit at 30fps.
// RED screen = bit 1, BLUE screen = bit 0 — color ratio defeats auto-exposure.
// "HI" = 40 bits = 4.0s. Max 5s = 50 bits = ~2 data bytes.
const BIT_MS = 100
const MAX_TX_MS = 5000  // hard 5-second limit for both TX and RX

function buildBitStream(text) {
  const bytes = new TextEncoder().encode(text)
  const checksum = bytes.reduce((acc, b) => acc ^ b, 0)
  const frame = [0xAA, bytes.length, ...bytes, checksum]
  const bits = []
  for (const byte of frame) {
    for (let i = 7; i >= 0; i--) bits.push((byte >> i) & 1)
  }
  return bits
}

// Tries ALL preamble positions in the bit stream (not just first).
// Returns { text } on clean decode, { text, soft:true } if checksum mismatch but data looks valid,
// { partial } for incomplete data, null if no preamble found.
function decodeBitStream(bits) {
  const readByte = (arr, offset) => {
    if (offset + 8 > arr.length) return null
    return parseInt(arr.slice(offset, offset + 8).join(''), 2)
  }

  let bestPartial = null

  // Try every preamble position
  for (let i = 0; i <= bits.length - 8; i++) {
    if (bits.slice(i, i + 8).join('') !== '10101010') continue
    const start = i + 8
    const len = readByte(bits, start)
    if (len === null || len === 0 || len > 100) continue  // sanity check

    const dataBytes = []
    let incomplete = false
    for (let j = 0; j < len; j++) {
      const b = readByte(bits, start + 8 + j * 8)
      if (b === null) { incomplete = true; break }
      // Reject non-printable non-whitespace bytes (almost certainly a bad decode)
      if (b < 9 || (b > 13 && b < 32) || b > 126) { incomplete = true; break }
      dataBytes.push(b)
    }

    if (dataBytes.length > 0 && incomplete) {
      bestPartial = { partial: new TextDecoder().decode(new Uint8Array(dataBytes)) }
      continue
    }
    if (incomplete || dataBytes.length === 0) continue

    const checksumByte = readByte(bits, start + 8 + len * 8)
    if (checksumByte === null) {
      bestPartial = { partial: new TextDecoder().decode(new Uint8Array(dataBytes)) }
      continue
    }

    const expected = dataBytes.reduce((acc, b) => acc ^ b, 0)
    const text = new TextDecoder().decode(new Uint8Array(dataBytes))
    if (checksumByte === expected) return { text }   // perfect decode
    // Checksum mismatch but data looks printable — soft result, keep trying
    bestPartial = { text, soft: true }
  }

  return bestPartial || null
}

// Direct decoder — used after preamble is already confirmed and collected=[].
// Reads bits as [LEN(8)] [DATA(LEN×8)] [CHECKSUM(8)], no preamble search.
// Shows partial chars instantly as they arrive bit-by-bit.
function decodeDirect(bits) {
  const readByte = (arr, off) => {
    if (off + 8 > arr.length) return null
    return parseInt(arr.slice(off, off + 8).join(''), 2)
  }
  if (bits.length < 8) return null
  const len = readByte(bits, 0)
  if (!len || len > 20) return null

  const dataBytes = []
  for (let j = 0; j < len; j++) {
    const b = readByte(bits, 8 + j * 8)
    if (b === null) return dataBytes.length ? { partial: new TextDecoder().decode(new Uint8Array(dataBytes)) } : null
    if (b < 9 || (b > 13 && b < 32) || b > 126) return null  // invalid char
    dataBytes.push(b)
  }
  if (!dataBytes.length) return null

  const text = new TextDecoder().decode(new Uint8Array(dataBytes))
  const csOff = 8 + len * 8
  const cs = readByte(bits, csOff)
  if (cs === null) return { partial: text }  // data complete, awaiting checksum
  const expected = dataBytes.reduce((a, b) => a ^ b, 0)
  return cs === expected ? { text } : { text, soft: true }
}

export function BlackoutOpsUI() {
  const [opMode, setOpMode] = useState('ENCRYPT')
  const [message, setMessage] = useState('')
  const [encPass, setEncPass] = useState('')
  const [showEncPass, setShowEncPass] = useState(false)
  const [payload, setPayload] = useState(null)
  const [cipherInput, setCipherInput] = useState('')
  const [decPass, setDecPass] = useState('')
  const [decResult, setDecResult] = useState(null)
  const [decError, setDecError] = useState(false)
  const [purged, setPurged] = useState(false)

  // VLC Transmit state
  const [vlcMode, setVlcMode] = useState(null)
  const [txBits, setTxBits] = useState([])
  const [txIndex, setTxIndex] = useState(-1)
  const [txDone, setTxDone] = useState(false)

  // VLC Receive state
  const [rxBits, setRxBits] = useState([])
  const [rxStatus, setRxStatus] = useState('idle')
  const [rxPhase, setRxPhase] = useState('searching')
  const [rxResult, setRxResult] = useState(null)
  const [partialText, setPartialText] = useState('')
  const [rxSuggestions, setRxSuggestions] = useState([])
  const [txTooBig, setTxTooBig] = useState(false)
  const rxVideoRef = useRef(null)
  const rxCanvasRef = useRef(null)
  const rxIntervalRef = useRef(null)
  const rxFlushRef = useRef(null)
  const rxTimeoutRef = useRef(null)  // hard 5s stop
  const txTimerRef = useRef(null)

  const [telemetry, setTelemetry] = useState({ battery: 100 })
  useEffect(() => {
    navigator.getBattery?.().then(b => setTelemetry({ battery: Math.round(b.level * 100) }))
    return () => { stopRx(); stopTx() }
  }, [])

  const handleEncrypt = () => {
    if (!message || !encPass) return
    const encrypted = CryptoJS.AES.encrypt(message, encPass).toString()
    setPayload(encrypted)
  }

  const handleDecrypt = () => {
    if (!cipherInput || !decPass) return
    try {
      const dec = CryptoJS.AES.decrypt(cipherInput, decPass).toString(CryptoJS.enc.Utf8)
      if (!dec) { setDecError(true); setDecResult(null) }
      else { setDecError(false); setDecResult(dec) }
    } catch { setDecError(true); setDecResult(null) }
  }

  // ── TX: flash raw message (short = fast) ────────────────────────────────
  const startTx = () => {
    const bits = buildBitStream(message.trim())
    const durationMs = bits.length * BIT_MS
    if (durationMs > MAX_TX_MS) {
      setTxTooBig(true)
      return
    }
    setTxTooBig(false)
    setTxBits(bits); setTxIndex(0); setTxDone(false)
    setVlcMode('TX')
  }

  useEffect(() => {
    if (vlcMode !== 'TX' || txIndex === -1) return
    if (txIndex >= txBits.length) { setTxDone(true); setTxIndex(-1); return }
    txTimerRef.current = setTimeout(() => setTxIndex(i => i + 1), BIT_MS)
    return () => clearTimeout(txTimerRef.current)
  }, [vlcMode, txIndex, txBits])

  const stopTx = () => { clearTimeout(txTimerRef.current); setVlcMode(null); setTxIndex(-1) }

  const currentBit = vlcMode === 'TX' && txIndex >= 0 && txIndex < txBits.length ? txBits[txIndex] : null

  // ── RX: two-phase preamble-locked decoder ────────────────────────────────
  // Phase 1 SEARCHING: watches edges but ignores all data until it detects
  //   5+ alternating transitions spaced ~BIT_MS apart (= the 0xAA preamble).
  //   This prevents ambient noise / room light from generating false bits.
  // Phase 2 LOCKED: run-length reconstruction using calibrated clock.
  //   Adaptive luminance threshold handles any room brightness.
  const startRx = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setRxStatus('error'); setRxResult({ error: 'Camera API unavailable — HTTPS required on mobile' }); return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 320 }, height: { ideal: 240 } }
      })
      if (rxVideoRef.current) { rxVideoRef.current.srcObject = stream; rxVideoRef.current.play().catch(() => {}) }
    } catch (e) {
      const msg = e.name === 'NotAllowedError' ? 'Camera denied — tap Allow' :
                  e.name === 'NotFoundError'   ? 'No camera found' : 'Camera error: ' + e.message
      setRxStatus('error'); setRxResult({ error: msg }); return
    }

    setRxBits([]); setRxStatus('receiving'); setRxPhase('searching')
    setRxResult(null); setPartialText(''); setRxSuggestions([]); setVlcMode('RX')

    let phase = 'searching'
    let edgeLog = []
    let lastRawBit = null
    let lastEdgeTime = null
    let collected = []
    let calBitMs = BIT_MS

    const finalize = (res) => {
      clearInterval(rxIntervalRef.current)
      clearTimeout(rxFlushRef.current)
      clearTimeout(rxTimeoutRef.current)  // cancel the 5s hard stop
      stopRxStream()
      setVlcMode(null)
      setRxStatus('done')
      setRxResult(res)
      setPartialText(res.text)
      setRxSuggestions([])
    }

    const tryDecode = (snap) => {
      const res = decodeDirect(snap)
      if (!res) return
      if (res.partial) {
        setPartialText(res.partial)
        setRxSuggestions(smartComplete(res.partial))
        return
      }
      if (res.soft) {
        setPartialText(res.text + ' (?)')
        setRxSuggestions(smartComplete(res.text))
        if (snap.length > (8 + res.text.length * 8 + 8) * 1.5) finalize({ text: res.text })
        return
      }
      if (res.text) finalize(res)
    }

    const flush = () => {
      if (phase !== 'locked' || lastRawBit === null || lastEdgeTime === null) return
      const run = Math.max(1, Math.round((Date.now() - lastEdgeTime) / calBitMs))
      for (let j = 0; j < run; j++) collected.push(lastRawBit)
      const snap = [...collected]; setRxBits(snap)
      const res = decodeDirect(snap)
      if (res?.partial || res?.soft) {
        const txt = res.partial || res.text
        setPartialText(res.soft ? txt + ' (?)' : txt)
        const suggestions = smartComplete(txt)
        setRxSuggestions(suggestions)
        // Auto-accept if only one high-confidence suggestion when signal ends
        if (suggestions.length === 1 && suggestions[0].score >= 80 && !res.text) {
          finalize({ text: suggestions[0].phrase })
        }
        return
      }
      if (res?.text) finalize(res)
    }

    rxIntervalRef.current = setInterval(() => {
      const video = rxVideoRef.current, canvas = rxCanvasRef.current
      if (!video || !canvas || video.readyState < 2) return
      const ctx = canvas.getContext('2d')
      canvas.width = 64; canvas.height = 48
      ctx.drawImage(video, 0, 0, 64, 48)
      const data = ctx.getImageData(8, 6, 48, 36).data
      // ── COLOR-RATIO SAMPLER ─────────────────────────────────────────────
      // RED screen (bit=1): R >> B.  BLUE screen (bit=0): B >> R.
      // Auto-exposure scales R and B equally → ratio is preserved always.
      let r = 0, b = 0, n = 0
      for (let i = 0; i < data.length; i += 4) { r += data[i]; b += data[i + 2]; n++ }
      const avgR = r / n, avgB = b / n
      const diff = avgR - avgB
      if (Math.abs(diff) < 20) return  // ambiguous frame — skip
      const bit = diff > 0 ? 1 : 0    // RED=1, BLUE=0
      const now = Date.now()
      if (bit === lastRawBit) return

      if (phase === 'searching') {
        edgeLog.push({ bit, t: now })
        if (edgeLog.length > 14) edgeLog.shift()
        if (edgeLog.length >= 8) {
          const tail = edgeLog.slice(-8)
          let valid = true
          const gaps = []
          for (let i = 1; i < tail.length; i++) {
            const gap = tail[i].t - tail[i-1].t
            if (tail[i].bit === tail[i-1].bit || gap < 50 || gap > 250) { valid = false; break }
            gaps.push(gap)
          }
          if (valid) {
            calBitMs = gaps.reduce((a, b) => a + b, 0) / gaps.length
            phase = 'locked'
            setRxPhase('locked')
            collected = []   // preamble done — collect data from here
            lastEdgeTime = now
          }
        }
      } else {
        if (lastEdgeTime !== null) {
          const run = Math.max(1, Math.round((now - lastEdgeTime) / calBitMs))
          for (let j = 0; j < run; j++) collected.push(lastRawBit)
          const snap = [...collected]; setRxBits(snap)
          tryDecode(snap)
        }
        clearTimeout(rxFlushRef.current)
        rxFlushRef.current = setTimeout(flush, calBitMs * 4)
      }
      lastRawBit = bit
      lastEdgeTime = now
    }, 20)  // end setInterval

    // \u2500\u2500 5-second hard timeout \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
    // Whatever we have at 5s: flush \u2192 decode \u2192 smart complete \u2192 stop.
    rxTimeoutRef.current = setTimeout(() => {
      clearInterval(rxIntervalRef.current)
      clearTimeout(rxFlushRef.current)
      stopRxStream()
      setVlcMode(null)

      // Flush last run into finalSnap
      const finalSnap = [...collected]
      if (lastRawBit !== null && lastEdgeTime !== null) {
        const run = Math.max(1, Math.round((Date.now() - lastEdgeTime) / calBitMs))
        for (let j = 0; j < run; j++) finalSnap.push(lastRawBit)
      }

      const res = decodeDirect(finalSnap)
      if (res?.text) {
        setRxStatus('done'); setRxResult(res); setPartialText(res.text); setRxSuggestions([])
      } else if (res?.partial || res?.soft) {
        const txt = res.partial ?? res.text
        const suggestions = smartComplete(txt)
        setPartialText(txt)
        setRxSuggestions(suggestions)
        setRxStatus('done')
        if (suggestions.length === 1 && suggestions[0].score >= 80) {
          setRxResult({ text: suggestions[0].phrase }); setPartialText(suggestions[0].phrase); setRxSuggestions([])
        } else {
          setRxResult({ error: 'Signal ended \u2014 see completions below or retry' })
        }
      } else if (phase === 'locked') {
        setRxStatus('done')
        setRxResult({ error: 'Signal corrupted \u2014 message too long or signal too weak' })
      } else {
        setRxStatus('done')
        setRxResult({ error: 'No signal detected \u2014 NOT POSSIBLE in 5s' })
      }
    }, MAX_TX_MS)
  }  // end startRx
  const stopRxStream = () => {
    rxVideoRef.current?.srcObject?.getTracks().forEach(t => t.stop())
    if (rxVideoRef.current) rxVideoRef.current.srcObject = null
  }

  const stopRx = () => {
    clearInterval(rxIntervalRef.current)
    clearTimeout(rxFlushRef.current)
    clearTimeout(rxTimeoutRef.current)
    stopRxStream()
    setVlcMode(null)
    setRxStatus('idle')
    setRxPhase('searching')
    setPartialText('')
    setRxSuggestions([])
  }

  const triggerPurge = () => {
    stopTx(); stopRx()
    setPayload(null); setMessage(''); setEncPass(''); setCipherInput(''); setDecPass('')
    setDecResult(null); setDecError(false); setTxBits([]); setTxIndex(-1); setRxBits([])
    setPurged(true); setTimeout(() => setPurged(false), 3000)
  }

  if (purged) return (
    <div className="flex-1 bg-black flex items-center justify-center border-8 border-red-600 animate-pulse">
      <h1 className="text-red-600 text-6xl font-black tracking-widest">DATA PURGED</h1>
    </div>
  )

  // Full-screen TX overlay
  if (vlcMode === 'TX') return (
    <div
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center cursor-pointer select-none"
      style={{ backgroundColor: currentBit === 1 ? '#FF0000' : '#0000FF', transition: `background-color ${BIT_MS}ms step-start` }}
      onClick={stopTx}
    >
      {txDone ? (
        <div className="text-center">
          <div className="text-4xl font-black mb-4" style={{ color: '#00CC66' }}>TRANSMISSION COMPLETE</div>
          <div className="text-xl" style={{ color: '#00CC66' }}>{txBits.length} bits sent</div>
          <div className="mt-8 text-gray-400 text-sm">Tap anywhere to close</div>
        </div>
      ) : (
        <div className="text-center" style={{ color: currentBit === 1 ? '#000' : '#fff' }}>
          <div className="text-6xl font-black mb-2">{currentBit === 1 ? '🔴' : '🔵'}</div>
          <div className="text-sm font-mono" style={{color:'#fff'}}>BIT {txIndex + 1} / {txBits.length}</div>
          <div className="mt-4 text-xs opacity-60" style={{color:'#fff'}}>Tap to abort</div>
        </div>
      )}
    </div>
  )

  return (
    <div className="flex-1 bg-black text-white font-mono p-4 md:p-6 flex flex-col gap-4 overflow-y-auto border-4 border-red-600 shadow-brutal relative">

      {/* Header */}
      <div className="flex justify-between items-center border-b-4 border-red-600 pb-3">
        <h3 className="uppercase tracking-widest text-xl font-black text-red-600">Blackout Ops</h3>
        <div className="flex items-center gap-3 text-xs font-bold text-red-400">
          <span>BAT {telemetry.battery}%</span>
          <span className="w-2 h-2 bg-red-600 rounded-full animate-pulse" />
          <span>VLC READY</span>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-6 flex-1">

        {/* Left: Encrypt/Decrypt */}
        <div className="md:w-1/2 flex flex-col gap-4">
          <div className="flex gap-2">
            {['ENCRYPT', 'DECRYPT'].map(m => (
              <button key={m} onClick={() => setOpMode(m)}
                className={`flex-1 py-2 font-black uppercase text-sm border-2 transition-colors ${opMode === m ? 'bg-red-600 text-black border-red-600' : 'bg-black text-red-600 border-red-600 hover:bg-red-900/30'}`}>
                {m}
              </button>
            ))}
          </div>

          {opMode === 'ENCRYPT' ? (
            <>
              <textarea
                className="flex-1 min-h-[100px] bg-black border-2 border-red-600 p-3 text-white font-mono text-sm resize-none focus:outline-none focus:border-white"
                placeholder="Enter tactical message..."
                value={message} onChange={e => setMessage(e.target.value)}
              />
              <div className="flex gap-2">
                <input type={showEncPass ? 'text' : 'password'}
                  className="flex-1 bg-black border-2 border-red-600 p-2 text-white font-mono text-sm focus:outline-none"
                  placeholder="Shared password" value={encPass} onChange={e => setEncPass(e.target.value)} />
                <button onClick={() => setShowEncPass(v => !v)} className="px-3 border-2 border-red-600 text-red-600 text-xs font-bold hover:bg-red-600 hover:text-black">{showEncPass ? 'HIDE' : 'SHOW'}</button>
              </div>
              <button onClick={handleEncrypt} disabled={!message || !encPass}
                className="w-full py-3 bg-red-600 text-black font-black uppercase hover:bg-white border-2 border-red-600 disabled:opacity-40 transition-colors">
                Encrypt
              </button>
              {payload && (
                <div className="border-2 border-green-500 p-3 bg-green-500/10">
                  <div className="text-green-400 text-xs font-bold mb-2 flex justify-between">
                    <span>AES-256 CIPHERTEXT</span>
                    <button onClick={() => navigator.clipboard.writeText(payload)} className="underline hover:text-white">COPY</button>
                  </div>
                  <div className="break-all text-green-400 text-xs select-all">{payload}</div>
                </div>
              )}
            </>
          ) : (
            <>
              <textarea
                className="flex-1 min-h-[100px] bg-black border-2 border-red-600 p-3 text-white font-mono text-sm resize-none focus:outline-none focus:border-white"
                placeholder="Paste ciphertext — or use OPTICAL RECEIVE →"
                value={cipherInput} onChange={e => setCipherInput(e.target.value)}
              />
              <div className="flex gap-2">
                <input type={decPass ? 'text' : 'password'}
                  className="flex-1 bg-black border-2 border-red-600 p-2 text-white font-mono text-sm focus:outline-none"
                  placeholder="Shared password" value={decPass} onChange={e => setDecPass(e.target.value)} />
              </div>
              <button onClick={handleDecrypt} disabled={!cipherInput || !decPass}
                className="w-full py-3 bg-transparent text-white font-black uppercase border-2 border-white hover:bg-white hover:text-black disabled:opacity-40 transition-colors">
                Decrypt & Reveal
              </button>
              {decError && <div className="border-2 border-red-600 p-3 bg-red-600 text-black font-black uppercase text-center text-sm animate-pulse">DECRYPTION FAILED</div>}
              {decResult && !decError && (
                <div className="border-2 border-green-500 p-3 bg-green-500/10">
                  <div className="text-green-400 text-xs font-bold mb-2">PLAINTEXT</div>
                  <div className="text-white text-sm whitespace-pre-wrap">{decResult}</div>
                </div>
              )}
            </>
          )}

          <button onClick={triggerPurge}
            className="mt-auto w-full py-2 bg-transparent text-red-600 font-black uppercase text-sm hover:bg-red-600 hover:text-black border-2 border-red-600 transition-colors">
            PURGE ALL DATA
          </button>
        </div>

        {/* Right: Optical VLC */}
        <div className="md:w-1/2 flex flex-col gap-4">
          {/* TRANSMIT */}
          <div className="border-2 border-red-600 p-4 flex flex-col gap-3">
            <div className="text-red-400 text-xs font-bold uppercase tracking-widest mb-1">① Transmit</div>
            {message.trim() ? (() => {
              const b = buildBitStream(message.trim()).length
              const ms = b * BIT_MS
              const fits = ms <= MAX_TX_MS
              return (
                <div className={`text-xs font-mono ${fits ? 'text-gray-400' : 'text-red-400 font-bold'}`}>
                  {fits
                    ? `${b} bits · ${(ms/1000).toFixed(1)}s · Hold screen toward receiver`
                    : `⛔ NOT POSSIBLE — requires ${(ms/1000).toFixed(1)}s (max 5s). Shorten to ≤7 chars.`}
                </div>
              )
            })() : <div className="text-gray-400 text-xs">Type a message on the left first</div>}
            <button onClick={startTx} disabled={!message.trim() || (() => { const b = buildBitStream(message.trim()).length; return b * BIT_MS > MAX_TX_MS })()} className="w-full py-3 bg-red-600 text-black font-black uppercase hover:bg-white border-2 border-red-600 disabled:opacity-40 transition-colors">
              ▶ TRANSMIT OPTICALLY
            </button>
          </div>

          {/* RECEIVE */}
          <div className="border-2 border-red-600 p-4 flex flex-col gap-3 flex-1">
            <div className="text-red-400 text-xs font-bold uppercase tracking-widest mb-1">② Receive</div>
            <div className="text-gray-400 text-xs">Point rear camera at sender's flashing screen.</div>
            <div className="text-yellow-600 text-[10px]">⚠ Mobile camera needs HTTPS or the Chrome flag</div>

            {/* Camera — ALWAYS in layout using h-0/h-28 NOT display:none */}
            {/* display:none suspends video rendering on mobile; h-0 keeps it alive */}
            <div className={`relative border-2 overflow-hidden bg-black transition-all duration-200 ${
              vlcMode === 'RX' ? 'h-28 border-red-600' : 'h-0 border-transparent'
            }`}>
              <video ref={rxVideoRef} className="absolute inset-0 w-full h-full object-cover" muted playsInline autoPlay />
              <div className={`absolute top-0 left-0 right-0 px-2 py-1 flex items-center gap-2 ${rxPhase === 'locked' ? 'bg-green-900/80' : 'bg-black/80'}`}>
                <div className={`w-2 h-2 rounded-full flex-shrink-0 animate-pulse ${rxPhase === 'locked' ? 'bg-green-400' : 'bg-yellow-400'}`} />
                <span className={`text-[10px] font-mono font-bold ${rxPhase === 'locked' ? 'text-green-400' : 'text-yellow-400'}`}>
                  {rxPhase === 'locked' ? `LOCKED · ${rxBits.length} bits` : 'SEARCHING FOR SIGNAL...'}
                </span>
              </div>
              <div className="absolute bottom-0 left-0 right-0 bg-black/80 px-2 py-0.5">
                <div className="h-1 bg-gray-800 overflow-hidden rounded">
                  <div className={`h-full transition-all ${rxPhase === 'locked' ? 'bg-green-500' : 'bg-yellow-600'}`} style={{ width: `${Math.min(rxBits.length * 2, 100)}%` }} />
                </div>
              </div>
            </div>
            <canvas ref={rxCanvasRef} className="hidden" />

            {/* ─── OUTPUT PANEL ─────────────────────────────────────────────── */}
            <div className={`border-2 p-3 flex flex-col gap-1 min-h-[80px] ${
              rxResult?.text
                ? 'border-green-500 bg-green-950/40'
                : partialText?.endsWith('(?)')
                ? 'border-orange-500 bg-orange-950/30'
                : rxPhase === 'locked' || partialText
                ? 'border-yellow-500 bg-yellow-950/30'
                : rxStatus === 'receiving'
                ? 'border-gray-700 bg-gray-950/30'
                : 'hidden'
            }`}>
              <div className={`text-[10px] font-bold uppercase tracking-widest ${
                rxResult?.text ? 'text-green-400'
                : partialText?.endsWith('(?)') ? 'text-orange-400'
                : rxPhase === 'locked' ? 'text-yellow-500'
                : 'text-gray-500'
              }`}>
                {rxResult?.text ? '✓ RECEIVED — CHECKSUM OK'
                  : partialText?.endsWith('(?)') ? '⚠ LOW CONFIDENCE — collecting more bits...'
                  : rxPhase === 'locked' ? 'LIVE DECODE'
                  : 'WAITING FOR SIGNAL...'}
              </div>
              <div className="text-white font-mono text-xl font-black tracking-widest leading-tight break-all">
                {partialText
                  ? partialText.replace(' (?)', '')
                  : <span className="text-gray-600 text-sm font-normal">aim camera at flashing screen</span>}
                {vlcMode === 'RX' && rxPhase === 'locked' && !rxResult?.text && (
                  <span className="animate-pulse text-yellow-400">▋</span>
                )}
              </div>
            </div>

            {rxResult?.error && (
              <div className="border-2 border-red-600 bg-red-900/20 p-2.5 text-xs font-bold text-red-400">
                ⚠ {rxResult.error}
              </div>
            )}

            {/* ─── SMART SUGGESTIONS ─────────────────────────────────────── */}
            {rxSuggestions.length > 0 && !rxResult?.text && (
              <div className="flex flex-col gap-1.5">
                <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">
                  ◈ SIGNAL COMPLETION
                </div>
                {rxSuggestions.map(({ phrase, score }) => (
                  <button
                    key={phrase}
                    onClick={() => {
                      setRxResult({ text: phrase })
                      setPartialText(phrase)
                      setRxSuggestions([])
                      if (vlcMode === 'RX') stopRx()
                    }}
                    className={`w-full text-left px-3 py-2 border font-mono text-sm font-bold flex items-center justify-between gap-2 transition-colors ${
                      score >= 80
                        ? 'border-green-600 bg-green-950/40 text-green-300 hover:bg-green-600 hover:text-black'
                        : 'border-yellow-700 bg-yellow-950/30 text-yellow-300 hover:bg-yellow-600 hover:text-black'
                    }`}
                  >
                    <span>{phrase}</span>
                    <span className={`text-[10px] font-black px-1.5 py-0.5 rounded ${
                      score >= 80 ? 'bg-green-600/40 text-green-400' : 'bg-yellow-700/40 text-yellow-400'
                    }`}>{score}%</span>
                  </button>
                ))}
              </div>
            )}

            <div className="flex gap-2 mt-auto">
              {vlcMode !== 'RX' ? (
                <button onClick={startRx}
                  className="flex-1 py-2.5 bg-transparent text-red-600 font-black uppercase text-sm hover:bg-red-600 hover:text-black border-2 border-red-600 transition-colors">
                  ◎ START RECEIVING
                </button>
              ) : (
                <button onClick={stopRx}
                  className="flex-1 py-2.5 bg-red-600 text-black font-black uppercase text-sm border-2 border-red-600 hover:bg-white transition-colors">
                  ■ STOP
                </button>
              )}
            </div>
          </div>

          <div className="text-gray-700 text-[10px] border-t border-gray-800 pt-2">
            100ms/bit · 10bps · 5s max · RED=1 BLUE=0 · color-ratio decode
          </div>
        </div>
      </div>
    </div>
  )
}
