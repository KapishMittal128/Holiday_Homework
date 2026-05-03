// ─── All site copy lives here — single source of truth ───

export const BRAND = {
  name: 'SentinelAI',
  trademark: 'SentinelAI™',
  tagline: 'Autonomous Battlefield Assistance System',
  copyright: '© SENTINEL DEFENSE SYSTEMS',
  year: "'26",
}

export const NAV = {
  links: [
    { label: 'Chatbot', href: '#chatbot' },
    { label: 'Capabilities', href: '#features' },
    { label: 'Architecture', href: '#architecture' },
    { label: 'Deploy', href: '#closing' },
  ],
  infoTooltip: 'Sentinel OS v4.0 — All systems operational. Offline mode active.',
}

export const HERO = {
  watermark: 'SENTINEL',
  headline: 'Decide With Precision.',
  subHeadline: 'Offline-capable AI assistant built for hostile, remote, no-network environments.',
  badge: {
    name: 'Field.Ops',
    status: 'System online.',
    detail: 'Edge AI active.',
  },
}

export const CINEMATIC = {
  headline: 'Tactical Edge AI,',
  headlineLine2: 'Zero Latency.',
  sub: 'Runs entirely on local hardware. No internet required. Full situational awareness.',
  label: 'OFFLINE-FIRST · FIELD-DEPLOYED · MISSION-CRITICAL',
}

export const FEATURES = {
  sectionLabel: 'USE CASE SCENARIOS',
  cards: [
    {
      id: 'medical-assist',
      title: 'Medical Assistance AI',
      sub: 'Treat trauma instantly.',
      description:
        'Injured soldier scenario: Step-by-step instructions for gunshot wounds, tourniquet application, and field stabilization under pressure.',
      image: 'https://images.unsplash.com/photo-1584432810601-6c7f27d2362b?q=80&w=800&auto=format&fit=crop',
      tag: 'EMERGENCY',
    },
    {
      id: 'terrain-nav',
      title: 'Navigation & Survival',
      sub: 'Never get lost.',
      description:
        'Lost in remote terrain: AI calculates extraction protocols, identifies landmarks without GPS, and optimizes resource rationing.',
      image: 'https://images.unsplash.com/photo-1505533321630-975218a5f66f?q=80&w=800&auto=format&fit=crop',
      tag: 'TERRAIN',
    },
    {
      id: 'comm-blackout',
      title: 'Blackout Operations',
      sub: 'Maintain command.',
      description:
        'Communication blackout: The decision engine evaluates enemy avoidance basics and tactical responses entirely on-device.',
      image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=800&auto=format&fit=crop',
      tag: 'STEALTH',
    },
  ],
}

export const CLOSING = {
  line1: 'FIELD-READY.',
  line2: 'DEFENSE-INTEGRATED.',
  sub: 'Designed for soldiers, field operatives, and emergency response.',
  cta: 'Request Access →',
  secondary: 'View Tech Specs',
}

export const FOOTER = {
  links: ['Clearance', 'Protocols', 'Status', 'Secure Comms'],
  tagline: 'A SENTINEL DEFENSE PRODUCT',
}
