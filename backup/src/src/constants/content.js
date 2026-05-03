// ─── All site copy lives here — single source of truth ───

export const BRAND = {
  name: 'WinCore',
  trademark: 'WinCore™',
  tagline: 'Enterprise Windows Tooling',
  copyright: '© WINCORE TECHNOLOGIES',
  year: "'26",
}

export const NAV = {
  links: [
    { label: 'Dev Docs', href: '#features' },
    { label: 'API Hub', href: '#closing' },
  ],
  infoTooltip: 'WinCore OS v2.4.1 — All systems operational',
}

export const HERO = {
  watermark: 'WINCORE',
  headline: 'Master Your Stack.',
  subHeadline: 'Enterprise-grade Windows tooling — shipped fast.',
  badge: {
    name: 'Sys.Arch',
    status: 'System online.',
    detail: '42 services healthy.',
  },
}

export const CINEMATIC = {
  headline: 'Deploy with Precision,',
  headlineLine2: 'Not Complexity.',
  sub: 'From local dev to global edge — one config file.',
  label: 'AZURE-NATIVE · EDGE-READY · ZERO-DRIFT',
}

export const FEATURES = {
  sectionLabel: 'CORE CAPABILITIES',
  cards: [
    {
      id: 'zero-bloat',
      title: 'Zero-Bloat Runtime',
      sub: 'Ship lean. Run clean.',
      description:
        'Stripped to the kernel. No redundant services, no idle processes. Every byte earns its place in production.',
      image: 'https://placehold.co/800x520/0D1626/0078D4?text=Zero+Bloat+Runtime',
      tag: 'PERFORMANCE',
    },
    {
      id: 'live-telemetry',
      title: 'Live Telemetry',
      sub: 'Observe every event.',
      description:
        'Real-time event streaming with sub-millisecond latency. Debug production issues before your users notice.',
      image: 'https://placehold.co/800x520/0D1626/0078D4?text=Live+Telemetry',
      tag: 'OBSERVABILITY',
    },
    {
      id: 'dynamic-config',
      title: 'Dynamic Config',
      sub: 'Reconfigure without redeployment.',
      description:
        'Hot-reload configuration at runtime. Feature flags, thresholds, toggles — all live, all instant.',
      image: 'https://placehold.co/800x520/0D1626/0078D4?text=Dynamic+Config',
      tag: 'CONFIGURATION',
    },
  ],
}

export const CLOSING = {
  line1: 'NATIVE-FIRST.',
  line2: 'CLOUD-READY.',
  sub: 'Built on the Windows platform. Scaled for the enterprise.',
  cta: 'Get Started →',
  secondary: 'Read the Docs',
}

export const FOOTER = {
  links: ['Privacy', 'Terms', 'Status', 'GitHub'],
  tagline: 'A WINCORE TECHNOLOGIES PRODUCT',
}
