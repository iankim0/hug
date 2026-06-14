import { create } from 'zustand'
import type { FeatureKey } from '../room/catalog'

interface UIState {
  decorateMode: boolean
  openPanel: FeatureKey | null
  setDecorateMode: (on: boolean) => void
  openFeaturePanel: (key: FeatureKey) => void
  closePanel: () => void
}

export const useUIStore = create<UIState>((set) => ({
  decorateMode: false,
  openPanel: null,
  setDecorateMode: (on) => set({ decorateMode: on }),
  openFeaturePanel: (key) => set({ openPanel: key, decorateMode: false }),
  closePanel: () => set({ openPanel: null }),
}))
