import type { SourceOrigin } from '../types/scrapbook'

export function getWebSourceLabel(origin: SourceOrigin): string {
  const title = origin.webTitle?.trim()
  let site = origin.webSiteName?.trim()
  if (!site && origin.webUrl) {
    try {
      site = new URL(origin.webUrl).hostname
    } catch {
      // An invalid or incomplete URL has no hostname to display.
    }
  }
  return [title, site].filter(Boolean).join(' | ')
}
