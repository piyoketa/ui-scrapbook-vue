export type SourceKind = 'screenshot' | 'tweet' | 'video' | 'web' | 'other'

export interface CropRect {
  x: number // normalized 0..1 relative to source image
  y: number
  w: number
  h: number
}

export interface ImageMeta {
  file: string
  width: number
  height: number
}

export interface SourceOrigin {
  tweetUrl?: string
  localVideoPath?: string
  videoTimestamp?: string
  webUrl?: string
  webTitle?: string
  webSiteName?: string
}

export interface SourceItem {
  id: string
  kind: SourceKind
  title: string
  gameId?: string | null
  image?: ImageMeta | null
  origin: SourceOrigin
  author?: string
  note?: string
  capturedAt: string
  updatedAt: string
}

export interface AnnotationItem {
  id: string
  type: 'point'
  x: number // normalized 0..1 relative to crop image
  y: number // normalized 0..1 relative to crop image
  comment: string
  themeIds: string[]
  createdAt: string
}

export interface ScrapCropMeta extends ImageMeta {
  rectInSource?: CropRect | null
}

export interface ScrapStateItem {
  id: string
  label: string
  sourceId?: string
  crop: ScrapCropMeta
  annotations: AnnotationItem[]
}

export interface ScrapItem {
  id: string
  title: string
  kind?: 'image' | 'tweet'
  sourceId: string
  elementIds?: string[]
  tags?: string[]
  crop: ScrapCropMeta
  annotations: AnnotationItem[]
  states?: ScrapStateItem[]
  createdAt: string
  updatedAt: string
}

export type ThemeKind = 'element' | 'perspective' | 'method'

export interface ThemeItem {
  id: string
  name: string
  kind?: ThemeKind
  parentId: string | null
  order: number
}

export interface GameItem {
  id: string
  title: string
  url?: string
}

export interface ArticleItem {
  id: string
  kind?: 'web' | 'tweet'
  title: string
  url: string
  siteName?: string
  author?: string
  description?: string
  thumbnailFile?: string
  thumbnailUrl?: string
  themeIds: string[]
  tags?: string[]
  note?: string
  createdAt: string
  updatedAt: string
}

export interface ScrapbookBundle {
  generatedAt: string
  themes: ThemeItem[]
  games: GameItem[]
  tags?: string[]
  sources: SourceItem[]
  scraps: ScrapItem[]
  articles?: ArticleItem[]
  notes?: Record<string, string>
}

export interface ThemeTreeNode extends ThemeItem {
  children: ThemeTreeNode[]
  depth: number
  directCount: number
  totalCount: number
}
