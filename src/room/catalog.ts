export type FurnitureCategory = 'board' | 'shelf' | 'table' | 'letterbox' | 'frame'

export type FeatureKey =
  | 'checklist'
  | 'books'
  | 'scoreboards'
  | 'letterbox'
  | 'photos'

export interface FurnitureCatalogEntry {
  catalogKey: string
  category: FurnitureCategory
  label: string
  variants: string[]
  featureKey: FeatureKey
}

export const furnitureCatalog: FurnitureCatalogEntry[] = [
  {
    catalogKey: 'bulletin_board',
    category: 'board',
    label: 'Bulletin Board',
    variants: ['cork', 'chalkboard'],
    featureKey: 'checklist',
  },
  {
    catalogKey: 'bookshelf',
    category: 'shelf',
    label: 'Bookshelf',
    variants: ['oak', 'walnut'],
    featureKey: 'books',
  },
  {
    catalogKey: 'coffee_table',
    category: 'table',
    label: 'Coffee Table',
    variants: ['round', 'rectangle'],
    featureKey: 'scoreboards',
  },
  {
    catalogKey: 'letterbox',
    category: 'letterbox',
    label: 'Letterbox',
    variants: ['classic', 'modern'],
    featureKey: 'letterbox',
  },
  {
    catalogKey: 'photo_frame',
    category: 'frame',
    label: 'Photo Frame',
    variants: ['wood', 'gold'],
    featureKey: 'photos',
  },
]

export const catalogByKey = Object.fromEntries(
  furnitureCatalog.map((e) => [e.catalogKey, e])
) as Record<string, FurnitureCatalogEntry>
