import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { playTick, playClick } from '../utils/sounds'

// ─── Knowledge Base ────────────────────────────────────────────────────────────
// Each entry: { keywords: [...], response: '...', emergency: '...' (optional) }
const KB = [
  {
    id: 'greeting',
    label: 'Hello',
    keywords: ['hi','hello','hey','greetings','good morning','good evening','good afternoon','sup','yo','hiya','howdy'],
    response: `SENTINEL EDGE AI — ONLINE\n\nSystem status: All modules operational.\nMode: Offline · Zero network · AES-256 active\n\nReady to assist. Ask me about:\n• Wound treatment & first aid\n• Extraction & navigation\n• Ambush response & cover\n• Comms failure & encryption\n• Vitals, CBRN, shelter, night ops\n• Type "help" for full capability list`,
    emergency: `• System ONLINE — all modules ready\n• Type your emergency situation now\n• e.g. "gunshot wound" or "ambush"`,
  },
  {
    id: 'identity',
    label: 'Who Are You',
    keywords: ['who are you','what are you','your name','tell me about yourself','introduce','sentinel','tacai','ai','bot','assistant'],
    response: `SENTINEL EDGE AI\nVersion: 3.1 · Build: OFFLINE-ONLY\n\nI am a tactical AI assistant embedded in the TACAI platform. I operate with zero network dependency — all processing is local to this device.\n\nCapabilities:\n• Tactical field guidance (TCCC, ambush, navigation)\n• Medical protocols (MARCH, CASEVAC, vitals)\n• Encryption & secure comms advisory\n• CBRN, shelter, night operations\n• 16 tactical knowledge modules\n\nAll responses are based on standard military doctrine. For life-threatening emergencies, activate Emergency Mode.`,
    emergency: `• Sentinel AI — OFFLINE tactical assistant\n• Emergency Mode: bullet-point actions only\n• Ask your situation now`,
  },
  {
    id: 'thanks',
    label: 'Acknowledged',
    keywords: ['thanks','thank you','roger','copy','acknowledged','good','understood','got it','affirmative','ok','okay','cool'],
    response: `Acknowledged. Standing by for next query.\n\nEmergency Mode available if situation escalates. Stay alert.`,
    emergency: `• Standing by\n• Call out next action`,
  },
  {
    id: 'status',
    label: 'System Status',
    keywords: ['status','system','online','offline','ready','operational','check','ping','alive','working'],
    response: `SYSTEM STATUS REPORT\n\n• Sentinel AI:       OPERATIONAL\n• Network:           DISCONNECTED (by design)\n• Encryption module: AES-256 READY\n• Optical VLC:       READY (~80m range)\n• Medical scanner:   CAMERA REQUIRED\n• GPS navigator:     AWAITING LOCK\n• Knowledge base:    16 modules loaded\n\nAll systems nominal. Zero cloud dependency.`,
    emergency: `• ALL SYSTEMS OPERATIONAL\n• Encryption: ready\n• Comms: optical VLC available\n• Medical: camera required`,
  },
  {
    id: 'gunshot',
    label: 'Gunshot Wound',
    keywords: ['gunshot','gsw','bullet','shot','wound','bleeding','hemorrhage','blood loss','arterial'],
    response: `GUNSHOT WOUND PROTOCOL:\n1. Apply direct pressure with sterile gauze — do NOT remove once placed.\n2. If arterial bleed (bright red, pulsing): apply tourniquet 2–3 inches above wound, NOT on joint.\n3. Tighten until bleeding stops. Mark time on skin with marker.\n4. Pack cavity wounds with hemostatic gauze (QuikClot). Pack firmly.\n5. Elevate limb if possible. Keep patient warm — prevent hypothermia.\n6. Treat for shock: lay flat, elevate legs 12 inches, preserve body heat.\n7. Monitor airway. Initiate MEDEVAC request immediately.`,
    emergency: `• Tourniquet NOW — 2–3 inches above wound\n• Pack cavity with gauze, apply hard pressure\n• Mark tourniquet time on skin\n• Call MEDEVAC`,
  },
  {
    id: 'extraction',
    label: 'Extraction Protocol',
    keywords: ['extraction','extract','evacuate','evacuation','evac','rally','egress','exfil','exfiltrate','medevac'],
    response: `EXTRACTION PROTOCOL:\n1. Confirm MEDEVAC 9-Line: Location, freq, call sign, # patients, special equipment, patient nationality, terrain, marking method, patient status.\n2. If Rally Point Alpha is compromised — fall back to RP Bravo (4.2km NE, heading 045°).\n3. Move under cover: use low ground, avoid ridgelines and open areas.\n4. Maintain radio silence unless transmitting on secure freq.\n5. Mark LZ with VS-17 panel or IR strobe (air side only).\n6. Security element holds perimeter until aircraft confirms visual.`,
    emergency: `• Activate 9-Line MEDEVAC immediately\n• Move to RP Bravo — heading 045°, 4.2km\n• Mark LZ with IR strobe\n• Hold perimeter until aircraft confirms`,
  },
  {
    id: 'navigation',
    label: 'Navigate Without GPS',
    keywords: ['navigation','navigate','gps','lost','direction','compass','bearing','map','terrain','dead reckoning','celestial','star','north'],
    response: `DEAD RECKONING / CELESTIAL NAVIGATION:\n1. Identify Polaris (North Star) — find Orion's Belt, follow to Big Dipper, extend 5× the dipper length.\n2. Analog compass: hold level, rotate until N aligns. Shoot azimuth to target.\n3. Pace count: 120 double-paces ≈ 100m on flat terrain. Adjust for slope/load.\n4. Terrain association: match landforms (ridges, draws, saddles) to map contours.\n5. Time-shadow method: plant stick, mark shadow tip every 15 min — line points East-West.\n6. Maintain heading log: record every bearing change and distance traveled.`,
    emergency: `• Identify North Star or use compass\n• Last known grid: hold course on azimuth\n• Pace count every 100m\n• Signal aircraft with mirror or strobe`,
  },
  {
    id: 'ambush',
    label: 'Ambush Response',
    keywords: ['ambush','contact','fire','attack','engage','enemy','incoming','ied','explosion','ifv','suppress'],
    response: `IMMEDIATE ACTION — AMBUSH:\n1. React to contact: RETURN FIRE immediately — do NOT freeze.\n2. Identify fire direction — call out "CONTACT [direction] [distance]".\n3. Break ambush: assault THROUGH the ambush (never away — you're in the kill zone).\n4. Suppress with volume of fire while elements bound forward.\n5. Consolidate: establish 360° security, account for all personnel.\n6. SALUTE report: Size, Activity, Location, Unit, Time, Equipment.\n7. Request CAS/QRF if overwhelmed. Initiate CASEVAC for wounded.`,
    emergency: `• Return fire immediately\n• Assault THROUGH the ambush\n• Call contact report: direction + distance\n• Account for all personnel`,
  },
  {
    id: 'firstaid',
    label: 'Tactical First Aid',
    keywords: ['first aid','medic','casualty','tccc','care under fire','airway','breathing','circulation','cpr','unconscious','pulse','shock'],
    response: `TCCC — TACTICAL COMBAT CASUALTY CARE:\nPhase 1 (Care Under Fire):\n• Return fire. Move casualty to cover. Apply tourniquet if life-threatening limb bleed.\n\nPhase 2 (Tactical Field Care):\nM-A-R-C-H Protocol:\n• M — Massive hemorrhage: tourniquet/hemostatic dressing\n• A — Airway: jaw thrust, NPA if unconscious\n• R — Respiration: check for tension pneumo (needle decompress if needed)\n• C — Circulation: IV/IO access, fluid resuscitation\n• H — Hypothermia: wrap in casualty blanket\n\nPhase 3: MEDEVAC as soon as tactically feasible.`,
    emergency: `• M: Tourniquet on bleeds NOW\n• A: Open airway — jaw thrust\n• R: Check breathing — seal chest wounds\n• C: Elevate legs for shock\n• Call MEDEVAC`,
  },
  {
    id: 'comms',
    label: 'Comms Failure',
    keywords: ['radio','comms','communication','signal','frequency','jamming','encrypted','secure','channel','sitrep','report'],
    response: `COMMS FAILURE PROTOCOL:\n1. Check power source and antenna connection first.\n2. Switch to alternate frequency (pre-planned PACE plan: Primary → Alternate → Contingency → Emergency).\n3. If all freqs jammed: use pre-planned time-distance schedule (TDS) — transmit at designated times only.\n4. Visual signals: VS-17 panel, signal mirror (5–10 mile range), smoke (GREEN = friendly, RED = request MEDEVAC).\n5. Use TACAI Optical VLC for local encrypted message transfer — no radio required.\n6. Runner protocol: dispatch with encrypted written message if all else fails.`,
    emergency: `• Switch to contingency freq immediately\n• Pop GREEN smoke for friendly position\n• Use VS-17 panel for air assets\n• Activate optical comms (TACAI Feature 3)`,
  },
  {
    id: 'heartrate',
    label: 'Assess Vital Signs',
    keywords: ['heart rate','pulse','vitals','blood pressure','oxygen','spo2','breathing rate','temperature','assess','triage','consciousness'],
    response: `FIELD VITAL SIGNS ASSESSMENT:\n• Pulse: Radial (wrist) or carotid (neck). Normal: 60–100 BPM. Combat stress: up to 150 BPM normal.\n• Respiration: Count chest rises for 30s × 2. Normal: 12–20/min. >30 or <8 = critical.\n• Consciousness: AVPU scale — Alert / Voice response / Pain response / Unresponsive.\n• Skin: Pale + clammy = shock. Hot + dry = hyperthermia. Blue lips = hypoxia.\n• Capillary refill: Press fingernail 2s. Refill >2s = poor perfusion.\n• Use TACAI Medical Feature for camera-based heart rate scan (fingertip on rear lens).`,
    emergency: `• Check carotid pulse — unconscious patient\n• AVPU: Alert/Voice/Pain/Unresponsive\n• Pale + clammy = treat for shock\n• >30 breaths/min = critical — airways`,
  },
  {
    id: 'mvp',
    label: 'Maintain Cover',
    keywords: ['cover','concealment','position','hide','sniper','observation','surveillance','camouflage','camo','prone','firing position'],
    response: `COVER & CONCEALMENT:\n• Cover (ballistic protection): concrete walls, engine block, packed earth 18"+, trees 12"+ diameter.\n• Concealment (visual only): bushes, shadows, smoke — does NOT stop bullets.\n• POSITION selection: choose defiladed ground, avoid silhouetting against skyline.\n• SHOOT-MOVE-COMMUNICATE: never fire from same position twice in succession.\n• Camouflage: break up outline, match background, avoid shine (face paint, tape optics).\n• Sniper awareness: stop-look-listen every 30s, move in 3–5 second rushes.\n• Urban: stay 1m back from windows to eliminate muzzle flash signature.`,
    emergency: `• GET DOWN — stay below cover line\n• Identify direction of fire\n• 3–5 second rushes to next cover\n• Never silhouette against skyline`,
  },
  {
    id: 'water',
    label: 'Water / Hydration',
    keywords: ['water','hydration','dehydration','purify','filter','drink','thirst','heat','source','river','stream'],
    response: `FIELD WATER PROCUREMENT:\n1. Sources (priority): running water > standing water > ground seep > vegetation.\n2. Purification: Boil 3 minutes (5 min above 6500ft). OR iodine/chlorine tablets (wait 30 min).\n3. Signs of dehydration: dark urine, headache, confusion, rapid heart rate.\n4. Consumption: 0.5L/hr in moderate activity, 1L/hr in intense heat/exertion.\n5. Combat dehydration = major combat effectiveness degradation — hydrate BEFORE thirst.\n6. Do NOT drink salt water or urine — accelerates dehydration.`,
    emergency: `• Find running water immediately\n• Purify before drinking — boil or tablets\n• 0.5L minimum per hour\n• Dark urine = critically dehydrated`,
  },
  {
    id: 'night',
    label: 'Night Operations',
    keywords: ['night','dark','nvg','night vision','nv','low light','darkness','nocturnal','ops','blackout'],
    response: `NIGHT OPERATIONS:\n1. Dark adaptation: 30 min to reach full night vision — protect by avoiding white light.\n2. Off-center viewing: look 10° to the side of an object — rods are more sensitive than fovea.\n3. IR strobes and lasers (PEQ-15, DBAL): invisible to naked eye, visible to NVG — use for marking.\n4. Noise discipline: all metal gear taped/padded. Communicate via hand signals or squeeze comm.\n5. Navigation: memorize azimuth and pace count BEFORE dark. Use terrain features, not GPS exclusively.\n6. Threat detection: slow, deliberate scanning — movement is more detectable than shape at night.`,
    emergency: `• Preserve night vision — NO white light\n• Use IR strobe for friendly marking\n• Move slowly — sound discipline critical\n• Off-center viewing for objects in dark`,
  },
  {
    id: 'land-nav',
    label: 'Grid Coordinate',
    keywords: ['grid','coordinate','utm','mgrs','latitude','longitude','location','position','six digit','eight digit'],
    response: `MGRS / GRID COORDINATE READING:\n1. MGRS format: Grid Zone → 100km square → Easting → Northing. Example: 43RGJ 12345 67890\n2. Read RIGHT then UP (Easting before Northing — "Right and Up").\n3. 6-digit grid: 100m accuracy. 8-digit: 10m. 10-digit: 1m.\n4. Converting to decimal degrees: use the Latitude/Longitude panel in TACAI Navigator.\n5. Back-azimuth: add 180° (or subtract if >180°) to shoot back along your direction.\n6. Resection: shoot azimuth to two known points, back-azimuth lines intersect = your position.`,
    emergency: `• Report position as MGRS 8-digit grid\n• Read RIGHT then UP\n• Back-azimuth to return to base\n• Mark position before moving`,
  },
  {
    id: 'chemical',
    label: 'CBRN / Chemical Threat',
    keywords: ['chemical','biological','radiological','nuclear','cbrn','nbc','gas','nerve agent','blister','smoke','contamination','decontamination'],
    response: `CBRN IMMEDIATE ACTIONS:\n1. MISSION ORIENTED PROTECTIVE POSTURE (MOPP): assess threat level, don appropriate level.\n2. Nerve agent (runny nose, pinpoint pupils, seizures): administer autoinjector (atropine + 2-PAM Cl) to thigh or outer arm.\n3. Blister agent (skin irritation, blisters, eye pain): flush with copious water for 15 min. Do NOT rub.\n4. Decontamination: brush off, cut away contaminated clothing, M291 SDK kit or water flush.\n5. Move upwind and uphill from contaminated area.\n6. Report: type of agent (if known), casualties, current location, wind direction.`,
    emergency: `• Don gas mask IMMEDIATELY\n• Move upwind + uphill\n• Nerve agent: autoinjector to thigh\n• Report: agent type, wind, casualties`,
  },
  {
    id: 'encryption',
    label: 'Data Encryption',
    keywords: ['encrypt','decrypt','cipher','password','aes','secure','message','code','blackout','vlc','transmission','optical'],
    response: `TACAI BLACKOUT OPS — ENCRYPTION GUIDE:\n1. Go to Feature 3: Blackout Ops.\n2. ENCRYPT panel: type tactical message → enter shared password → click Encrypt.\n3. AES-256 ciphertext is generated — mathematically unbreakable without the password.\n4. OPTICAL TRANSMIT: click BEGIN OPTICAL TRANSMIT — device screen flashes WHITE/BLACK binary encoding.\n5. Receiving device: click START RECEIVING — camera decodes the light pattern back to ciphertext.\n6. Enter same shared password on receiving device → Decrypt & Reveal.\n7. PURGE ALL DATA: wipes all keys, messages, and ciphertext from memory instantly.`,
    emergency: `• PURGE ALL DATA immediately if compromised\n• Share password verbally before separation\n• Optical range: up to 80m in low light\n• No network or Bluetooth required`,
  },
  {
    id: 'mood',
    label: 'Stress / Mental State',
    keywords: ['stress','ptsd','mental','anxiety','fear','panic','shock','trauma','calm','breathe','psychological','state','morale'],
    response: `ACUTE COMBAT STRESS MANAGEMENT:\n1. Tactical breathing: inhale 4s → hold 4s → exhale 4s → hold 4s. Reduces heart rate within 60s.\n2. Ground yourself: name 5 things you can see, 4 you can hear, 3 you can touch.\n3. Tunnel vision + trembling + racing heart = adrenaline response — NORMAL. Control it.\n4. Buddy check: look for withdrawal, aggression, confusion, staring — signs of acute stress reaction.\n5. De-briefing after contact is critical — do not suppress events.\n6. Use TACAI Medical Feature 1 for mood and expression scan — identifies stress indicators from facial analysis.`,
    emergency: `• Tactical breathing: 4-4-4-4 cycle\n• Do NOT isolate — stay with your team\n• Ground: 5 see / 4 hear / 3 touch\n• Report any dissociation to medic`,
  },
  {
    id: 'shelter',
    label: 'Field Shelter',
    keywords: ['shelter','shelter in place','cold','hypothermia','rain','weather','bivouac','sleep','rest','campfire','fire','warmth'],
    response: `FIELD SHELTER CONSTRUCTION:\n1. Site selection: elevated ground (avoid drainage paths), near water but not flood risk, concealed from observation.\n2. Poncho lean-to: string cord between trees at chest height, drape poncho at 45°, stake corners.\n3. Debris hut: frame with long branch, cover with branches, pile 3ft of leaves on top (insulation).\n4. Heat retention: ground insulation is MORE critical than overhead — cold ground kills faster than rain.\n5. Fire discipline: small, smokeless fires. Use dead wood (dry = less smoke). Dakota hole fire pit for concealment.\n6. Hypothermia treatment: remove wet clothing, insulate from ground, warm core first (armpits, groin, neck).`,
    emergency: `• Insulate from ground immediately\n• Hypothermia: warm core not extremities\n• Remove wet clothing in shelter\n• Small smokeless fire in Dakota hole`,
  },
  {
    id: 'tacai',
    label: 'About TACAI',
    keywords: ['tacai','system','features','what can you do','help','capability','overview','demo','platform','how'],
    response: `TACAI — TACTICAL AI COMBAT ASSISTANT:\nAll processing is 100% local. Zero network dependency. Zero data transmission.\n\nFeature 1 — MEDICAL ASSISTANCE:\n• Real-time facial expression + mood analysis (face-api.js, runs locally)\n• Camera-based heart rate scan via rPPG (green channel FFT, fingertip-on-lens)\n\nFeature 2 — EXTRACTION NAVIGATOR:\n• Live GPS tracking with Haversine distance calculation\n• Device compass integration for real-time bearing to waypoint\n• ETA calculation based on current speed\n\nFeature 3 — BLACKOUT OPS:\n• AES-256 local message encryption/decryption\n• Optical VLC air-gap transmission (screen flash → camera decode, up to 80m)\n• Zero-trust device identity via Web Crypto API\n\nSentinel AI: Fully offline keyword-based tactical assistant. No API. No cloud.`,
    emergency: `• Feature 1: Medical scan + mood\n• Feature 2: GPS navigation to waypoint\n• Feature 3: Encrypt + optical transmit\n• All systems: fully offline`,
  },
]

// ─── Matching Engine ─────────────────────────────────────────────────────────
function getResponse(input, emergency) {
  const q = input.toLowerCase().trim()
  let best = null, bestScore = 0

  for (const entry of KB) {
    let score = 0
    for (const kw of entry.keywords) {
      if (q.includes(kw)) score += kw.split(' ').length  // multi-word keywords score higher
    }
    if (score > bestScore) { bestScore = score; best = entry }
  }

  if (!best || bestScore === 0) {
    return `Command not recognized. Try asking about: wound treatment, extraction, navigation, ambush response, first aid, comms, encryption, or type "help" for a full capability overview.`
  }

  return emergency && best.emergency ? best.emergency : best.response
}

// Only 3 most critical quick-access chips for demo
const CHIPS = [
  { label: '🩸 Gunshot Wound', query: 'gunshot wound' },
  { label: '💨 Ambush Response', query: 'ambush' },
  { label: '📡 Extraction', query: 'extraction protocol' },
]

// ─── Component ───────────────────────────────────────────────────────────────
export default function ChatbotInterface() {
  const [isOpen, setIsOpen] = useState(false)
  const [isFullScreen, setIsFullScreen] = useState(false)
  const [emergencyMode, setEmergencyMode] = useState(false)
  const [messages, setMessages] = useState([
    { sender: 'ai', text: 'SENTINEL EDGE AI — OFFLINE\n\nAll processing is local. Zero network.\nAsk me anything: wounds, extraction, navigation, ambush, encryption, vitals — or say hi.', ts: new Date() }
  ])
  const [inputValue, setInputValue] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const messagesEndRef = useRef(null)

  useEffect(() => {
    const handleOpen = (e) => {
      setIsOpen(true)
      setIsFullScreen(!!e.detail?.fullScreen)
    }
    window.addEventListener('sentinel-open-chatbot', handleOpen)
    return () => window.removeEventListener('sentinel-open-chatbot', handleOpen)
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  const handleSend = (text) => {
    const t = text.trim()
    if (!t) return
    playClick()
    setMessages(prev => [...prev, { sender: 'user', text: t, ts: new Date() }])
    setInputValue('')
    setIsTyping(true)
    setTimeout(() => {
      const reply = getResponse(t, emergencyMode)
      setMessages(prev => [...prev, { sender: 'ai', text: reply, ts: new Date() }])
      setIsTyping(false)
      playTick()
    }, 120 + Math.random() * 180)
  }

  return (
    <>
      {/* Floating Toggle */}
      <motion.button
        id="chatbot"
        onClick={() => { playClick(); setIsOpen(v => !v) }}
        className="fixed bottom-8 left-8 z-50 w-16 h-16 bg-black border-4 border-[#FF3300] shadow-brutal flex items-center justify-center cursor-pointer"
        whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#FF3300" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter">
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        </svg>
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className={`fixed z-[100] flex flex-col shadow-brutal transition-all duration-300 ${
              isFullScreen
                ? 'inset-0 w-full h-full border-0 bg-white'
                : 'bottom-28 left-8 w-[92vw] max-w-[440px] h-[580px] border-4 border-black bg-white'
            }`}
          >
            {/* Header */}
            <div className={`px-4 py-3 flex items-center justify-between border-b-4 border-black transition-colors flex-shrink-0 ${emergencyMode ? 'bg-red-600' : 'bg-black'}`}>
              <div className="flex items-center gap-3">
                <div className={`w-2.5 h-2.5 rounded-full animate-pulse flex-shrink-0 ${emergencyMode ? 'bg-white' : 'bg-[#FF3300]'}`} />
                <div>
                  <div className={`font-black uppercase tracking-widest text-sm leading-none ${emergencyMode ? 'text-white' : 'text-[#FF3300]'}`}>
                    {emergencyMode ? '⚠ EMERGENCY' : 'Sentinel AI'}
                  </div>
                  <div className={`text-[10px] mt-0.5 ${emergencyMode ? 'text-red-200' : 'text-gray-400'}`}>
                    Offline · {KB.length} modules
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => { playClick(); setEmergencyMode(v => !v) }}
                  className={`px-3 py-1.5 font-mono font-black text-[11px] uppercase border-2 transition-colors ${
                    emergencyMode
                      ? 'bg-white text-red-600 border-white'
                      : 'bg-[#FF3300] text-black border-[#FF3300] hover:bg-white hover:text-[#FF3300]'
                  }`}
                >
                  {emergencyMode ? 'Cancel' : '🔴 Emergency'}
                </button>
                <button onClick={() => { playClick(); setIsOpen(false) }} className="text-gray-400 hover:text-white font-black text-lg leading-none ml-1">✕</button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 bg-[#F7F7F5] min-h-0">
              {messages.map((msg, idx) => (
                <div key={idx} className={`flex gap-2 ${msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                  {/* Avatar */}
                  <div className={`w-7 h-7 flex-shrink-0 flex items-center justify-center font-black text-[10px] border-2 mt-0.5 ${
                    msg.sender === 'user' ? 'bg-[#FF3300] text-black border-[#FF3300]' : 'bg-black text-[#FF3300] border-black'
                  }`}>
                    {msg.sender === 'user' ? 'YOU' : 'AI'}
                  </div>
                  {/* Bubble */}
                  <div className={`max-w-[80%] flex flex-col gap-1 ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
                    <div className={`px-3 py-2.5 border-2 ${
                      msg.sender === 'user'
                        ? 'bg-[#FF3300] border-[#FF3300] text-black'
                        : emergencyMode && idx === messages.length - 1
                          ? 'bg-red-50 border-red-500 text-black'
                          : 'bg-white border-gray-200 text-black'
                    }`}>
                      <pre className="font-mono text-[13px] leading-[1.6] m-0 whitespace-pre-wrap font-medium">{msg.text}</pre>
                    </div>
                    <span className="text-[10px] text-gray-400 font-mono px-1">
                      {msg.ts?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="flex gap-2">
                  <div className="w-7 h-7 flex-shrink-0 flex items-center justify-center bg-black border-2 border-black font-black text-[10px] text-[#FF3300] mt-0.5">AI</div>
                  <div className="px-4 py-3 border-2 border-gray-200 bg-white flex gap-1.5 items-center">
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.15s' }} />
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.3s' }} />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* 3 Critical chips */}
            <div className="px-4 py-2.5 bg-white border-t border-gray-200 flex gap-2 flex-shrink-0">
              {CHIPS.map(c => (
                <button
                  key={c.label}
                  onClick={() => handleSend(c.query)}
                  className="flex-1 py-1.5 border-2 border-black bg-white text-black font-mono text-[10px] font-black uppercase hover:bg-black hover:text-white transition-colors text-center leading-tight"
                >
                  {c.label}
                </button>
              ))}
            </div>

            {/* Input */}
            <form onSubmit={e => { e.preventDefault(); handleSend(inputValue) }} className="border-t-4 border-black p-3 bg-white flex gap-2 flex-shrink-0">
              <input
                type="text"
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
                placeholder="Type anything — wounds, navigation, hi..."
                className="flex-1 bg-[#F7F7F5] border-2 border-gray-300 px-3 py-2 font-mono text-[13px] focus:outline-none focus:border-black text-black placeholder:text-gray-400 placeholder:normal-case"
              />
              <button
                type="submit"
                disabled={!inputValue.trim()}
                className="px-4 py-2 bg-black text-white font-mono text-xs font-black uppercase hover:bg-[#FF3300] hover:text-black transition-colors disabled:opacity-40 border-2 border-black"
              >
                Send
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

