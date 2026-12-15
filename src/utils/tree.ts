import type { ArticleItem, ScrapItem, ThemeItem, ThemeTreeNode } from '../types/scrapbook'
import { getAllScrapThemeIds } from './scrapStates'

export function buildThemeTree(
  themes: ThemeItem[],
  scraps: ScrapItem[],
  articles: ArticleItem[] = []
): ThemeTreeNode[] {
  const directScrapSets = new Map<string, Set<string>>()
  for (const t of themes) {
    directScrapSets.set(t.id, new Set())
  }
  for (const scrap of scraps) {
    for (const tid of getAllScrapThemeIds(scrap)) {
      directScrapSets.get(tid)?.add(`scrap:${scrap.id}`)
    }
  }
  for (const article of articles) {
    for (const tid of article.themeIds ?? []) {
      directScrapSets.get(tid)?.add(`article:${article.id}`)
    }
  }

  const byParent = new Map<string | null, ThemeItem[]>()
  for (const theme of themes) {
    const key = theme.parentId ?? null
    const list = byParent.get(key) ?? []
    list.push(theme)
    byParent.set(key, list)
  }
  for (const list of byParent.values()) {
    list.sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'ja'))
  }

  function buildNode(item: ThemeItem, depth: number): { node: ThemeTreeNode; scrapIds: Set<string> } {
    const childrenItems = byParent.get(item.id) ?? []
    const combinedScraps = new Set(directScrapSets.get(item.id) ?? [])
    const childNodes: ThemeTreeNode[] = []

    for (const child of childrenItems) {
      const built = buildNode(child, depth + 1)
      childNodes.push(built.node)
      for (const sid of built.scrapIds) {
        combinedScraps.add(sid)
      }
    }

    return {
      node: {
        ...item,
        depth,
        children: childNodes,
        directCount: directScrapSets.get(item.id)?.size ?? 0,
        totalCount: combinedScraps.size,
      },
      scrapIds: combinedScraps,
    }
  }

  const roots = byParent.get(null) ?? []
  return roots.map((root) => buildNode(root, 0).node)
}

export function getDescendantThemeIds(themes: ThemeItem[], rootId: string): Set<string> {
  const result = new Set<string>([rootId])
  let added = true
  while (added) {
    added = false
    for (const t of themes) {
      if (t.parentId && result.has(t.parentId) && !result.has(t.id)) {
        result.add(t.id)
        added = true
      }
    }
  }
  return result
}

export function getThemePathLabels(themes: ThemeItem[], themeId: string): string[] {
  const map = new Map(themes.map((t) => [t.id, t]))
  const parts: string[] = []
  let current = map.get(themeId)
  const visited = new Set<string>()
  while (current && !visited.has(current.id)) {
    visited.add(current.id)
    parts.unshift(current.name)
    current = current.parentId ? map.get(current.parentId) : undefined
  }
  return parts
}
