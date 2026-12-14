/**
 * 任意の SVG 文字列を、CSS の color プロパティで色変更可能な
 * currentColor ベースのインライン SVG 文字列へ正規化する。
 */
export function normalizeSvgToCurrentColor(rawSvg: string): string {
  const trimmed = rawSvg.trim()
  if (!trimmed) return ''

  if (typeof DOMParser === 'undefined') {
    return trimmed
  }

  try {
    const parser = new DOMParser()
    const doc = parser.parseFromString(trimmed, 'image/svg+xml')
    const svg = doc.documentElement
    if (!svg || svg.nodeName.toLowerCase() !== 'svg') {
      return trimmed
    }

    // viewBox がない場合は width/height から補完
    if (!svg.getAttribute('viewBox')) {
      const w = parseFloat(svg.getAttribute('width') || '100') || 100
      const h = parseFloat(svg.getAttribute('height') || '100') || 100
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`)
    }

    svg.removeAttribute('width')
    svg.removeAttribute('height')
    svg.setAttribute('style', 'width:100%;height:100%;display:block;')

    let hasPaint = false
    const allElements = [svg, ...Array.from(svg.querySelectorAll('*'))]
    for (const el of allElements) {
      const fill = el.getAttribute('fill')
      if (fill && !/^(none|transparent|url\()/i.test(fill.trim())) {
        el.setAttribute('fill', 'currentColor')
        hasPaint = true
      }

      const stroke = el.getAttribute('stroke')
      if (stroke && !/^(none|transparent|url\()/i.test(stroke.trim())) {
        el.setAttribute('stroke', 'currentColor')
        hasPaint = true
      }

      const styleAttr = el.getAttribute('style')
      if (styleAttr && el !== svg) {
        const nextStyle = styleAttr
          .replace(/fill\s*:\s*(?!none|transparent|url\()[^;]+/gi, 'fill:currentColor')
          .replace(/stroke\s*:\s*(?!none|transparent|url\()[^;]+/gi, 'stroke:currentColor')
        el.setAttribute('style', nextStyle)
      }
    }

    if (!hasPaint && !svg.getAttribute('fill')) {
      svg.setAttribute('fill', 'currentColor')
    }

    return new XMLSerializer().serializeToString(svg)
  } catch {
    return trimmed
  }
}
