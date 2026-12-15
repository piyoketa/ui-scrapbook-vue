import { computed, ref } from 'vue'
import type {
  ArticleItem,
  GameItem,
  ScrapItem,
  ScrapStateItem,
  ScrapbookBundle,
  SourceItem,
  SourceKind,
  ThemeItem,
} from '../types/scrapbook'
import { getAllScrapAnnotations, getAllScrapThemeIds, getScrapStates } from '../utils/scrapStates'
import { buildThemeTree, getDescendantThemeIds } from '../utils/tree'

const isDevBuild = import.meta.env.DEV

const bundle = ref<ScrapbookBundle>({
  generatedAt: '',
  themes: [],
  games: [],
  sources: [],
  scraps: [],
  articles: [],
})

const loading = ref(false)
const saving = ref(false)
const error = ref<string | null>(null)
const previewReadOnly = ref(false)

// Filters
const selectedThemeId = ref<string | null>(null)
const selectedGameId = ref<string | null>(null)
const selectedSourceKind = ref<SourceKind | 'all'>('all')
const selectedTag = ref<string | null>(null)
const onlyFavorites = ref(false)
const searchQuery = ref('')

const FAVORITES_KEY = 'ui-library:favorites'
function loadFavorites(): Set<string> {
  if (typeof window === 'undefined') return new Set()
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY)
    if (!raw) return new Set()
    const arr = JSON.parse(raw)
    return Array.isArray(arr) ? new Set(arr.filter((x): x is string => typeof x === 'string')) : new Set()
  } catch {
    return new Set()
  }
}
const favoriteIds = ref<Set<string>>(loadFavorites())
function isFavorite(kind: 'scrap' | 'article', id: string): boolean {
  return favoriteIds.value.has(`${kind}:${id}`)
}
function toggleFavorite(kind: 'scrap' | 'article', id: string) {
  const key = `${kind}:${id}`
  const next = new Set(favoriteIds.value)
  if (next.has(key)) next.delete(key)
  else next.add(key)
  favoriteIds.value = next
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(Array.from(next)))
  }
}
const pixelatedMode = ref(true)

export type CardSize = 'sm' | 'md' | 'lg'
const CARD_SIZE_KEY = 'ui-library:card-size'
function loadCardSize(): CardSize {
  if (typeof window === 'undefined') return 'md'
  const v = window.localStorage.getItem(CARD_SIZE_KEY)
  return v === 'sm' || v === 'md' || v === 'lg' ? v : 'md'
}
const cardSize = ref<CardSize>(loadCardSize())
function setCardSize(size: CardSize) {
  cardSize.value = size
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(CARD_SIZE_KEY, size)
  }
}
const cardGridClass = computed(() => {
  if (cardSize.value === 'lg') return 'grid-cols-1 gap-5 md:grid-cols-2'
  if (cardSize.value === 'sm') return 'grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5'
  return 'grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4'
})

const canEdit = computed(() => isDevBuild && !previewReadOnly.value)

const themeMap = computed(() => new Map(bundle.value.themes.map((t) => [t.id, t])))
const gameMap = computed(() => new Map(bundle.value.games.map((g) => [g.id, g])))
const sourceMap = computed(() => new Map(bundle.value.sources.map((s) => [s.id, s])))

const themeTree = computed(() =>
  buildThemeTree(bundle.value.themes, bundle.value.scraps, bundle.value.articles ?? [])
)

const themeCountMap = computed(() => {
  const map = new Map<string, number>()
  function walk(nodes: typeof themeTree.value) {
    for (const n of nodes) {
      map.set(n.id, n.totalCount)
      walk(n.children)
    }
  }
  walk(themeTree.value)
  return map
})

const filteredScraps = computed(() => {
  const themeIds = selectedThemeId.value
    ? getDescendantThemeIds(bundle.value.themes, selectedThemeId.value)
    : null
  const q = searchQuery.value.trim().toLowerCase()

  return bundle.value.scraps.filter((scrap) => {
    const source = sourceMap.value.get(scrap.sourceId)
    const game = source?.gameId ? gameMap.value.get(source.gameId) : undefined

    if (selectedGameId.value) {
      if (!source || source.gameId !== selectedGameId.value) return false
    }

    if (selectedSourceKind.value !== 'all') {
      if (!source || source.kind !== selectedSourceKind.value) return false
    }

    if (themeIds) {
      const scrapThemeIds = getAllScrapThemeIds(scrap)
      const hasMatchingTheme = scrapThemeIds.some((tid) => themeIds.has(tid))
      if (!hasMatchingTheme) return false
    }

    if (selectedTag.value) {
      if (!(scrap.tags ?? []).includes(selectedTag.value)) return false
    }

    if (onlyFavorites.value && !isFavorite('scrap', scrap.id)) {
      return false
    }

    if (q) {
      const allAnnotations = getAllScrapAnnotations(scrap)
      const allStates = getScrapStates(scrap)
      const haystack = [
        scrap.title,
        source?.title ?? '',
        source?.note ?? '',
        source?.origin.tweetUrl ?? '',
        source?.origin.localVideoPath ?? '',
        game?.title ?? '',
        ...allStates.map((s) => s.label),
        ...allAnnotations.map((a) => a.comment),
        ...getAllScrapThemeIds(scrap).map((tid) => themeMap.value.get(tid)?.name ?? ''),
        ...(scrap.tags ?? []),
      ]
        .join(' ')
        .toLowerCase()
      if (!haystack.includes(q)) return false
    }

    return true
  })
})

const filteredArticles = computed<ArticleItem[]>(() => {
  const articles = bundle.value.articles ?? []
  if (articles.length === 0) return []
  if (selectedGameId.value) return []
  if (selectedSourceKind.value !== 'all' && selectedSourceKind.value !== 'web') return []

  const themeIds = selectedThemeId.value
    ? getDescendantThemeIds(bundle.value.themes, selectedThemeId.value)
    : null
  const q = searchQuery.value.trim().toLowerCase()

  return articles.filter((article) => {
    if (themeIds) {
      const hasMatchingTheme = article.themeIds.some((tid) => themeIds.has(tid))
      if (!hasMatchingTheme) return false
    }

    if (selectedTag.value) {
      if (!(article.tags ?? []).includes(selectedTag.value)) return false
    }

    if (onlyFavorites.value && !isFavorite('article', article.id)) {
      return false
    }

    if (q) {
      const haystack = [
        article.title,
        article.siteName ?? '',
        article.author ?? '',
        article.description ?? '',
        article.note ?? '',
        article.url,
        ...article.themeIds.map((tid) => themeMap.value.get(tid)?.name ?? ''),
        ...(article.tags ?? []),
      ]
        .join(' ')
        .toLowerCase()
      if (!haystack.includes(q)) return false
    }

    return true
  })
})

const tagCounts = computed(() => {
  const counts = new Map<string, number>()
  for (const t of bundle.value.tags ?? []) {
    if (!counts.has(t)) counts.set(t, 0)
  }
  for (const scrap of bundle.value.scraps) {
    for (const t of scrap.tags ?? []) {
      counts.set(t, (counts.get(t) ?? 0) + 1)
    }
  }
  for (const article of bundle.value.articles ?? []) {
    for (const t of article.tags ?? []) {
      counts.set(t, (counts.get(t) ?? 0) + 1)
    }
  }
  return counts
})

const allTags = computed(() => Array.from(tagCounts.value.keys()))

const favoriteCount = computed(() => {
  let count = 0
  for (const scrap of bundle.value.scraps) {
    if (isFavorite('scrap', scrap.id)) count++
  }
  for (const article of bundle.value.articles ?? []) {
    if (isFavorite('article', article.id)) count++
  }
  return count
})

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  })
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || `Request failed: ${res.status}`)
  }
  return (await res.json()) as T
}

async function loadBundle() {
  loading.value = true
  error.value = null
  try {
    const url = isDevBuild ? '/__api/bundle' : `${import.meta.env.BASE_URL}data/index.json`
    const res = await fetch(url, { cache: 'no-store' })
    if (!res.ok) throw new Error(`データの読み込みに失敗しました (${res.status})`)
    bundle.value = (await res.json()) as ScrapbookBundle
  } catch (err) {
    error.value = err instanceof Error ? err.message : '読み込みエラー'
  } finally {
    loading.value = false
  }
}

async function saveThemes(themes: ThemeItem[]) {
  if (!isDevBuild) return
  saving.value = true
  try {
    bundle.value = await requestJson<ScrapbookBundle>('/__api/themes', {
      method: 'PUT',
      body: JSON.stringify({ themes }),
    })
  } finally {
    saving.value = false
  }
}

async function saveGames(games: GameItem[]) {
  if (!isDevBuild) return
  saving.value = true
  try {
    bundle.value = await requestJson<ScrapbookBundle>('/__api/games', {
      method: 'PUT',
      body: JSON.stringify({ games }),
    })
  } finally {
    saving.value = false
  }
}

async function createSource(source: SourceItem, imageDataUrl?: string): Promise<SourceItem> {
  if (!isDevBuild) throw new Error('Read-only mode')
  saving.value = true
  try {
    const res = await requestJson<{ source: SourceItem; bundle: ScrapbookBundle }>('/__api/sources', {
      method: 'POST',
      body: JSON.stringify({ source, imageDataUrl }),
    })
    bundle.value = res.bundle
    return res.source
  } finally {
    saving.value = false
  }
}

async function updateSource(source: SourceItem, imageDataUrl?: string): Promise<SourceItem> {
  if (!isDevBuild) throw new Error('Read-only mode')
  saving.value = true
  try {
    const res = await requestJson<{ source: SourceItem; bundle: ScrapbookBundle }>(
      `/__api/sources/${encodeURIComponent(source.id)}`,
      {
        method: 'PUT',
        body: JSON.stringify({ source, imageDataUrl }),
      }
    )
    bundle.value = res.bundle
    return res.source
  } finally {
    saving.value = false
  }
}

async function createScrap(scrap: ScrapItem, cropDataUrl: string): Promise<ScrapItem> {
  if (!isDevBuild) throw new Error('Read-only mode')
  saving.value = true
  try {
    const res = await requestJson<{ scrap: ScrapItem; bundle: ScrapbookBundle }>('/__api/scraps', {
      method: 'POST',
      body: JSON.stringify({ scrap, cropDataUrl }),
    })
    bundle.value = res.bundle
    return res.scrap
  } finally {
    saving.value = false
  }
}

async function updateScrap(
  scrap: ScrapItem,
  stateCrops?: Array<{ stateId: string; dataUrl: string }>,
  cropDataUrl?: string
): Promise<ScrapItem> {
  if (!isDevBuild) throw new Error('Read-only mode')
  saving.value = true
  try {
    const res = await requestJson<{ scrap: ScrapItem; bundle: ScrapbookBundle }>(
      `/__api/scraps/${encodeURIComponent(scrap.id)}`,
      {
        method: 'PUT',
        body: JSON.stringify({ scrap, stateCrops, cropDataUrl }),
      }
    )
    bundle.value = res.bundle
    return res.scrap
  } finally {
    saving.value = false
  }
}

async function deleteScrap(scrapId: string) {
  if (!isDevBuild) throw new Error('Read-only mode')
  saving.value = true
  try {
    const res = await requestJson<{ ok: boolean; bundle: ScrapbookBundle }>(
      `/__api/scraps/${encodeURIComponent(scrapId)}`,
      { method: 'DELETE' }
    )
    bundle.value = res.bundle
  } finally {
    saving.value = false
  }
}

async function saveElementNote(themeId: string, content: string) {
  if (!isDevBuild) return
  saving.value = true
  try {
    bundle.value = await requestJson<ScrapbookBundle>(
      `/__api/notes/${encodeURIComponent(themeId)}`,
      {
        method: 'PUT',
        body: JSON.stringify({ content }),
      }
    )
  } finally {
    saving.value = false
  }
}

function getScrapImageUrl(scrap: ScrapItem, state?: ScrapStateItem): string {
  const file = state?.crop.file ?? scrap.crop.file
  return `${import.meta.env.BASE_URL}data/scraps/${encodeURIComponent(scrap.id)}/${encodeURIComponent(file)}?v=${encodeURIComponent(scrap.updatedAt)}`
}

function getSourceImageUrl(source: SourceItem): string | null {
  if (!source.image?.file) return null
  return `${import.meta.env.BASE_URL}data/sources/${encodeURIComponent(source.id)}/${encodeURIComponent(source.image.file)}`
}

function getArticleThumbnailUrl(article: ArticleItem): string | null {
  if (article.thumbnailFile) {
    return `${import.meta.env.BASE_URL}data/articles/${encodeURIComponent(article.id)}/${encodeURIComponent(article.thumbnailFile)}?v=${encodeURIComponent(article.updatedAt)}`
  }
  return article.thumbnailUrl ?? null
}

export function useScrapbookStore() {
  return {
    isDevBuild,
    canEdit,
    previewReadOnly,
    bundle,
    loading,
    saving,
    error,
    selectedThemeId,
    selectedGameId,
    selectedSourceKind,
    selectedTag,
    onlyFavorites,
    favoriteCount,
    isFavorite,
    toggleFavorite,
    searchQuery,
    pixelatedMode,
    cardSize,
    setCardSize,
    cardGridClass,
    themeMap,
    tagCounts,
    allTags,
    themeCountMap,
    gameMap,
    sourceMap,
    themeTree,
    filteredScraps,
    filteredArticles,
    loadBundle,
    saveThemes,
    saveGames,
    saveElementNote,
    createSource,
    updateSource,
    createScrap,
    updateScrap,
    deleteScrap,
    getScrapImageUrl,
    getSourceImageUrl,
    getArticleThumbnailUrl,
  }
}
