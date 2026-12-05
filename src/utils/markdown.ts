import type { ThemeItem } from '../types/scrapbook'

export type InlineSegment =
  | { type: 'text'; text: string }
  | { type: 'bold'; text: string }
  | { type: 'code'; text: string }
  | { type: 'themeLink'; label: string; themeId: string | null; raw: string }

export type MarkdownBlock =
  | { type: 'heading'; level: 1 | 2 | 3; segments: InlineSegment[] }
  | { type: 'listItem'; indent: number; segments: InlineSegment[] }
  | { type: 'quote'; segments: InlineSegment[] }
  | { type: 'paragraph'; segments: InlineSegment[] }
  | { type: 'spacer' }

function resolveTheme(target: string, themes: ThemeItem[]): ThemeItem | undefined {
  const trimmed = target.trim()
  return (
    themes.find((t) => t.id === trimmed) ??
    themes.find((t) => t.name === trimmed) ??
    themes.find((t) => t.name.toLowerCase() === trimmed.toLowerCase())
  )
}

export function parseInlineMarkdown(line: string, themes: ThemeItem[]): InlineSegment[] {
  const segments: InlineSegment[] = []
  // Matches: [[id|label]], [[name]], [label](#theme:id), **bold**, `code`
  const tokenRe =
    /\[\[([^\]]+)\]\]|\[([^\]]+)\]\(#theme:([^)]+)\)|\*\*([^*]+)\*\*|`([^`]+)`/g

  let lastIdx = 0
  let match: RegExpExecArray | null
  while ((match = tokenRe.exec(line)) !== null) {
    if (match.index > lastIdx) {
      segments.push({ type: 'text', text: line.slice(lastIdx, match.index) })
    }

    if (match[1] !== undefined) {
      // [[...]]
      const inner = match[1]
      const pipeIdx = inner.indexOf('|')
      const target = pipeIdx >= 0 ? inner.slice(0, pipeIdx) : inner
      const explicitLabel = pipeIdx >= 0 ? inner.slice(pipeIdx + 1).trim() : null
      const found = resolveTheme(target, themes)
      segments.push({
        type: 'themeLink',
        label: explicitLabel || found?.name || target.trim(),
        themeId: found?.id ?? null,
        raw: target.trim(),
      })
    } else if (match[2] !== undefined && match[3] !== undefined) {
      // [label](#theme:id)
      const label = match[2]
      const target = match[3]
      const found = resolveTheme(target, themes)
      segments.push({
        type: 'themeLink',
        label,
        themeId: found?.id ?? null,
        raw: target.trim(),
      })
    } else if (match[4] !== undefined) {
      segments.push({ type: 'bold', text: match[4] })
    } else if (match[5] !== undefined) {
      segments.push({ type: 'code', text: match[5] })
    }

    lastIdx = match.index + match[0].length
  }

  if (lastIdx < line.length) {
    segments.push({ type: 'text', text: line.slice(lastIdx) })
  }

  return segments
}

export function parseMarkdownBlocks(source: string, themes: ThemeItem[]): MarkdownBlock[] {
  const lines = source.replace(/\r\n/g, '\n').split('\n')
  const blocks: MarkdownBlock[] = []

  for (const line of lines) {
    if (!line.trim()) {
      blocks.push({ type: 'spacer' })
      continue
    }

    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(line)
    if (headingMatch) {
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length as 1 | 2 | 3,
        segments: parseInlineMarkdown(headingMatch[2], themes),
      })
      continue
    }

    const listMatch = /^(\s*)[-*]\s+(.+)$/.exec(line)
    if (listMatch) {
      const indent = Math.floor(listMatch[1].length / 2)
      blocks.push({
        type: 'listItem',
        indent,
        segments: parseInlineMarkdown(listMatch[2], themes),
      })
      continue
    }

    const quoteMatch = /^>\s*(.+)$/.exec(line)
    if (quoteMatch) {
      blocks.push({
        type: 'quote',
        segments: parseInlineMarkdown(quoteMatch[1], themes),
      })
      continue
    }

    blocks.push({
      type: 'paragraph',
      segments: parseInlineMarkdown(line, themes),
    })
  }

  return blocks
}
