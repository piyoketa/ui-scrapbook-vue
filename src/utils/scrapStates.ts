import type { AnnotationItem, ScrapItem, ScrapStateItem } from '../types/scrapbook'

/**
 * Returns the list of states for a scrap, falling back to a single default state
 * built from the top-level `crop` and `annotations` for backward compatibility.
 */
export function getScrapStates(scrap: ScrapItem): ScrapStateItem[] {
  if (scrap.states && scrap.states.length > 0) {
    return scrap.states
  }
  return [
    {
      id: 'default',
      label: '基本',
      sourceId: scrap.sourceId,
      crop: scrap.crop,
      annotations: scrap.annotations,
    },
  ]
}

/**
 * Returns all annotations across all states of a scrap.
 */
export function getAllScrapAnnotations(scrap: ScrapItem): AnnotationItem[] {
  if (scrap.states && scrap.states.length > 0) {
    return scrap.states.flatMap((s) => s.annotations)
  }
  return scrap.annotations
}

/**
 * Returns unique theme IDs referenced by the scrap's elementIds or any state's annotations.
 */
export function getAllScrapThemeIds(scrap: ScrapItem): string[] {
  const set = new Set<string>(scrap.elementIds ?? [])
  for (const ann of getAllScrapAnnotations(scrap)) {
    for (const tid of ann.themeIds) {
      set.add(tid)
    }
  }
  return Array.from(set)
}
