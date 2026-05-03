import {
  AbsoluteFill,
  Sequence,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
  spring,
  Easing,
} from 'remotion';

/* ═══════════════════════════════════════════════════════
   WinCore SaaS Promotional Video — 15s @ 30fps = 450 frames
   
   Scene breakdown:
   0-90:    Opening — dark void → logo materializes
   90-180:  Tagline — brutalist typography slides in
   180-270: Feature showcase — 3 feature cards stagger in
   270-360: Wormhole effect — rings fly at camera
   360-450: CTA — final call to action with glow
   ═══════════════════════════════════════════════════════ */

const COLORS = {
  bg: '#0A0A0A',
  white: '#F5F5F5',
  red: '#FF3300',
  grey: '#888888',
};

const FONT = {
  heading: 'system-ui, -apple-system, sans-serif',
  mono: 'Consolas, "Courier New", monospace',
};

/* ─── Scene 1: Logo Reveal ─── */
function LogoReveal() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const scaleSpring = spring({ frame, fps, from: 3, to: 1, config: { damping: 12, stiffness: 80 } });
  const opacity = interpolate(frame, [0, 25], [0, 1], { extrapolateRight: 'clamp' });
  const glowRadius = interpolate(frame, [20, 60, 85], [0, 40, 15], { extrapolateRight: 'clamp' });
  const lineWidth = interpolate(frame, [40, 75], [0, 400], { extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, justifyContent: 'center', alignItems: 'center' }}>
      {/* Radial glow */}
      <div style={{
        position: 'absolute', width: 500, height: 500, borderRadius: '50%',
        background: `radial-gradient(circle, rgba(255,51,0,${opacity * 0.15}) 0%, transparent 70%)`,
        transform: `scale(${scaleSpring * 1.5})`,
      }} />

      {/* Logo */}
      <div style={{
        opacity,
        transform: `scale(${scaleSpring})`,
        display: 'flex', alignItems: 'center', gap: 24,
        filter: `drop-shadow(0 0 ${glowRadius}px rgba(255,51,0,0.5))`,
      }}>
        {/* Windows grid icon */}
        <svg width="80" height="80" viewBox="0 0 28 28" fill="none">
          <rect width="28" height="28" fill={COLORS.red} />
          <rect x="4" y="4" width="8.5" height="8.5" fill="black" />
          <rect x="15.5" y="4" width="8.5" height="8.5" fill="black" />
          <rect x="4" y="15.5" width="8.5" height="8.5" fill="black" />
          <rect x="15.5" y="15.5" width="8.5" height="8.5" fill="black" />
        </svg>
        <span style={{
          fontFamily: FONT.heading, fontWeight: 900, fontSize: 72,
          color: COLORS.white, letterSpacing: -3, textTransform: 'uppercase',
        }}>
          WinCore
        </span>
      </div>

      {/* Horizontal accent line */}
      <div style={{
        position: 'absolute', bottom: '38%', height: 3, backgroundColor: COLORS.red,
        width: lineWidth, opacity: opacity * 0.8,
      }} />

      {/* Trademark */}
      <div style={{
        position: 'absolute', bottom: '32%',
        opacity: interpolate(frame, [50, 70], [0, 1], { extrapolateRight: 'clamp' }),
        fontFamily: FONT.mono, fontSize: 16, color: COLORS.grey,
        letterSpacing: 6, textTransform: 'uppercase',
      }}>
        Enterprise Windows Tooling
      </div>
    </AbsoluteFill>
  );
}

/* ─── Scene 2: Tagline ─── */
function Tagline() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const words = ['CONTROL.', 'DEPLOY.', 'DOMINATE.'];

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, justifyContent: 'center', alignItems: 'center' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
        {words.map((word, i) => {
          const delay = i * 18;
          const slideX = interpolate(frame, [delay, delay + 20], [120, 0], { extrapolateRight: 'clamp', extrapolateLeft: 'clamp' });
          const opacity = interpolate(frame, [delay, delay + 15], [0, 1], { extrapolateRight: 'clamp', extrapolateLeft: 'clamp' });
          const isHighlight = i === 2;

          return (
            <div key={word} style={{
              fontFamily: FONT.heading, fontWeight: 900,
              fontSize: isHighlight ? 110 : 90,
              color: isHighlight ? COLORS.red : COLORS.white,
              letterSpacing: isHighlight ? 8 : 4,
              transform: `translateX(${slideX}px)`,
              opacity,
              textShadow: isHighlight ? '0 0 40px rgba(255,51,0,0.4)' : 'none',
            }}>
              {word}
            </div>
          );
        })}
      </div>

      {/* Brutalist corner marks */}
      {[[0, 0], [1, 0], [0, 1], [1, 1]].map(([cx, cy], i) => {
        const markOpacity = interpolate(frame, [50 + i * 5, 60 + i * 5], [0, 0.4], { extrapolateRight: 'clamp' });
        return (
          <div key={i} style={{
            position: 'absolute',
            [cy === 0 ? 'top' : 'bottom']: 60,
            [cx === 0 ? 'left' : 'right']: 80,
            width: 30, height: 30,
            borderTop: cy === 0 ? `3px solid ${COLORS.white}` : 'none',
            borderBottom: cy === 1 ? `3px solid ${COLORS.white}` : 'none',
            borderLeft: cx === 0 ? `3px solid ${COLORS.white}` : 'none',
            borderRight: cx === 1 ? `3px solid ${COLORS.white}` : 'none',
            opacity: markOpacity,
          }} />
        );
      })}
    </AbsoluteFill>
  );
}

/* ─── Scene 3: Feature Cards ─── */
function FeatureShowcase() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const features = [
    { icon: '⚡', title: 'INSTANT DEPLOY', desc: 'Push to 10,000 endpoints in seconds' },
    { icon: '🛡️', title: 'ZERO TRUST', desc: 'Hardware-level security enforcement' },
    { icon: '📊', title: 'REAL-TIME INTEL', desc: 'Live telemetry across your fleet' },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, justifyContent: 'center', alignItems: 'center' }}>
      <div style={{ display: 'flex', gap: 40 }}>
        {features.map((f, i) => {
          const delay = i * 15;
          const y = interpolate(frame, [delay, delay + 20], [80, 0], { extrapolateRight: 'clamp', extrapolateLeft: 'clamp' });
          const opacity = interpolate(frame, [delay, delay + 15], [0, 1], { extrapolateRight: 'clamp', extrapolateLeft: 'clamp' });
          const borderGlow = interpolate(frame, [delay + 20, delay + 40, 80], [0, 1, 0.6], { extrapolateRight: 'clamp', extrapolateLeft: 'clamp' });

          return (
            <div key={f.title} style={{
              width: 360, padding: '50px 36px',
              backgroundColor: '#111111',
              border: `3px solid rgba(255,51,0,${borderGlow * 0.5})`,
              transform: `translateY(${y}px)`,
              opacity,
              boxShadow: `0 0 ${borderGlow * 20}px rgba(255,51,0,${borderGlow * 0.15})`,
            }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>{f.icon}</div>
              <div style={{
                fontFamily: FONT.heading, fontWeight: 900, fontSize: 24,
                color: COLORS.white, letterSpacing: 2, marginBottom: 12,
              }}>
                {f.title}
              </div>
              <div style={{
                fontFamily: FONT.mono, fontSize: 15, color: COLORS.grey, lineHeight: 1.5,
              }}>
                {f.desc}
              </div>
            </div>
          );
        })}
      </div>

      {/* Section label */}
      <div style={{
        position: 'absolute', top: 80,
        fontFamily: FONT.mono, fontSize: 13, color: COLORS.grey,
        letterSpacing: 8, textTransform: 'uppercase',
        opacity: interpolate(frame, [5, 20], [0, 0.5], { extrapolateRight: 'clamp' }),
      }}>
        Core Capabilities
      </div>
    </AbsoluteFill>
  );
}

/* ─── Scene 4: Wormhole ─── */
function WormholeScene() {
  const frame = useCurrentFrame();
  const rings = 18;

  return (
    <AbsoluteFill style={{
      backgroundColor: COLORS.bg, justifyContent: 'center', alignItems: 'center',
      perspective: 800,
    }}>
      {Array.from({ length: rings }).map((_, i) => {
        const baseZ = -200 - i * 140;
        const z = baseZ + frame * 28;
        const scale = Math.max(0.01, 1 + z / 500);
        const opacity = z < -1200 ? 0 : z < -500 ? (z + 1200) / 700 : z > 500 ? Math.max(0, 1 - (z - 500) / 300) : 1;
        const isAccent = i % 4 === 0;
        const rotation = frame * (i % 2 === 0 ? 1.5 : -1.5);

        return (
          <div key={i} style={{
            position: 'absolute',
            width: 320 + (i % 3) * 30,
            height: 320 + (i % 3) * 30,
            borderRadius: '50%',
            border: `${isAccent ? 3 : 1.5}px solid ${isAccent ? COLORS.red : 'rgba(255,255,255,0.15)'}`,
            transform: `translateZ(${z}px) scale(${scale}) rotate(${rotation}deg)`,
            opacity: Math.max(0, Math.min(1, opacity)),
            boxShadow: isAccent ? `0 0 20px rgba(255,51,0,0.3), inset 0 0 10px rgba(255,51,0,0.05)` : 'none',
          }} />
        );
      })}

      {/* Center glow */}
      <div style={{
        position: 'absolute', width: 8, height: 8, borderRadius: '50%',
        backgroundColor: COLORS.red,
        boxShadow: '0 0 40px 20px rgba(255,51,0,0.5), 0 0 80px 40px rgba(255,51,0,0.2)',
        transform: `translateZ(-2000px) scale(${1 + Math.sin(frame * 0.1) * 0.3})`,
      }} />

      {/* Label */}
      <div style={{
        position: 'absolute',
        fontFamily: FONT.mono, fontWeight: 900, fontSize: 16,
        color: COLORS.white, letterSpacing: 12, textTransform: 'uppercase',
        opacity: interpolate(frame, [20, 35, 60, 75], [0, 0.8, 0.8, 0], { extrapolateRight: 'clamp' }),
      }}>
        ENTERING NETWORK
      </div>
    </AbsoluteFill>
  );
}

/* ─── Scene 5: CTA ─── */
function CallToAction() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const scaleSpring = spring({ frame, fps, from: 0.6, to: 1, config: { damping: 10, stiffness: 60 } });
  const opacity = interpolate(frame, [0, 20], [0, 1], { extrapolateRight: 'clamp' });
  const pulseGlow = Math.sin(frame * 0.12) * 0.3 + 0.7;
  const btnY = interpolate(frame, [25, 45], [40, 0], { extrapolateRight: 'clamp' });
  const btnOpacity = interpolate(frame, [25, 45], [0, 1], { extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, justifyContent: 'center', alignItems: 'center' }}>
      {/* Background radial pulse */}
      <div style={{
        position: 'absolute', width: 900, height: 900, borderRadius: '50%',
        background: `radial-gradient(circle, rgba(255,51,0,${pulseGlow * 0.08}) 0%, transparent 60%)`,
      }} />

      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 30,
        transform: `scale(${scaleSpring})`, opacity,
      }}>
        <div style={{
          fontFamily: FONT.heading, fontWeight: 900, fontSize: 80,
          color: COLORS.white, letterSpacing: -2, textAlign: 'center',
          lineHeight: 1.1,
        }}>
          Own Your
          <br />
          <span style={{
            color: COLORS.red,
            textShadow: `0 0 ${pulseGlow * 30}px rgba(255,51,0,0.4)`,
          }}>
            Infrastructure
          </span>
        </div>

        {/* CTA Button */}
        <div style={{
          transform: `translateY(${btnY}px)`,
          opacity: btnOpacity,
          padding: '20px 60px',
          backgroundColor: COLORS.red,
          border: '4px solid black',
          fontFamily: FONT.heading, fontWeight: 900, fontSize: 22,
          color: 'black', letterSpacing: 3, textTransform: 'uppercase',
          boxShadow: `8px 8px 0px 0px black, 0 0 ${pulseGlow * 20}px rgba(255,51,0,0.3)`,
        }}>
          START FREE TRIAL →
        </div>

        <div style={{
          fontFamily: FONT.mono, fontSize: 13, color: COLORS.grey,
          letterSpacing: 4,
          opacity: interpolate(frame, [50, 65], [0, 0.6], { extrapolateRight: 'clamp' }),
        }}>
          wincore.dev
        </div>
      </div>
    </AbsoluteFill>
  );
}

/* ═══════════════════════════════════════════════════════
   MAIN COMPOSITION — sequences all scenes
   ═══════════════════════════════════════════════════════ */

export const WinCoreSaas = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
      <Sequence from={0} durationInFrames={90}>
        <LogoReveal />
      </Sequence>

      <Sequence from={90} durationInFrames={90}>
        <Tagline />
      </Sequence>

      <Sequence from={180} durationInFrames={90}>
        <FeatureShowcase />
      </Sequence>

      <Sequence from={270} durationInFrames={90}>
        <WormholeScene />
      </Sequence>

      <Sequence from={360} durationInFrames={90}>
        <CallToAction />
      </Sequence>
    </AbsoluteFill>
  );
};
