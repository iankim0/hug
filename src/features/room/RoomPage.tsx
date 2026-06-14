import { useState, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useUIStore } from '../../store/ui'
import { useAuth } from '../../lib/auth'
import { useMyMembership } from '../../lib/useMyMembership'
import { supabase } from '../../lib/supabase'
import { defaultPreset } from '../../room/presets/default'
import { furnitureCatalog, catalogByKey } from '../../room/catalog'
import type { FeatureKey, FurnitureCategory } from '../../room/catalog'
import { useFurniture } from './useFurniture'
import { furnitureIllustrations } from '../../room/FurnitureIllustrations'
import ChecklistPanel from '../checklist/ChecklistPanel'
import LetterboxPanel from '../letterbox/LetterboxPanel'
import ScoreboardsPanel from '../scoreboards/ScoreboardsPanel'
import BooksPanel from '../books/BooksPanel'
import PhotosPanel from '../photos/PhotosPanel'

const panels: Record<FeatureKey, React.ComponentType<{ onClose: () => void }>> = {
  checklist: ChecklistPanel,
  letterbox: LetterboxPanel,
  scoreboards: ScoreboardsPanel,
  books: BooksPanel,
  photos: PhotosPanel,
}

// ── Time-based room theme ─────────────────────────────────────────────────────

type RoomTheme = {
  sky: string
  ceilTri: string
  wall: string
  baseboard: string
  floor: string
  floorTint: string
  hasStars: boolean
  hasMoon: boolean
  hasSun: boolean
  lampsOn: boolean
  lampWarm: string
  lampCool: string
  ambientOverlay?: string
}

function getRoomTheme(): RoomTheme {
  const h = new Date().getHours()

  if (h >= 6 && h < 12) return {
    sky: 'linear-gradient(180deg, #4fa8d8 0%, #80c4e4 55%, #bce0f2 100%)',
    ceilTri: '#3a88b8',
    wall: 'linear-gradient(180deg, #c0a870 0%, #b49860 100%)',
    baseboard: '#c8b070',
    floor: '#7a5020',
    floorTint: 'rgba(0,0,0,0.04)',
    hasStars: false, hasMoon: false, hasSun: true, lampsOn: false,
    lampWarm: '#ffe47a', lampCool: '#d4b8ff',
    ambientOverlay: 'rgba(255,220,140,0.05)',
  }
  if (h >= 12 && h < 18) return {
    sky: 'linear-gradient(180deg, #1070c0 0%, #48a0d8 50%, #98cce8 100%)',
    ceilTri: '#0e60b0',
    wall: 'linear-gradient(180deg, #b89860 0%, #a88850 100%)',
    baseboard: '#c0a860',
    floor: '#6a4018',
    floorTint: 'rgba(0,0,0,0.05)',
    hasStars: false, hasMoon: false, hasSun: true, lampsOn: false,
    lampWarm: '#ffe47a', lampCool: '#d4b8ff',
  }
  if (h >= 18 && h < 22) return {
    sky: 'linear-gradient(180deg, #14062a 0%, #38102e 30%, #902818 65%, #c85020 100%)',
    ceilTri: '#180830',
    wall: 'linear-gradient(180deg, #241018 0%, #1a0c14 100%)',
    baseboard: '#342030',
    floor: '#120c10',
    floorTint: 'rgba(200,80,20,0.04)',
    hasStars: false, hasMoon: false, hasSun: false, lampsOn: true,
    lampWarm: '#ffb030', lampCool: '#b870ff',
    ambientOverlay: 'rgba(180,60,10,0.06)',
  }
  return {
    sky: '#080618',
    ceilTri: '#0c0a22',
    wall: 'linear-gradient(180deg, #1a1836 0%, #141230 100%)',
    baseboard: '#221e44',
    floor: '#0e0c20',
    floorTint: 'rgba(255,255,255,0.015)',
    hasStars: true, hasMoon: true, hasSun: false, lampsOn: true,
    lampWarm: '#ffe47a', lampCool: '#c8a0ff',
  }
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function RoomPage() {
  const { user } = useAuth()
  const { openPanel, openFeaturePanel, closePanel } = useUIStore()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [copied, setCopied] = useState(false)
  const [decorating, setDecorating] = useState(false)
  const [activeSlot, setActiveSlot] = useState<string | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)

  // Guard: if user is authenticated but has no space, send them to onboarding
  const { data: membership, isLoading: membershipLoading } = useMyMembership()
  useEffect(() => {
    if (!membershipLoading && membership === null) {
      navigate('/onboarding', { replace: true })
    }
  }, [membership, membershipLoading, navigate])

  // Computed once per mount — theme changes only if user re-opens the page
  const theme = useMemo(() => getRoomTheme(), [])

  const { placedBySlot, upsertSlot, isReady } = useFurniture()

  const { data: spaceInfo } = useQuery({
    queryKey: ['mySpace', user?.id],
    queryFn: async () => {
      if (!user) return null
      const { data: member } = await supabase
        .from('members').select('space_id, name').eq('auth_user_id', user.id).maybeSingle()
      if (!member) return null
      const { data: space } = await supabase
        .from('spaces').select('id, name, invite_code, created_by').eq('id', member.space_id).single()
      if (!space) return null
      return { ...space, memberName: member.name, isCreator: space.created_by === user.id }
    },
    enabled: !!user,
  })

  // Persist space info so OnboardingPage can offer a one-click rejoin after Leave
  useEffect(() => {
    if (spaceInfo?.invite_code) {
      localStorage.setItem('hug_space', JSON.stringify({
        spaceName:  spaceInfo.name,
        inviteCode: spaceInfo.invite_code,
        memberName: spaceInfo.memberName,
      }))
    }
  }, [spaceInfo])

  function handleSignOut() { supabase.auth.signOut() }

  async function handleLeaveSpace() {
    if (!window.confirm('Leave this space? You can rejoin with the invite code.')) return
    await supabase.rpc('leave_my_space', {})
    qc.clear()
    navigate('/onboarding', { replace: true })
  }

  async function handleDeleteSpace() {
    if (!window.confirm('Delete this space permanently? All data — checklist, letters, scoreboards — will be lost. This cannot be undone.')) return
    const { data } = await supabase.rpc('delete_my_space', {})
    const result = data as { error?: string; ok?: boolean } | null
    if (result?.error) { alert('Could not delete space: ' + result.error); return }
    localStorage.removeItem('hug_space')
    qc.clear()
    navigate('/onboarding', { replace: true })
  }

  function handleCopyCode() {
    if (!spaceInfo?.invite_code) return
    navigator.clipboard.writeText(spaceInfo.invite_code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function exitDecorate() { setDecorating(false); setActiveSlot(null) }

  const ActivePanel = openPanel ? panels[openPanel] : null
  const activeSlotDef = activeSlot ? defaultPreset.slots.find(s => s.slotKey === activeSlot) : null

  return (
    <div className="min-h-dvh flex flex-col" style={{ background: 'var(--bg)' }}>
      {/* Header */}
      <header
        className="flex items-center justify-between px-4 py-3 flex-shrink-0"
        style={{
          background: 'rgba(10,8,28,0.9)',
          backdropFilter: 'blur(8px)',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          zIndex: 10,
        }}
      >
        <span className="font-semibold text-sm" style={{ color: 'var(--ink)' }}>Hug 🤍</span>
        <div className="flex items-center gap-2">
          {decorating ? (
            <button onClick={exitDecorate} className="text-sm px-3 py-1.5 rounded-lg font-medium" style={{ background: 'var(--accent)', color: '#fff' }}>
              Done
            </button>
          ) : (
            spaceInfo?.invite_code && (
              <button
                onClick={handleCopyCode}
                className="text-xs px-2 py-1 rounded-lg flex items-center gap-1"
                style={{ background: 'rgba(255,255,255,0.06)', color: copied ? 'var(--accent)' : 'var(--ink-muted)', border: '1px solid var(--border)' }}
                title="Copy invite code"
              >
                {copied ? '✓ Copied' : <>invite: <span className="font-mono">{spaceInfo.invite_code}</span></>}
              </button>
            )
          )}

          {/* ⋮ Menu */}
          <div className="relative">
            <button
              onClick={() => setMenuOpen(v => !v)}
              aria-label="Menu"
              className="w-9 h-9 flex items-center justify-center rounded-lg text-xl font-bold leading-none"
              style={{ background: menuOpen ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.06)', color: 'var(--ink)', border: '1px solid rgba(255,255,255,0.1)' }}
            >
              ⋮
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0" style={{ zIndex: 49 }} onClick={() => setMenuOpen(false)} />
                <div
                  className="absolute right-0 top-full mt-1 rounded-xl overflow-hidden"
                  style={{ zIndex: 50, background: 'var(--surface)', border: '1px solid var(--border)', boxShadow: '0 8px 24px rgba(0,0,0,0.4)', minWidth: 160 }}
                >
                  {!decorating && (
                    <MenuAction onClick={() => { setMenuOpen(false); setDecorating(true) }}>Decorate</MenuAction>
                  )}
                  <MenuAction onClick={() => { setMenuOpen(false); handleLeaveSpace() }}>Leave space</MenuAction>
                  {spaceInfo?.isCreator && (
                    <MenuAction onClick={() => { setMenuOpen(false); handleDeleteSpace() }} danger>Delete space</MenuAction>
                  )}
                  <MenuAction onClick={() => { setMenuOpen(false); handleSignOut() }} danger>Sign out</MenuAction>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Room stage */}
      <div className="relative flex-1 overflow-hidden" style={{ minHeight: 480, maxHeight: 560 }}>
        <RoomBackdrop theme={theme} />

        {/* ── Non-interactive decorations ── */}

        {/* Window centered on back wall */}
        <div style={{ position: 'absolute', left: '48%', top: '27%', transform: 'translate(-50%,-50%)', zIndex: 8, pointerEvents: 'none' }}>
          <RoomWindow theme={theme} />
        </div>

        {/* Landscape painting — left of window */}
        <div style={{ position: 'absolute', left: '32%', top: '29%', transform: 'translate(-50%,-50%)', zIndex: 9, pointerEvents: 'none' }}>
          <WallPainting variant="landscape" />
        </div>

        {/* Clock — right of window */}
        <div style={{ position: 'absolute', left: '64%', top: '27%', transform: 'translate(-50%,-50%)', zIndex: 9, pointerEvents: 'none' }}>
          <WallClock />
        </div>

        {/* Armchair with cat */}
        <div style={{ position: 'absolute', left: '37%', top: '72%', transform: 'translate(-50%,-50%)', zIndex: 18, pointerEvents: 'none' }}>
          <Armchair theme={theme} />
        </div>

        {/* Floor lamp */}
        <div style={{ position: 'absolute', left: '26%', top: '68%', transform: 'translate(-50%,-50%)', zIndex: 17, pointerEvents: 'none' }}>
          <FloorLamp theme={theme} />
        </div>

        {/* Rug on floor */}
        <div style={{ position: 'absolute', left: '50%', top: '83%', transform: 'translate(-50%,-50%)', zIndex: 6, pointerEvents: 'none' }}>
          <Rug theme={theme} />
        </div>

        {/* Side table with mug */}
        <div style={{ position: 'absolute', left: '60%', top: '74%', transform: 'translate(-50%,-50%)', zIndex: 19, pointerEvents: 'none' }}>
          <SideTable theme={theme} />
        </div>

        {/* Decorate hint */}
        {decorating && (
          <div className="absolute inset-x-0 top-3 flex justify-center pointer-events-none" style={{ zIndex: 5 }}>
            <span className="text-xs px-3 py-1 rounded-full" style={{ background: 'rgba(0,0,0,0.6)', color: 'var(--ink-muted)', border: '1px solid var(--border)' }}>
              Tap a piece to swap it
            </span>
          </div>
        )}

        {/* ── Furniture slots — hidden until DB resolves to prevent flicker ── */}
        <div style={{ opacity: isReady ? 1 : 0, transition: 'opacity 0.2s ease' }}>
          {defaultPreset.slots.map((slot) => {
            const placed = placedBySlot[slot.slotKey]
            const catalogKey = placed?.catalog_key ?? slot.defaultCatalogKey
            const variant = placed?.variant ?? slot.defaultVariant
            const entry = catalogByKey[catalogKey]
            if (!entry) return null
            const isActive = activeSlot === slot.slotKey
            const Illustration = furnitureIllustrations[catalogKey]

            return (
              <button
                key={slot.slotKey}
                onClick={() => decorating ? setActiveSlot(slot.slotKey) : openFeaturePanel(entry.featureKey)}
                aria-label={decorating ? `Swap ${entry.label}` : `Open ${entry.label}`}
                className="absolute flex flex-col items-center focus:outline-none group"
                style={{ left: `${slot.anchor.x}%`, top: `${slot.anchor.y}%`, transform: 'translate(-50%, -50%)', zIndex: slot.zIndex }}
              >
                {decorating && (
                  <div className="absolute rounded-2xl pointer-events-none" style={{
                    inset: -10,
                    boxShadow: isActive
                      ? '0 0 0 2px var(--accent), 0 0 16px rgba(167,139,250,0.5)'
                      : '0 0 0 1px rgba(167,139,250,0.35)',
                    borderRadius: 14,
                  }} />
                )}
                <div
                  className="transition-transform group-hover:scale-105 group-focus-visible:scale-105"
                  style={{
                    filter: decorating && !isActive ? 'brightness(0.6)'
                      : decorating && isActive ? 'brightness(1.1) drop-shadow(0 0 8px rgba(167,139,250,0.5))'
                      : undefined,
                  }}
                >
                  {Illustration ? <Illustration variant={variant} /> : <span className="text-4xl">🪑</span>}
                </div>
                <span
                  className="text-xs font-medium mt-1 px-2 py-0.5 rounded-full"
                  style={{
                    background: 'rgba(0,0,0,0.6)',
                    color: 'var(--ink)',
                    opacity: decorating ? 1 : 0,
                    pointerEvents: 'none',
                    transition: 'opacity 0.15s',
                  }}
                >
                  {entry.label}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Feature panel overlay */}
      {ActivePanel && openPanel && !decorating && (
        <div
          className="fixed inset-0 flex items-center justify-center p-4"
          style={{ zIndex: 50, background: 'rgba(0,0,0,0.6)' }}
          onClick={closePanel}
        >
          <div
            className="w-full max-w-lg rounded-2xl p-6 max-h-[82dvh] overflow-y-auto"
            style={{ background: 'var(--surface)', boxShadow: 'var(--shadow-lg)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <ActivePanel onClose={closePanel} />
          </div>
        </div>
      )}

      {/* Slot picker sheet */}
      {decorating && activeSlot && activeSlotDef && (
        <div
          className="fixed inset-0 flex items-end justify-center"
          style={{ zIndex: 50, background: 'rgba(0,0,0,0.45)' }}
          onClick={() => setActiveSlot(null)}
        >
          <div
            className="w-full max-w-lg rounded-t-2xl p-5 pb-8 space-y-4"
            style={{ background: 'var(--surface)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <SlotPicker
              category={activeSlotDef.category}
              current={placedBySlot[activeSlot]}
              defaultVariant={activeSlotDef.defaultVariant}
              onPick={(ck, v) => upsertSlot.mutate({ slotKey: activeSlot, catalogKey: ck, variant: v })}
              onClose={() => setActiveSlot(null)}
            />
          </div>
        </div>
      )}
    </div>
  )
}

// ── Room backdrop ─────────────────────────────────────────────────────────────

const STARS = [
  { x: 7,  y: 2.5, r: 1,   o: 0.7 }, { x: 15, y: 6,   r: 1.5, o: 0.8 },
  { x: 25, y: 2,   r: 1,   o: 0.6 }, { x: 35, y: 7,   r: 1.5, o: 0.9 },
  { x: 44, y: 3,   r: 1,   o: 0.65 }, { x: 51, y: 8,  r: 2,   o: 0.85 },
  { x: 59, y: 2.5, r: 1,   o: 0.7 }, { x: 67, y: 6,   r: 1.5, o: 0.75 },
  { x: 77, y: 3,   r: 1,   o: 0.7 }, { x: 87, y: 7,   r: 1.5, o: 0.8 },
  { x: 11, y: 13,  r: 0.8, o: 0.5 }, { x: 73, y: 11,  r: 0.8, o: 0.55 },
  { x: 42, y: 10,  r: 1,   o: 0.6 }, { x: 93, y: 4,   r: 1,   o: 0.65 },
]

const LIGHT_COLORS = ['#ffe47a', '#ff9090', '#90d0ff', '#a0f090', '#ffb8f0']

function RoomBackdrop({ theme }: { theme: RoomTheme }) {
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: theme.sky }}>

      {/* Stars */}
      {theme.hasStars && STARS.map((s, i) => (
        <div key={i} style={{
          position: 'absolute', left: `${s.x}%`, top: `${s.y}%`,
          width: s.r * 2, height: s.r * 2, borderRadius: '50%',
          background: '#fff', opacity: s.o, transform: 'translate(-50%,-50%)',
          boxShadow: s.r > 1.2 ? '0 0 4px rgba(255,255,255,0.5)' : undefined,
        }} />
      ))}
      {theme.hasStars && (
        <>
          <div style={{ position: 'absolute', left: '38%', top: '6%', color: '#fff', fontSize: 8, opacity: 0.5 }}>✦</div>
          <div style={{ position: 'absolute', left: '58%', top: '4%', color: '#fff', fontSize: 6, opacity: 0.4 }}>✦</div>
          <div style={{ position: 'absolute', left: '20%', top: '10%', color: '#fff', fontSize: 7, opacity: 0.45 }}>✦</div>
        </>
      )}

      {/* Moon */}
      {theme.hasMoon && (
        <div style={{ position: 'absolute', top: '3.5%', right: '7%', width: 28, height: 28, overflow: 'hidden', borderRadius: '50%', background: '#f6e480', boxShadow: '0 0 12px rgba(246,228,128,0.4)' }}>
          <div style={{ position: 'absolute', top: -3, left: 6, width: 24, height: 24, borderRadius: '50%', background: '#080618' }} />
        </div>
      )}

      {/* Sun */}
      {theme.hasSun && (
        <div style={{ position: 'absolute', top: '4%', right: '10%', width: 34, height: 34, borderRadius: '50%', background: '#fff5a0', boxShadow: '0 0 24px rgba(255,240,80,0.55), 0 0 56px rgba(255,220,60,0.22)' }} />
      )}

      {/* Peaked ceiling triangles */}
      <div style={{ position: 'absolute', top: 0, left: 0, width: '50%', height: '20%', background: theme.ceilTri, clipPath: 'polygon(0 0, 0 100%, 100% 100%)' }} />
      <div style={{ position: 'absolute', top: 0, right: 0, width: '50%', height: '20%', background: theme.ceilTri, clipPath: 'polygon(100% 0, 0 100%, 100% 100%)' }} />

      {/* String fairy lights — just inside the interior wall top */}
      <div style={{ position: 'absolute', top: 'calc(20% + 2px)', left: '2%', right: '2%', height: 10, zIndex: 4, pointerEvents: 'none' }}>
        <div style={{ position: 'absolute', top: 2, left: 0, right: 0, height: 1, background: '#2a2448', opacity: 0.6 }} />
        {[...Array(18)].map((_, i) => {
          const c = LIGHT_COLORS[i % LIGHT_COLORS.length]
          return (
            <div key={i} style={{
              position: 'absolute', left: `${(i / 17) * 100}%`, top: 0,
              width: 5, height: 5, borderRadius: '50%',
              background: theme.lampsOn ? c : '#2e2a50',
              transform: 'translate(-50%, 0)',
              boxShadow: theme.lampsOn ? `0 0 4px ${c}, 0 0 8px ${c}60` : undefined,
            }} />
          )
        })}
      </div>

      {/* Room interior */}
      <div style={{ position: 'absolute', top: '20%', left: 0, right: 0, bottom: 0 }}>
        {/* Upper wall */}
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '54%', background: theme.wall }} />

        {/* Crown moulding at wall top */}
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 6, background: 'rgba(0,0,0,0.15)', boxShadow: '0 2px 4px rgba(0,0,0,0.2)' }} />

        {/* Horizontal chair-rail strip */}
        <div style={{ position: 'absolute', top: '28%', left: 0, right: 0, height: 5, background: 'rgba(0,0,0,0.12)', boxShadow: '0 1px 3px rgba(0,0,0,0.15)' }} />

        {/* Wainscoting panel below rail */}
        <div style={{ position: 'absolute', top: '28%', left: 0, right: 0, height: '26%', background: 'rgba(0,0,0,0.07)' }} />

        {/* Baseboard */}
        <div style={{ position: 'absolute', top: '54%', left: 0, right: 0, height: 8, background: theme.baseboard, boxShadow: '0 3px 6px rgba(0,0,0,0.35)' }} />

        {/* Floor */}
        <div style={{ position: 'absolute', top: 'calc(54% + 8px)', left: 0, right: 0, bottom: 0, background: theme.floor }}>
          <div style={{ position: 'absolute', inset: 0, backgroundImage: `repeating-linear-gradient(90deg, transparent 0px, transparent 55px, ${theme.floorTint} 56px)` }} />
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(255,255,255,0.04) 0%, transparent 30%)' }} />
        </div>

        {/* Ambient tint */}
        {theme.ambientOverlay && (
          <div style={{ position: 'absolute', inset: 0, background: theme.ambientOverlay, pointerEvents: 'none' }} />
        )}
      </div>

      {/* Ceiling lamps */}
      <CeilingLamp x={24} theme={theme} warm />
      <CeilingLamp x={72} theme={theme} warm={false} />
    </div>
  )
}

function CeilingLamp({ x, theme, warm }: { x: number; theme: RoomTheme; warm: boolean }) {
  const bulbColor = warm ? theme.lampWarm : theme.lampCool
  const coneAlpha = warm ? 'rgba(255,200,70,' : 'rgba(180,130,255,'
  const on = theme.lampsOn

  return (
    <div style={{ position: 'absolute', top: '20%', left: `${x}%`, transform: 'translateX(-50%)', zIndex: 3, pointerEvents: 'none' }}>
      <div style={{ width: 2, height: 20, background: '#30305a', margin: '0 auto' }} />
      <div style={{ width: 32, height: 14, margin: '0 auto', background: 'linear-gradient(180deg, #282652 0%, #201e48 100%)', borderRadius: '3px 3px 0 0', position: 'relative', boxShadow: '0 2px 5px rgba(0,0,0,0.4)' }}>
        <div style={{
          position: 'absolute', bottom: 0, left: '50%', transform: 'translateX(-50%)',
          width: 12, height: 6, borderRadius: '0 0 6px 6px',
          background: on ? bulbColor : 'rgba(255,255,255,0.08)',
          boxShadow: on ? `0 0 10px ${bulbColor}, 0 0 20px ${bulbColor}55` : undefined,
        }} />
      </div>
      {on && (
        <>
          <div style={{ position: 'absolute', top: 34, left: '50%', transform: 'translateX(-50%)', width: 0, height: 0, borderLeft: '80px solid transparent', borderRight: '80px solid transparent', borderTop: `150px solid ${coneAlpha}0.055)`, filter: 'blur(10px)' }} />
          <div style={{ position: 'absolute', top: 34, left: '50%', transform: 'translateX(-50%)', width: 0, height: 0, borderLeft: '45px solid transparent', borderRight: '45px solid transparent', borderTop: `90px solid ${coneAlpha}0.07)`, filter: 'blur(3px)' }} />
        </>
      )}
    </div>
  )
}

// ── Decorative elements ───────────────────────────────────────────────────────

function RoomWindow({ theme }: { theme: RoomTheme }) {
  const isNight = theme.hasStars
  const isEvening = theme.lampsOn && !theme.hasStars
  const glassColor = isNight ? '#080a18' : isEvening ? '#1c0820' : '#4898c8'
  const glassBot   = isNight ? '#12183a' : isEvening ? '#380c28' : '#8ec8e0'
  const frame = '#1e140c'
  const curtain = '#3c1830'

  return (
    <svg width="76" height="84" viewBox="0 0 76 84" fill="none">
      {/* curtain rod */}
      <rect x="-6" y="2" width="88" height="4" rx="2" fill="#2a1810"/>
      {/* left curtain */}
      <path d="M-6 6 Q2 28 -2 82 L22 82 Q18 32 14 6 Z" fill={curtain} opacity="0.9"/>
      {/* right curtain */}
      <path d="M82 6 Q74 28 78 82 L54 82 Q58 32 62 6 Z" fill={curtain} opacity="0.9"/>
      {/* curtain folds */}
      <path d="M4 10 Q6 36 2 68" stroke="rgba(0,0,0,0.18)" strokeWidth="1.5" fill="none"/>
      <path d="M58 10 Q62 36 60 68" stroke="rgba(0,0,0,0.18)" strokeWidth="1.5" fill="none"/>
      {/* outer frame */}
      <rect x="10" y="6" width="56" height="74" rx="3" fill={frame}/>
      {/* glass pane left-top */}
      <rect x="13" y="9"  width="24" height="33" fill={glassColor}/>
      {/* glass pane right-top */}
      <rect x="39" y="9"  width="24" height="33" fill={glassColor}/>
      {/* glass pane left-bot */}
      <rect x="13" y="44" width="24" height="33" fill={glassBot}/>
      {/* glass pane right-bot */}
      <rect x="39" y="44" width="24" height="33" fill={glassBot}/>
      {/* dividers */}
      <rect x="10" y="40" width="56" height="5" fill={frame}/>
      <rect x="35" y="6"  width="6"  height="74" fill={frame}/>
      {/* glass sheen */}
      <rect x="13" y="9"  width="8" height="33" fill="rgba(255,255,255,0.04)"/>
      <rect x="39" y="9"  width="8" height="33" fill="rgba(255,255,255,0.04)"/>
      {/* night content */}
      {isNight && (
        <>
          <circle cx="22" cy="18" r="0.8" fill="#fff" opacity="0.7"/>
          <circle cx="45" cy="14" r="1"   fill="#fff" opacity="0.75"/>
          <circle cx="54" cy="22" r="0.7" fill="#fff" opacity="0.5"/>
          <circle cx="30" cy="25" r="0.6" fill="#fff" opacity="0.45"/>
          <circle cx="50" cy="16" r="5"   fill="#f2e070" opacity="0.8"/>
          <circle cx="52" cy="14" r="4"   fill={glassColor}/>
        </>
      )}
      {/* evening glow through glass */}
      {isEvening && (
        <>
          <rect x="13" y="9" width="24" height="33" fill="rgba(200,80,30,0.15)"/>
          <rect x="39" y="9" width="24" height="33" fill="rgba(200,60,20,0.1)"/>
        </>
      )}
      {/* window sill */}
      <rect x="8"  y="78" width="60" height="5" rx="2" fill={frame}/>
      <rect x="6"  y="81" width="64" height="3" rx="1.5" fill="#2a1c10"/>
    </svg>
  )
}

function Armchair({ theme }: { theme: RoomTheme }) {
  const isDay = !theme.lampsOn
  const body   = isDay ? '#6e3050' : '#4a1e36'
  const seat   = isDay ? '#7e4060' : '#582840'
  const arm    = isDay ? '#5a2040' : '#381428'
  const pillow = isDay ? '#2e4868' : '#1e2e50'

  return (
    <svg width="92" height="84" viewBox="0 0 92 84" fill="none">
      <ellipse cx="46" cy="82" rx="38" ry="3.5" fill="rgba(0,0,0,0.3)"/>
      <rect x="16" y="60" width="6" height="22" rx="3" fill={arm}/>
      <rect x="70" y="60" width="6" height="22" rx="3" fill={arm}/>
      {/* back */}
      <rect x="10" y="8"  width="72" height="55" rx="14" fill={body}/>
      {/* seat */}
      <rect x="14" y="44" width="64" height="24" rx="9"  fill={seat}/>
      <line x1="14" y1="51" x2="78" y2="51" stroke="rgba(0,0,0,0.12)" strokeWidth="1.5"/>
      {/* arms */}
      <rect x="6"  y="24" width="14" height="36" rx="7" fill={arm}/>
      <rect x="72" y="24" width="14" height="36" rx="7" fill={arm}/>
      {/* back highlight */}
      <rect x="18" y="12" width="56" height="32" rx="11" fill="rgba(255,255,255,0.05)"/>
      {/* pillow */}
      <rect x="30" y="26" width="32" height="24" rx="7" fill={pillow}/>
      <rect x="33" y="29" width="26" height="18" rx="6" fill="rgba(255,255,255,0.06)"/>
      <line x1="46" y1="27" x2="46" y2="50" stroke="rgba(255,255,255,0.08)" strokeWidth="1"/>
      <line x1="31" y1="38" x2="61" y2="38" stroke="rgba(255,255,255,0.08)" strokeWidth="1"/>
      {/* throw blanket draped over right arm */}
      <path d="M64 30 Q74 28 78 48 Q72 52 64 48 Z" fill="#c0402a" opacity="0.7"/>
      <path d="M66 32 Q72 30 74 46" stroke="#a03020" strokeWidth="0.8" fill="none" opacity="0.5"/>
      {/* cat on left arm */}
      <ellipse cx="20" cy="45" rx="9" ry="5.5" fill="#0e0a18"/>
      <ellipse cx="18" cy="38" rx="5.5" ry="5.5" fill="#0e0a18"/>
      <polygon points="13,35 15,28 17,35" fill="#0e0a18"/>
      <polygon points="17,35 19,28 21,35" fill="#0e0a18"/>
      <ellipse cx="16" cy="38" rx="1.2" ry="0.8" fill="#e8b820" opacity="0.9"/>
      <ellipse cx="20" cy="38" rx="1.2" ry="0.8" fill="#e8b820" opacity="0.9"/>
      <path d="M27 48 Q34 42 29 53" stroke="#0e0a18" strokeWidth="2.5" fill="none" strokeLinecap="round"/>
    </svg>
  )
}

function FloorLamp({ theme }: { theme: RoomTheme }) {
  const on = theme.lampsOn
  const glow = '#ffe070'

  return (
    <svg width="32" height="90" viewBox="0 0 32 90" fill="none">
      <ellipse cx="16" cy="87" rx="11" ry="3.5" fill="rgba(0,0,0,0.3)"/>
      <ellipse cx="16" cy="84" rx="8"  ry="2.5" fill="#1e1a32"/>
      <rect x="14.5" y="24" width="3" height="60" rx="1.5" fill="#252040"/>
      {/* shade */}
      <path d="M2 28 L13 10 L19 10 L30 28 Z" fill="#221830"/>
      <path d="M4 28 L13 12 L19 12 L28 28 Z" fill="#2e2040"/>
      <line x1="2" y1="28" x2="30" y2="28" stroke="#1a1428" strokeWidth="2"/>
      {/* bulb */}
      {on && <ellipse cx="16" cy="22" rx="3.5" ry="2.5" fill={glow} opacity="0.95"/>}
      {on && <ellipse cx="16" cy="22" rx="6"   ry="4"   fill={glow} opacity="0.2"/>}
      {/* light pool on floor */}
      {on && (
        <ellipse cx="16" cy="40" rx="26" ry="9" fill="rgba(255,220,60,0.07)" style={{ filter: 'blur(5px)' }}/>
      )}
    </svg>
  )
}

function Rug({ theme }: { theme: RoomTheme }) {
  const isDay = !theme.lampsOn
  const base  = isDay ? '#7a2818' : '#4a1030'
  const mid   = isDay ? '#902e22' : '#5e1e3a'
  const inner = isDay ? '#6a200e' : '#380a22'
  const trim  = isDay ? '#c05030' : '#884068'

  return (
    <svg width="240" height="70" viewBox="0 0 240 70" fill="none">
      <ellipse cx="120" cy="38" rx="112" ry="30" fill={base}/>
      <ellipse cx="120" cy="38" rx="104" ry="22" stroke={mid} strokeWidth="3" fill="none"/>
      <ellipse cx="120" cy="38" rx="90"  ry="15" stroke={trim} strokeWidth="1.5" fill="none"/>
      <ellipse cx="120" cy="38" rx="62"  ry="9" fill={inner}/>
      <ellipse cx="120" cy="38" rx="40"  ry="6" stroke={trim} strokeWidth="1.5" fill="none"/>
      {/* center cross */}
      <line x1="80" y1="38" x2="160" y2="38" stroke={trim} strokeWidth="1" opacity="0.45"/>
      <line x1="120" y1="29" x2="120" y2="47" stroke={trim} strokeWidth="1" opacity="0.45"/>
      {/* corner medallions */}
      <circle cx="38"  cy="38" r="6" fill={mid} opacity="0.7"/>
      <circle cx="38"  cy="38" r="3" fill={trim} opacity="0.55"/>
      <circle cx="202" cy="38" r="6" fill={mid} opacity="0.7"/>
      <circle cx="202" cy="38" r="3" fill={trim} opacity="0.55"/>
      {/* fringe left */}
      {[...Array(6)].map((_, i) => (
        <line key={i}   x1={10 + i * 3} y1="66" x2={8  + i * 3} y2="70" stroke={trim} strokeWidth="1.5" opacity="0.4"/>
      ))}
      {/* fringe right */}
      {[...Array(6)].map((_, i) => (
        <line key={i+6} x1={220 + i * 3} y1="66" x2={222 + i * 3} y2="70" stroke={trim} strokeWidth="1.5" opacity="0.4"/>
      ))}
    </svg>
  )
}

function SideTable({ theme }: { theme: RoomTheme }) {
  const on = theme.lampsOn
  const wood = '#1a1424'
  const mug  = '#4a3060'
  const steam = theme.lampsOn ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.12)'

  return (
    <svg width="40" height="48" viewBox="0 0 40 48" fill="none">
      <ellipse cx="20" cy="46" rx="14" ry="2.5" fill="rgba(0,0,0,0.3)"/>
      <rect x="7" y="30" width="6" height="16" rx="3" fill={wood}/>
      <rect x="27" y="30" width="6" height="16" rx="3" fill={wood}/>
      <rect x="2" y="22" width="36" height="9" rx="4.5" fill={wood}/>
      <rect x="4" y="22" width="32" height="7" rx="3.5" fill="#221c34"/>
      {/* mug */}
      <rect x="12" y="10" width="14" height="14" rx="3" fill={mug}/>
      <rect x="14" y="12" width="10" height="10" rx="2" fill={on ? '#ffedcc' : '#3a2050'} opacity="0.9"/>
      <path d="M26 14 Q32 14 32 18 Q32 22 26 22" stroke={mug} strokeWidth="2" fill="none" strokeLinecap="round"/>
      {/* steam */}
      <path d="M17 8 Q16 4 18 1" stroke={steam} strokeWidth="1.2" fill="none" strokeLinecap="round"/>
      <path d="M22 7 Q21 3 23 0" stroke={steam} strokeWidth="1.2" fill="none" strokeLinecap="round"/>
    </svg>
  )
}

// ── Wall art ──────────────────────────────────────────────────────────────────

function WallPainting(_props: { variant: 'landscape' }) {
  return (
    <svg width="54" height="42" viewBox="0 0 54 42" fill="none">
      {/* outer frame */}
      <rect width="54" height="42" rx="2" fill="#221610"/>
      {/* inner bevel */}
      <rect x="2" y="2" width="50" height="38" rx="1" fill="#1a1008"/>
      {/* canvas */}
      <rect x="4" y="4" width="46" height="34" fill="#09101e"/>
      {/* sky */}
      <rect x="4" y="4" width="46" height="18" fill="#0c1626"/>
      {/* stars */}
      <circle cx="12" cy="9"  r="0.8" fill="#fff" opacity="0.75"/>
      <circle cx="28" cy="7"  r="1"   fill="#fff" opacity="0.85"/>
      <circle cx="42" cy="10" r="0.7" fill="#fff" opacity="0.6"/>
      <circle cx="20" cy="12" r="0.6" fill="#fff" opacity="0.5"/>
      <circle cx="36" cy="6"  r="0.8" fill="#fff" opacity="0.7"/>
      {/* crescent */}
      <circle cx="43" cy="9" r="4.5" fill="#f0e060" opacity="0.85"/>
      <circle cx="45" cy="7" r="3.8" fill="#0c1626"/>
      {/* rolling hills */}
      <ellipse cx="16" cy="22" rx="14" ry="7" fill="#1a2a14"/>
      <ellipse cx="36" cy="24" rx="18" ry="8" fill="#122010"/>
      {/* ground plane */}
      <rect x="4" y="28" width="46" height="10" fill="#0e1a0a"/>
      {/* frame inner shadow */}
      <rect x="4" y="4" width="46" height="34" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1"/>
      {/* hang wire */}
      <path d="M14 4 Q27 1 40 4" stroke="#2a2240" strokeWidth="1" fill="none"/>
    </svg>
  )
}

function WallClock() {
  const now = new Date()
  const h = now.getHours() % 12
  const m = now.getMinutes()
  const toXY = (deg: number, r: number) => ({
    x: 20 + r * Math.cos((deg - 90) * Math.PI / 180),
    y: 22 + r * Math.sin((deg - 90) * Math.PI / 180),
  })
  const hourDeg = (h / 12) * 360 + (m / 60) * 30
  const minDeg  = (m / 60) * 360
  const hh = toXY(hourDeg, 7)
  const mm = toXY(minDeg, 11)

  return (
    <svg width="40" height="46" viewBox="0 0 40 46" fill="none">
      {/* hang wire */}
      <path d="M10 4 Q20 1 30 4" stroke="#2a2240" strokeWidth="1.2" fill="none"/>
      {/* outer ring */}
      <circle cx="20" cy="24" r="17" fill="#1e1a30"/>
      {/* face */}
      <circle cx="20" cy="24" r="14" fill="#16122a"/>
      {/* tick marks */}
      {Array.from({ length: 12 }, (_, i) => {
        const major = i % 3 === 0
        const rad = ((i / 12) * 360 - 90) * Math.PI / 180
        const r1 = major ? 8 : 10
        return (
          <line key={i}
            x1={20 + r1 * Math.cos(rad)} y1={24 + r1 * Math.sin(rad)}
            x2={20 + 12 * Math.cos(rad)} y2={24 + 12 * Math.sin(rad)}
            stroke={major ? 'rgba(200,180,255,0.65)' : 'rgba(200,180,255,0.25)'}
            strokeWidth={major ? 1.5 : 0.8}
          />
        )
      })}
      {/* hour hand */}
      <line x1="20" y1="24" x2={hh.x} y2={hh.y} stroke="rgba(230,220,255,0.9)" strokeWidth="2.2" strokeLinecap="round"/>
      {/* minute hand */}
      <line x1="20" y1="24" x2={mm.x} y2={mm.y} stroke="rgba(180,160,240,0.8)" strokeWidth="1.4" strokeLinecap="round"/>
      {/* center pip */}
      <circle cx="20" cy="24" r="2.2" fill="#a78bfa"/>
    </svg>
  )
}

// ── Menu action ──────────────────────────────────────────────────────────────

function MenuAction({ children, onClick, danger }: { children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button
      onClick={onClick}
      className="w-full text-left px-4 py-3 text-sm"
      style={{
        color: danger ? '#f87171' : 'var(--ink)',
        borderBottom: '1px solid var(--border)',
        display: 'block',
      }}
    >
      {children}
    </button>
  )
}

// ── Slot picker ───────────────────────────────────────────────────────────────

function SlotPicker({ category, current, defaultVariant, onPick, onClose }: {
  category: FurnitureCategory
  current: { catalog_key: string; variant: string } | undefined
  defaultVariant: string
  onPick: (catalogKey: string, variant: string) => void
  onClose: () => void
}) {
  const options = furnitureCatalog.filter(e => e.category === category)
  const selectedKey     = current?.catalog_key ?? options[0]?.catalogKey
  const selectedVariant = current?.variant ?? defaultVariant
  const selected = selectedKey ? catalogByKey[selectedKey] : null

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>Swap furniture</h3>
        <button onClick={onClose} className="w-7 h-7 flex items-center justify-center rounded-lg" style={{ color: 'var(--ink-muted)' }}>✕</button>
      </div>
      <div className="flex gap-2">
        {options.map(entry => {
          const isSelected = entry.catalogKey === selectedKey
          const Illustration = furnitureIllustrations[entry.catalogKey]
          return (
            <button
              key={entry.catalogKey}
              onClick={() => { if (entry.catalogKey !== selectedKey) onPick(entry.catalogKey, entry.variants[0] ?? defaultVariant) }}
              className="flex-1 flex flex-col items-center gap-2 py-3 px-2 rounded-xl"
              style={{ background: isSelected ? 'rgba(167,139,250,0.12)' : 'rgba(255,255,255,0.04)', border: `2px solid ${isSelected ? 'var(--accent)' : 'var(--border)'}` }}
            >
              <div style={{ transform: 'scale(0.55)', transformOrigin: 'center top', height: 52, overflow: 'hidden' }}>
                {Illustration ? <Illustration variant={selectedVariant} /> : <span className="text-3xl">🪑</span>}
              </div>
              <span className="text-xs font-medium" style={{ color: isSelected ? 'var(--accent)' : 'var(--ink-muted)' }}>{entry.label}</span>
            </button>
          )
        })}
      </div>
      {selected && selected.variants.length > 1 && (
        <div className="space-y-2">
          <p className="text-xs" style={{ color: 'var(--ink-muted)' }}>Style</p>
          <div className="flex gap-2 flex-wrap">
            {selected.variants.map(v => {
              const isActive = v === selectedVariant && selected.catalogKey === selectedKey
              return (
                <button
                  key={v}
                  onClick={() => onPick(selected.catalogKey, v)}
                  className="text-xs px-3 py-1.5 rounded-full capitalize"
                  style={{ background: isActive ? 'var(--accent)' : 'rgba(255,255,255,0.06)', color: isActive ? '#fff' : 'var(--ink-muted)', border: `1px solid ${isActive ? 'var(--accent)' : 'var(--border)'}` }}
                >
                  {v}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
