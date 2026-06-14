// Flat vector furniture illustrations for the dark cozy-night room.
// Each component accepts an optional `variant` that changes colours/style.

// ── Bulletin Board ────────────────────────────────────────────────────────────

export function BulletinBoard({ variant = 'cork' }: { variant?: string }) {
  const isChalk = variant === 'chalkboard'
  const frame = isChalk ? '#1a2820' : '#1e1520'
  const surface = isChalk ? '#1c3028' : '#3d2e1a'
  const noteA = isChalk ? 'rgba(255,255,255,0.15)' : '#e8c56a'
  const noteB = isChalk ? 'rgba(255,255,255,0.1)' : '#a8d4f0'
  const noteC = isChalk ? 'rgba(255,255,255,0.12)' : '#f0a8c8'
  const pinA = isChalk ? '#fff' : '#f05050'
  const pinB = isChalk ? '#aaf' : '#50a0f0'

  return (
    <svg width="82" height="72" viewBox="0 0 82 72" fill="none">
      <rect width="82" height="72" rx="3" fill={frame}/>
      <rect x="5" y="5" width="72" height="62" rx="2" fill={surface}/>
      {isChalk ? (
        // chalk lines
        <>
          <line x1="11" y1="20" x2="45" y2="20" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" strokeLinecap="round"/>
          <line x1="11" y1="28" x2="38" y2="28" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" strokeLinecap="round"/>
          <line x1="11" y1="36" x2="42" y2="36" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" strokeLinecap="round"/>
          <line x1="48" y1="18" x2="73" y2="18" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" strokeLinecap="round"/>
          <line x1="48" y1="26" x2="68" y2="26" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" strokeLinecap="round"/>
          {/* chalk heart */}
          <path d="M28 50 C28 46 22 44 22 48 C22 52 28 56 28 56 C28 56 34 52 34 48 C34 44 28 46 28 50Z" stroke="rgba(255,255,255,0.6)" strokeWidth="1.5" fill="none"/>
        </>
      ) : (
        // sticky notes
        <>
          <rect x="9" y="9" width="29" height="24" rx="1" fill={noteA} transform="rotate(-3 23 21)"/>
          <rect x="46" y="8" width="27" height="22" rx="1" fill={noteC} transform="rotate(2 59 19)"/>
          <rect x="10" y="40" width="26" height="21" rx="1" fill={noteB} transform="rotate(-2 23 50)"/>
          <rect x="46" y="38" width="28" height="22" rx="1" fill={noteA} transform="rotate(3 60 49)"/>
          {/* note lines */}
          <line x1="13" y1="16" x2="32" y2="15" stroke="rgba(0,0,0,0.15)" strokeWidth="1"/>
          <line x1="13" y1="20" x2="32" y2="19" stroke="rgba(0,0,0,0.15)" strokeWidth="1"/>
          <line x1="50" y1="14" x2="68" y2="13" stroke="rgba(0,0,0,0.15)" strokeWidth="1"/>
        </>
      )}
      {/* pins */}
      <circle cx="23" cy="9" r="3.5" fill={pinA}/>
      <circle cx="23" cy="9" r="1.5" fill="rgba(0,0,0,0.3)"/>
      <circle cx="59" cy="8" r="3.5" fill={pinB}/>
      <circle cx="59" cy="8" r="1.5" fill="rgba(0,0,0,0.3)"/>
      <circle cx="23" cy="40" r="3.5" fill="#a0e080"/>
      <circle cx="23" cy="40" r="1.5" fill="rgba(0,0,0,0.3)"/>
      <circle cx="60" cy="38" r="3.5" fill="#f0c040"/>
      <circle cx="60" cy="38" r="1.5" fill="rgba(0,0,0,0.3)"/>
    </svg>
  )
}

// ── Photo Frame ───────────────────────────────────────────────────────────────

export function PhotoFrame({ variant = 'wood' }: { variant?: string }) {
  const frameColor = variant === 'gold' ? '#b8902a' : '#2a1f14'
  const innerFrame = variant === 'gold' ? '#d4a832' : '#3a2c1c'

  return (
    <svg width="78" height="86" viewBox="0 0 78 86" fill="none">
      {/* wire */}
      <path d="M18 5 Q39 0 60 5" stroke="#5a5580" strokeWidth="1.5" fill="none"/>
      <line x1="39" y1="1" x2="39" y2="9" stroke="#5a5580" strokeWidth="1.5"/>
      {/* shadow */}
      <rect x="10" y="13" width="62" height="72" rx="4" fill="rgba(0,0,0,0.3)" transform="translate(2,2)"/>
      {/* outer frame */}
      <rect x="8" y="10" width="62" height="72" rx="4" fill={frameColor}/>
      <rect x="13" y="15" width="52" height="62" rx="3" fill={innerFrame}/>
      {/* photo area */}
      <rect x="17" y="19" width="44" height="54" rx="1" fill="#1a2035"/>
      {/* night sky photo */}
      <rect x="17" y="19" width="44" height="28" fill="#0d1a2e"/>
      {/* stars in photo */}
      <circle cx="24" cy="26" r="1" fill="#fff" opacity="0.8"/>
      <circle cx="34" cy="23" r="1.5" fill="#fff" opacity="0.7"/>
      <circle cx="44" cy="27" r="1" fill="#fff" opacity="0.9"/>
      <circle cx="54" cy="22" r="1" fill="#fff" opacity="0.6"/>
      <circle cx="50" cy="31" r="1" fill="#fff" opacity="0.8"/>
      {/* moon in photo */}
      <circle cx="53" cy="25" r="5" fill="#f9e68a" opacity="0.9"/>
      <circle cx="55" cy="23" r="4" fill="#0d1a2e"/>
      {/* silhouette hills */}
      <ellipse cx="30" cy="48" rx="20" ry="10" fill="#1a2840"/>
      <ellipse cx="50" cy="50" rx="18" ry="9" fill="#152235"/>
      {/* figures silhouette */}
      <ellipse cx="32" cy="44" rx="3" ry="4" fill="#0d1828"/>
      <ellipse cx="39" cy="45" rx="2.5" ry="3.5" fill="#0d1828"/>
      {/* ground */}
      <rect x="17" y="54" width="44" height="19" fill="#111e30"/>
    </svg>
  )
}

// ── Bookshelf ─────────────────────────────────────────────────────────────────

export function Bookshelf({ variant = 'oak' }: { variant?: string }) {
  const wood = variant === 'walnut' ? '#1a1215' : '#1e1520'
  const shelf = variant === 'walnut' ? '#2a1c22' : '#241a14'

  return (
    <svg width="72" height="112" viewBox="0 0 72 112" fill="none">
      {/* shadow */}
      <rect x="2" y="4" width="70" height="108" rx="2" fill="rgba(0,0,0,0.4)"/>
      {/* back panel */}
      <rect width="70" height="108" rx="2" fill={wood}/>
      {/* sides */}
      <rect x="0" y="0" width="8" height="108" fill={shelf}/>
      <rect x="62" y="0" width="8" height="108" fill={shelf}/>
      {/* shelves */}
      <rect x="0" y="0" width="70" height="7" fill={shelf}/>
      <rect x="0" y="32" width="70" height="6" fill={shelf}/>
      <rect x="0" y="67" width="70" height="6" fill={shelf}/>
      <rect x="0" y="102" width="70" height="6" fill={shelf}/>

      {/* top shelf — plant */}
      <rect x="12" y="8" width="46" height="24" rx="1" fill={wood}/>
      <ellipse cx="36" cy="20" rx="14" ry="12" fill="#1e3a22"/>
      <ellipse cx="28" cy="16" rx="7" ry="7" fill="#234d28"/>
      <ellipse cx="40" cy="14" rx="7" ry="7" fill="#2a5c30"/>
      <ellipse cx="36" cy="11" rx="5" ry="5" fill="#317538"/>
      <rect x="30" y="23" width="12" height="10" rx="2" fill="#5c3d28"/>
      <ellipse cx="36" cy="23" rx="6" ry="3" fill="#4a3020"/>

      {/* mid shelf — books */}
      <rect x="10" y="39" width="10" height="28" rx="1" fill="#c0392b"/>
      <rect x="21" y="36" width="8" height="31" rx="1" fill="#a78bfa"/>
      <rect x="30" y="40" width="9" height="27" rx="1" fill="#f39c12"/>
      <rect x="40" y="37" width="7" height="30" rx="1" fill="#27ae60"/>
      <rect x="48" y="39" width="10" height="28" rx="1" fill="#3498db"/>
      {/* spine highlights */}
      <rect x="11" y="39" width="2" height="28" fill="rgba(255,255,255,0.12)"/>
      <rect x="31" y="40" width="2" height="27" fill="rgba(255,255,255,0.12)"/>

      {/* bottom shelf — books + trophy */}
      <rect x="10" y="74" width="8" height="28" rx="1" fill="#e74c3c"/>
      <rect x="19" y="76" width="9" height="26" rx="1" fill="#8e44ad"/>
      {/* trophy */}
      <rect x="31" y="84" width="14" height="18" rx="1" fill="#1a1520"/>
      <rect x="34" y="75" width="8" height="12" rx="2" fill="#d4a83a"/>
      <ellipse cx="38" cy="75" rx="7" ry="4" fill="#c49a2a"/>
      <rect x="36" y="85" width="4" height="8" fill="#b8901e"/>
      <rect x="31" y="91" width="14" height="3" rx="1" fill="#c49a2a"/>
      {/* small book */}
      <rect x="50" y="77" width="9" height="25" rx="1" fill="#2980b9"/>
    </svg>
  )
}

// ── Coffee Table ──────────────────────────────────────────────────────────────

export function CoffeeTable({ variant = 'round' }: { variant?: string }) {
  const isRound = variant !== 'rectangle'
  const wood = '#1e1828'
  const surface = '#261e34'

  return (
    <svg width="108" height="62" viewBox="0 0 108 62" fill="none">
      {/* floor shadow */}
      <ellipse cx="54" cy="59" rx="46" ry="3" fill="rgba(0,0,0,0.35)"/>
      {/* legs */}
      <rect x="16" y="32" width="6" height="26" rx="3" fill="#1a1425"/>
      <rect x="86" y="32" width="6" height="26" rx="3" fill="#1a1425"/>
      <rect x="22" y="40" width="6" height="18" rx="3" fill="#221a30"/>
      <rect x="80" y="40" width="6" height="18" rx="3" fill="#221a30"/>
      {/* stretcher */}
      <rect x="28" y="50" width="52" height="4" rx="2" fill="#1a1425"/>
      {/* tabletop shadow */}
      <rect x="5" y="28" width="98" height="14" rx={isRound ? 7 : 3} fill="rgba(0,0,0,0.3)"/>
      {/* tabletop */}
      <rect x="4" y="20" width="100" height="14" rx={isRound ? 7 : 3} fill={wood}/>
      <rect x="6" y="21" width="96" height="11" rx={isRound ? 6 : 2} fill={surface}/>

      {/* open book */}
      <g transform="translate(20, 8)">
        <rect x="0" y="0" width="16" height="14" rx="1" fill="#e8e0d0"/>
        <rect x="16" y="0" width="16" height="14" rx="1" fill="#f0e8d8"/>
        <rect x="15" y="0" width="2" height="14" fill="#c0b8a0"/>
        <line x1="3" y1="4" x2="13" y2="4" stroke="#a09880" strokeWidth="0.8"/>
        <line x1="3" y1="7" x2="13" y2="7" stroke="#a09880" strokeWidth="0.8"/>
        <line x1="3" y1="10" x2="11" y2="10" stroke="#a09880" strokeWidth="0.8"/>
        <line x1="19" y1="4" x2="29" y2="4" stroke="#a09880" strokeWidth="0.8"/>
        <line x1="19" y1="7" x2="29" y2="7" stroke="#a09880" strokeWidth="0.8"/>
        <line x1="19" y1="10" x2="27" y2="10" stroke="#a09880" strokeWidth="0.8"/>
      </g>

      {/* envelope */}
      <g transform="translate(66, 9)">
        <rect x="0" y="0" width="22" height="16" rx="2" fill="#d4b8e0"/>
        <path d="M0 0 L11 9 L22 0" stroke="#b898c8" strokeWidth="1" fill="none"/>
        <rect x="8" y="4" width="6" height="4" rx="1" fill="#c090d0" opacity="0.6"/>
      </g>
    </svg>
  )
}

// ── Letter Box (suggestion / drop box) ───────────────────────────────────────
// Looks like a ballot box or store feedback box — small chest with a slot on top.

export function Letterbox({ variant = 'classic' }: { variant?: string }) {
  const isModern = variant === 'modern'
  const body  = isModern ? '#2a2060' : '#2c1a10'
  const lid   = isModern ? '#3a3070' : '#3a2418'
  const trim  = isModern ? '#a78bfa' : '#c49a50'
  const heart = isModern ? '#c084fc' : '#e07050'

  return (
    <svg width="72" height="82" viewBox="0 0 72 82" fill="none">
      {/* drop shadow */}
      <ellipse cx="36" cy="80" rx="28" ry="3" fill="rgba(0,0,0,0.35)"/>

      {/* box feet */}
      <rect x="12" y="70" width="8" height="8" rx="2" fill={isModern ? '#22183a' : '#1e1008'}/>
      <rect x="52" y="70" width="8" height="8" rx="2" fill={isModern ? '#22183a' : '#1e1008'}/>

      {/* main body */}
      <rect x="8" y="30" width="56" height="42" rx="5" fill={body}/>
      {/* body front panel inset */}
      <rect x="13" y="35" width="46" height="32" rx="3" fill="rgba(255,255,255,0.04)"/>

      {/* decorative trim lines */}
      <line x1="8" y1="50" x2="64" y2="50" stroke={trim} strokeWidth="1" opacity="0.4"/>

      {/* heart / icon on front */}
      <path
        d="M36 60 C36 56 30 53 30 57 C30 61 36 65 36 65 C36 65 42 61 42 57 C42 53 36 56 36 60Z"
        fill={heart} opacity="0.85"
      />

      {/* small keyhole */}
      <circle cx="36" cy="47" r="3" fill={isModern ? '#22183a' : '#1e1008'}/>
      <rect x="34.5" y="47" width="3" height="4" rx="1" fill={isModern ? '#22183a' : '#1e1008'}/>
      <circle cx="36" cy="46" r="1.5" fill={trim} opacity="0.7"/>

      {/* lid / top - slightly wider than body */}
      <rect x="5" y="20" width="62" height="14" rx="5" fill={lid}/>
      {/* lid bevel */}
      <rect x="7" y="21" width="58" height="10" rx="4" fill="rgba(255,255,255,0.07)"/>
      {/* lid trim edge */}
      <rect x="5" y="30" width="62" height="3" fill={body}/>

      {/* mail slot at top of lid */}
      <rect x="18" y="22" width="36" height="6" rx="3" fill="rgba(0,0,0,0.5)"/>
      <rect x="20" y="24" width="32" height="2" rx="1" fill="rgba(0,0,0,0.6)"/>

      {/* envelopes sticking out of slot */}
      <rect x="22" y="15" width="14" height="11" rx="1" fill="#f0e8d0" opacity="0.9"/>
      <path d="M22 15 L29 20 L36 15" stroke="#d0c8a8" strokeWidth="0.8" fill="none"/>
      <rect x="36" y="17" width="10" height="9" rx="1" fill="#d4b8e0" opacity="0.8"/>
      <path d="M36 17 L41 21 L46 17" stroke="#b898c8" strokeWidth="0.8" fill="none"/>

      {/* lid trim stripe */}
      <rect x="5" y="20" width="62" height="2" rx="1" fill={trim} opacity="0.5"/>
      <rect x="5" y="31" width="62" height="2" rx="1" fill={trim} opacity="0.3"/>
    </svg>
  )
}

// ── Registry ──────────────────────────────────────────────────────────────────

export const furnitureIllustrations: Record<string, React.ComponentType<{ variant?: string }>> = {
  bulletin_board: BulletinBoard,
  bookshelf: Bookshelf,
  coffee_table: CoffeeTable,
  letterbox: Letterbox,
  photo_frame: PhotoFrame,
}
