import type { FurnitureCategory } from '../catalog'

export interface SlotDefinition {
  slotKey: string
  category: FurnitureCategory
  /** Position as % of room stage width/height */
  anchor: { x: number; y: number }
  zIndex: number
  defaultCatalogKey: string
  defaultVariant: string
}

export interface PresetDefinition {
  presetKey: string
  label: string
  slots: SlotDefinition[]
  /** CSS variable overrides for this preset */
  cssVars: Record<string, string>
}

export const defaultPreset: PresetDefinition = {
  presetKey: 'cozy_study',
  label: 'Cozy Study',
  cssVars: {
    '--bg': '#f5f0e8',
    '--surface': '#ede6d8',
    '--surface-raised': '#e8dece',
    '--ink': '#3a2e1e',
    '--ink-muted': '#7a6a55',
    '--accent': '#8b5e3c',
    '--accent-light': '#c49a72',
    '--border': '#d4c9b5',
  },
  slots: [
    {
      slotKey: 'wall_left',
      category: 'board',
      anchor: { x: 17, y: 37 },
      zIndex: 10,
      defaultCatalogKey: 'bulletin_board',
      defaultVariant: 'cork',
    },
    {
      slotKey: 'wall_right',
      category: 'frame',
      anchor: { x: 79, y: 37 },
      zIndex: 10,
      defaultCatalogKey: 'photo_frame',
      defaultVariant: 'wood',
    },
    {
      slotKey: 'floor_left',
      category: 'shelf',
      anchor: { x: 9, y: 71 },
      zIndex: 20,
      defaultCatalogKey: 'bookshelf',
      defaultVariant: 'oak',
    },
    {
      slotKey: 'floor_right',
      category: 'letterbox',
      anchor: { x: 88, y: 71 },
      zIndex: 20,
      defaultCatalogKey: 'letterbox',
      defaultVariant: 'classic',
    },
    {
      slotKey: 'floor_center',
      category: 'table',
      anchor: { x: 50, y: 80 },
      zIndex: 20,
      defaultCatalogKey: 'coffee_table',
      defaultVariant: 'round',
    },
  ],
}

export const presets: Record<string, PresetDefinition> = {
  cozy_study: defaultPreset,
}
