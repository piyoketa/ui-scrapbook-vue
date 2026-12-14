import type { ButtonSpec, CornerStyle, GradientDirection } from './buttonSpec'
import { buildPaperTextureDataUri } from './paperTexture'

function gradientCoords(dir: GradientDirection): string {
  if (dir === 'horizontal') return 'x1="0" y1="0" x2="1" y2="0"'
  if (dir === 'diagonal') return 'x1="0" y1="0" x2="1" y2="1"'
  return 'x1="0" y1="0" x2="0" y2="1"'
}

function cornerPoints(
  corner: 'tl' | 'tr' | 'br' | 'bl',
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  c: number,
  style: CornerStyle,
): string {
  if (c <= 0.5) {
    if (corner === 'tl') return `M ${x0} ${y0}`
    if (corner === 'tr') return `L ${x1} ${y0}`
    if (corner === 'br') return `L ${x1} ${y1}`
    return `L ${x0} ${y1}`
  }

  const s1 = c * 0.45
  const s2 = c * 0.55

  if (corner === 'tl') {
    if (style === 'round') return `M ${x0} ${y0 + c} A ${c} ${c} 0 0 1 ${x0 + c} ${y0}`
    if (style === 'chamfer') return `M ${x0} ${y0 + c} L ${x0 + c} ${y0}`
    if (style === 'notch') return `M ${x0} ${y0 + c} A ${c} ${c} 0 0 0 ${x0 + c} ${y0}`
    // step
    return `M ${x0} ${y0 + c} L ${x0 + s1} ${y0 + c} L ${x0 + s1} ${y0 + s1} L ${x0 + c} ${y0 + s1} L ${x0 + c} ${y0}`
  }

  if (corner === 'tr') {
    if (style === 'round') return `L ${x1 - c} ${y0} A ${c} ${c} 0 0 1 ${x1} ${y0 + c}`
    if (style === 'chamfer') return `L ${x1 - c} ${y0} L ${x1} ${y0 + c}`
    if (style === 'notch') return `L ${x1 - c} ${y0} A ${c} ${c} 0 0 0 ${x1} ${y0 + c}`
    return `L ${x1 - c} ${y0} L ${x1 - c} ${y0 + s1} L ${x1 - s1} ${y0 + s1} L ${x1 - s1} ${y0 + c} L ${x1} ${y0 + c}`
  }

  if (corner === 'br') {
    if (style === 'round') return `L ${x1} ${y1 - c} A ${c} ${c} 0 0 1 ${x1 - c} ${y1}`
    if (style === 'chamfer') return `L ${x1} ${y1 - c} L ${x1 - c} ${y1}`
    if (style === 'notch') return `L ${x1} ${y1 - c} A ${c} ${c} 0 0 0 ${x1 - c} ${y1}`
    return `L ${x1} ${y1 - c} L ${x1 - s2} ${y1 - c} L ${x1 - s2} ${y1 - s1} L ${x1 - c} ${y1 - s1} L ${x1 - c} ${y1}`
  }

  // bl
  if (style === 'round') return `L ${x0 + c} ${y1} A ${c} ${c} 0 0 1 ${x0} ${y1 - c}`
  if (style === 'chamfer') return `L ${x0 + c} ${y1} L ${x0} ${y1 - c}`
  if (style === 'notch') return `L ${x0 + c} ${y1} A ${c} ${c} 0 0 0 ${x0} ${y1 - c}`
  return `L ${x0 + c} ${y1} L ${x0 + c} ${y1 - s1} L ${x0 + s1} ${y1 - s1} L ${x0 + s1} ${y1 - c} L ${x0} ${y1 - c}`
}

export function buildButtonOutlinePath(
  w: number,
  h: number,
  inset: number,
  spec: ButtonSpec,
  includeTail = true,
): string {
  const x0 = inset
  const y0 = inset
  const x1 = w - inset
  const y1 = h - inset
  const maxC = Math.min((x1 - x0) / 2, (y1 - y0) / 2)
  const cMain = Math.max(0, Math.min(maxC, spec.cornerSize - inset * 0.4))
  const cAlt = Math.max(0, Math.min(maxC, spec.cornerSizeAlt - inset * 0.4))

  let cTl = cMain
  let cTr = cMain
  let cBr = cMain
  let cBl = cMain

  if (spec.cornerPattern === 'diag-tl-br') {
    cTr = cAlt
    cBl = cAlt
  } else if (spec.cornerPattern === 'diag-tr-bl') {
    cTl = cAlt
    cBr = cAlt
  } else if (spec.cornerPattern === 'top-only') {
    cBr = cAlt
    cBl = cAlt
  }

  const cx = w / 2
  const cy = h / 2
  const nr = Math.max(4, Math.min((y1 - y0) / 3.2, spec.edgeNotchRadius - inset * 0.35))

  const segs: string[] = []

  // Top-left corner
  segs.push(cornerPoints('tl', x0, y0, x1, y1, cTl, spec.cornerStyle))

  // Top edge
  if (spec.edgeNotch === 'all' && x1 - x0 > nr * 4) {
    segs.push(`L ${cx - nr} ${y0} A ${nr} ${nr} 0 0 0 ${cx + nr} ${y0}`)
  } else if (includeTail && spec.edgeDiamond && inset === 0) {
    const d = 8
    segs.push(`L ${cx - d} ${y0} L ${cx} ${y0 - d * 0.85} L ${cx + d} ${y0}`)
  }

  // Top-right corner
  segs.push(cornerPoints('tr', x0, y0, x1, y1, cTr, spec.cornerStyle))

  // Right edge
  if (
    (spec.edgeNotch === 'lr' || spec.edgeNotch === 'all' || spec.edgeNotch === 'asymmetric') &&
    y1 - y0 > nr * 3
  ) {
    segs.push(`L ${x1} ${cy - nr} A ${nr} ${nr} 0 0 0 ${x1} ${cy + nr}`)
  }

  // Bottom-right corner
  segs.push(cornerPoints('br', x0, y0, x1, y1, cBr, spec.cornerStyle))

  // Bottom edge (right to left)
  if (includeTail && spec.tail === 'bottom-triangle' && inset < 2) {
    const ts = Math.max(6, spec.tailSize - inset)
    segs.push(`L ${cx + ts * 0.9} ${y1} L ${cx} ${y1 + ts} L ${cx - ts * 0.9} ${y1}`)
  } else if (includeTail && spec.tail === 'bottom-diamond' && inset < 2) {
    const ts = Math.max(6, spec.tailSize - inset)
    segs.push(`L ${cx + ts} ${y1} L ${cx} ${y1 + ts * 0.9} L ${cx - ts} ${y1}`)
  } else if (spec.edgeNotch === 'all' && x1 - x0 > nr * 4) {
    segs.push(`L ${cx + nr} ${y1} A ${nr} ${nr} 0 0 0 ${cx - nr} ${y1}`)
  } else if (includeTail && spec.edgeDiamond && inset === 0) {
    const d = 8
    segs.push(`L ${cx + d} ${y1} L ${cx} ${y1 + d * 0.85} L ${cx - d} ${y1}`)
  }

  // Bottom-left corner
  segs.push(cornerPoints('bl', x0, y0, x1, y1, cBl, spec.cornerStyle))

  // Left edge (bottom to top)
  if (spec.edgeNotch === 'asymmetric' && y1 - y0 > nr * 5.2) {
    const yBottom = cy + nr * 1.45
    const yTop = cy - nr * 1.45
    const rSmall = nr * 0.78
    segs.push(`L ${x0} ${yBottom + rSmall} A ${rSmall} ${rSmall} 0 0 0 ${x0} ${yBottom - rSmall}`)
    segs.push(`L ${x0} ${yTop + rSmall} A ${rSmall} ${rSmall} 0 0 0 ${x0} ${yTop - rSmall}`)
  } else if ((spec.edgeNotch === 'lr' || spec.edgeNotch === 'all') && y1 - y0 > nr * 3) {
    segs.push(`L ${x0} ${cy + nr} A ${nr} ${nr} 0 0 0 ${x0} ${cy - nr}`)
  }

  segs.push('Z')
  return segs.join(' ')
}

function buildOrnamentSvg(spec: ButtonSpec, w: number, h: number): string {
  if (spec.cornerOrnament === 'none') return ''

  const s = spec.ornamentSize
  const off = spec.ornamentOffset
  const col = spec.ornamentColor
  const stroke = spec.outerColor

  let symbol = ''
  if (spec.cornerOrnament === 'arabesque') {
    // 優美な唐草コーナーオーナメント（0..40 座標系）
    symbol =
      `<path d="M2 28 C2 10 10 2 28 2 C21 4 17 9 18 14 C19 19 25 20 28 16 C31 12 27 8 23 10 C19 12 22 16 25 14" fill="none" stroke="${col}" stroke-width="3.2" stroke-linecap="round"/>` +
      `<path d="M6 34 C4 20 12 10 26 8 C19 12 13 20 12 28 C11 22 7 20 4 23" fill="none" stroke="${stroke}" stroke-width="1.6" stroke-linecap="round"/>` +
      `<circle cx="7" cy="7" r="3.2" fill="${col}" stroke="${stroke}" stroke-width="1.2"/>`
  } else if (spec.cornerOrnament === 'arrow') {
    // 角矢印・槍先記号
    symbol =
      `<path d="M2 20 L2 2 L20 2 L14 7 L7 7 L7 14 Z" fill="${col}" stroke="${stroke}" stroke-width="1.2" stroke-linejoin="round"/>` +
      `<path d="M6 6 L16 16 M16 16 L11 16 M16 16 L16 11" fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
  } else if (spec.cornerOrnament === 'rivet') {
    // 鋲
    symbol =
      `<circle cx="10" cy="10" r="4.5" fill="${col}" stroke="${stroke}" stroke-width="1.4"/>` +
      `<circle cx="8.8" cy="8.8" r="1.4" fill="#ffffff" fill-opacity="0.65"/>`
  } else if (spec.cornerOrnament === 'bracket') {
    // 四隅の金属L字コーナー金具＋角ダイヤ鋲
    symbol =
      `<path d="M 0 34 L 0 0 L 34 0 L 34 5 L 25 8 L 13 8 L 8 13 L 8 25 L 5 34 Z" fill="${col}" stroke="${stroke}" stroke-width="2" stroke-linejoin="miter"/>` +
      `<path d="M 2 30 L 2 2 L 30 2 L 26 5 L 12 5 L 5 12 L 5 26 Z" fill="#ffffff" fill-opacity="0.2"/>` +
      `<polygon points="7,2 12,7 7,12 2,7" fill="#9a96a3" stroke="${stroke}" stroke-width="1.5"/>`
  }

  const baseScale = s / 40
  const corners = [
    { tx: -off, ty: -off, sx: baseScale, sy: baseScale },
    { tx: w + off, ty: -off, sx: -baseScale, sy: baseScale },
    { tx: w + off, ty: h + off, sx: -baseScale, sy: -baseScale },
    { tx: -off, ty: h + off, sx: baseScale, sy: -baseScale },
  ]

  return corners
    .map(
      (c) =>
        `<g transform="translate(${c.tx} ${c.ty}) scale(${c.sx} ${c.sy})">${symbol}</g>`,
    )
    .join('')
}

export interface RenderedButtonSvg {
  svgMarkup: string
  dataUri: string
  pad: number
  viewBox: string
  totalWidth: number
  totalHeight: number
  isPixelated: boolean
}

export function renderButtonSvg(rawSpec: ButtonSpec, idPrefix = 'btn'): RenderedButtonSvg {
  const px = rawSpec.pixelSize > 1 ? Math.round(rawSpec.pixelSize) : 1
  const spec: ButtonSpec =
    px > 1
      ? {
          ...rawSpec,
          width: Math.max(16, Math.round(rawSpec.width / px)),
          height: Math.max(8, Math.round(rawSpec.height / px)),
          cornerSize: rawSpec.cornerSize / px,
          cornerSizeAlt: rawSpec.cornerSizeAlt / px,
          edgeNotchRadius: rawSpec.edgeNotchRadius / px,
          tailSize: rawSpec.tailSize / px,
          outerWidth: rawSpec.outerWidth > 0 ? Math.max(0.8, rawSpec.outerWidth / px) : 0,
          outerBottomExtra: rawSpec.outerBottomExtra / px,
          innerWidth: rawSpec.innerWidth > 0 ? Math.max(0.8, rawSpec.innerWidth / px) : 0,
          innerOffset: rawSpec.innerOffset / px,
          ornamentSize: rawSpec.ornamentSize / px,
          ornamentOffset: rawSpec.ornamentOffset / px,
          shadowHeight: rawSpec.shadowHeight / px,
          shadowBlur: rawSpec.shadowBlur / px,
          textureScale: Math.max(4, rawSpec.textureScale / px),
          pixelSize: 0,
        }
      : rawSpec

  const w = spec.width
  const h = spec.height
  const pad = Math.max(
    px > 1 ? 6 : 24,
    spec.tail !== 'none' ? spec.tailSize + 6 : 6,
    spec.cornerOrnament !== 'none' ? spec.ornamentSize + spec.ornamentOffset + 4 : 6,
    spec.shadowHeight + spec.shadowBlur + 6,
  )

  const outerPath = buildButtonOutlinePath(w, h, 0, spec, true)
  const innerPath =
    spec.innerWidth > 0 && spec.innerOffset > 0
      ? buildButtonOutlinePath(w, h, spec.innerOffset, spec, false)
      : ''

  const defs: string[] = []
  const layers: string[] = []

  // Fill definition
  let fillAttr = spec.bgColor
  if (spec.fillMode === 'gradient') {
    const midStop = spec.bgColor3
      ? `<stop offset="48%" stop-color="${spec.bgColor3}" stop-opacity="${spec.bgOpacity}"/>`
      : ''
    defs.push(
      `<linearGradient id="${idPrefix}-bg" ${gradientCoords(spec.gradientDirection)}>` +
        `<stop offset="0%" stop-color="${spec.bgColor}" stop-opacity="${spec.bgOpacity}"/>` +
        midStop +
        `<stop offset="100%" stop-color="${spec.bgColor2}" stop-opacity="${spec.bgOpacity}"/>` +
        `</linearGradient>`,
    )
    fillAttr = `url(#${idPrefix}-bg)`
  } else if (spec.fillMode === 'fade-x') {
    defs.push(
      `<linearGradient id="${idPrefix}-bg" x1="0" y1="0" x2="1" y2="0">` +
        `<stop offset="0%" stop-color="${spec.bgColor}" stop-opacity="0"/>` +
        `<stop offset="18%" stop-color="${spec.bgColor}" stop-opacity="${spec.bgOpacity}"/>` +
        `<stop offset="82%" stop-color="${spec.bgColor}" stop-opacity="${spec.bgOpacity}"/>` +
        `<stop offset="100%" stop-color="${spec.bgColor}" stop-opacity="0"/>` +
        `</linearGradient>`,
    )
    fillAttr = `url(#${idPrefix}-bg)`
  } else if (spec.fillMode === 'fade-y') {
    defs.push(
      `<linearGradient id="${idPrefix}-bg" x1="0" y1="0" x2="0" y2="1">` +
        `<stop offset="0%" stop-color="${spec.bgColor}" stop-opacity="${spec.bgOpacity}"/>` +
        `<stop offset="100%" stop-color="${spec.bgColor}" stop-opacity="0.1"/>` +
        `</linearGradient>`,
    )
    fillAttr = `url(#${idPrefix}-bg)`
  }

  // Clip path for interior overlays (bevel & texture)
  defs.push(`<clipPath id="${idPrefix}-clip"><path d="${outerPath}"/></clipPath>`)

  // Base fill
  if (spec.fillMode === 'twotone-curve') {
    layers.push(
      `<path d="${outerPath}" fill="${spec.bgColor2}" fill-opacity="${spec.bgOpacity}"/>`,
    )
    const curvePath = `M 0 0 H ${w} V ${h * 0.34} Q ${w * 0.48} ${h * 0.56} 0 ${h * 0.62} Z`
    layers.push(
      `<path d="${curvePath}" fill="${spec.bgColor}" fill-opacity="${spec.bgOpacity}" clip-path="url(#${idPrefix}-clip)"/>`,
    )
  } else {
    layers.push(
      `<path d="${outerPath}" fill="${fillAttr}" fill-opacity="${spec.fillMode === 'solid' ? spec.bgOpacity : 1}"/>`,
    )
  }

  // Texture overlay
  if (spec.texture === 'stripes') {
    defs.push(
      `<pattern id="${idPrefix}-tex" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">` +
        `<rect width="6" height="12" fill="#ffffff" fill-opacity="0.08"/>` +
        `</pattern>`,
    )
    layers.push(`<rect x="0" y="0" width="${w}" height="${h}" fill="url(#${idPrefix}-tex)" clip-path="url(#${idPrefix}-clip)"/>`)
  } else if (spec.texture === 'dots') {
    defs.push(
      `<pattern id="${idPrefix}-tex" width="10" height="10" patternUnits="userSpaceOnUse">` +
        `<circle cx="3" cy="3" r="1.2" fill="#000000" fill-opacity="0.08"/>` +
        `</pattern>`,
    )
    layers.push(`<rect x="0" y="0" width="${w}" height="${h}" fill="url(#${idPrefix}-tex)" clip-path="url(#${idPrefix}-clip)"/>`)
  } else if (spec.texture === 'paper') {
    const tile = Math.max(32, spec.paperTile)
    const paperUri = buildPaperTextureDataUri({
      baseColor: spec.bgColor,
      tile,
      grainStd: spec.paperGrainStd,
      grainWeight: spec.paperGrainWeight,
      grainScaleX: spec.paperGrainScaleX,
      mottleScaleX: spec.paperMottleScaleX,
      seed: spec.paperSeed,
    })
    const safeHref = paperUri.replace(/"/g, '&quot;')
    defs.push(
      `<pattern id="${idPrefix}-paper" width="${tile}" height="${tile}" patternUnits="userSpaceOnUse">` +
        `<image href="${safeHref}" width="${tile}" height="${tile}" preserveAspectRatio="none"/>` +
        `</pattern>`,
    )
    const blendStyle = spec.fillMode === 'solid' ? '' : ' style="mix-blend-mode:multiply"'
    layers.push(
      `<rect x="0" y="0" width="${w}" height="${h}" fill="url(#${idPrefix}-paper)" fill-opacity="${spec.bgOpacity}"${blendStyle} clip-path="url(#${idPrefix}-clip)"/>`,
    )
  } else if (spec.texture === 'image' && spec.textureImage) {
    const tile = Math.max(12, spec.textureScale)
    const safeHref = spec.textureImage.replace(/"/g, '&quot;')
    defs.push(
      `<pattern id="${idPrefix}-tex" width="${tile}" height="${tile}" patternUnits="userSpaceOnUse">` +
        `<image href="${safeHref}" width="${tile}" height="${tile}" preserveAspectRatio="xMidYMid slice"/>` +
        `</pattern>`,
    )
    layers.push(
      `<rect x="0" y="0" width="${w}" height="${h}" fill="url(#${idPrefix}-tex)" fill-opacity="${spec.textureOpacity}" style="mix-blend-mode:${spec.textureBlend}" clip-path="url(#${idPrefix}-clip)"/>`,
    )
  }

  // Bevel lighting (上端ハイライト・下端シャドウ)
  if (spec.bevelLighting) {
    defs.push(
      `<linearGradient id="${idPrefix}-bevel" x1="0" y1="0" x2="0" y2="1">` +
        `<stop offset="0%" stop-color="#ffffff" stop-opacity="0.38"/>` +
        `<stop offset="22%" stop-color="#ffffff" stop-opacity="0"/>` +
        `<stop offset="78%" stop-color="#000000" stop-opacity="0"/>` +
        `<stop offset="100%" stop-color="#000000" stop-opacity="0.22"/>` +
        `</linearGradient>`,
    )
    layers.push(
      `<path d="${outerPath}" fill="url(#${idPrefix}-bevel)" clip-path="url(#${idPrefix}-clip)"/>`,
    )
  }

  // Radial Pearl Highlight (中央〜上部の柔らかいパール光沢)
  if (spec.radialHighlight) {
    defs.push(
      `<radialGradient id="${idPrefix}-rad" cx="46%" cy="32%" r="62%">` +
        `<stop offset="0%" stop-color="#ffffff" stop-opacity="0.55"/>` +
        `<stop offset="55%" stop-color="#ffffff" stop-opacity="0.16"/>` +
        `<stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>` +
        `</radialGradient>`,
    )
    layers.push(
      `<path d="${outerPath}" fill="url(#${idPrefix}-rad)" clip-path="url(#${idPrefix}-clip)"/>`,
    )
  }

  // Inner Glow (ゼリー風の内側全周ハイライト)
  if (spec.innerGlow) {
    defs.push(
      `<filter id="${idPrefix}-iglow" x="-20%" y="-20%" width="140%" height="140%">` +
        `<feGaussianBlur stdDeviation="4.5"/>` +
        `</filter>`,
    )
    layers.push(
      `<path d="${outerPath}" fill="none" stroke="#ffffff" stroke-opacity="0.72" stroke-width="14" filter="url(#${idPrefix}-iglow)" clip-path="url(#${idPrefix}-clip)"/>`,
    )
  }

  // Gloss Highlight (左上または右上の弧状ツヤ点)
  if (spec.glossHighlight) {
    const off = Math.max(8, spec.innerOffset + spec.outerWidth + 3)
    const r = Math.max(7, Math.min(22, spec.cornerSize * 0.52))
    if (spec.glossPosition === 'tr') {
      const gx0 = w - off - r * 0.78
      const gy0 = off
      const gx1 = w - off
      const gy1 = off + r * 0.65
      const qx = w - off - r * 0.15
      const qy = off + r * 0.1
      layers.push(
        `<path d="M ${gx0} ${gy0} Q ${qx} ${qy} ${gx1} ${gy1}" fill="none" stroke="#ffffff" stroke-opacity="0.82" stroke-width="5.5" stroke-linecap="round" clip-path="url(#${idPrefix}-clip)"/>`,
      )
    } else {
      const gx0 = off
      const gy0 = off + r * 0.72
      const gx1 = off + r * 0.78
      const gy1 = off
      const qx = off + r * 0.15
      const qy = off + r * 0.12
      layers.push(
        `<path d="M ${gx0} ${gy0} Q ${qx} ${qy} ${gx1} ${gy1}" fill="none" stroke="#ffffff" stroke-opacity="0.78" stroke-width="6.5" stroke-linecap="round" clip-path="url(#${idPrefix}-clip)"/>`,
      )
    }
  }

  // Bottom Rim (下辺に向かって太くなる立体リム)
  if (spec.outerBottomExtra > 0) {
    const rimColor = spec.outerColor2 || spec.outerColor
    defs.push(
      `<mask id="${idPrefix}-rim-mask">` +
        `<rect x="0" y="0" width="${w}" height="${h}" fill="#ffffff"/>` +
        `<path d="${outerPath}" transform="translate(0 ${-spec.outerBottomExtra})" fill="#000000"/>` +
        `</mask>`,
    )
    layers.push(
      `<path d="${outerPath}" fill="${rimColor}" mask="url(#${idPrefix}-rim-mask)" clip-path="url(#${idPrefix}-clip)"/>`,
    )
  }

  // Inner frame
  if (innerPath && spec.innerWidth > 0) {
    if (spec.innerColor2) {
      defs.push(
        `<linearGradient id="${idPrefix}-inner-stroke" ${gradientCoords(spec.innerGradientDirection)}>` +
          `<stop offset="0%" stop-color="${spec.innerColor}"/>` +
          `<stop offset="100%" stop-color="${spec.innerColor2}"/>` +
          `</linearGradient>`,
      )
      layers.push(
        `<path d="${innerPath}" fill="none" stroke="url(#${idPrefix}-inner-stroke)" stroke-width="${spec.innerWidth}" stroke-linejoin="round"/>`,
      )
    } else {
      layers.push(
        `<path d="${innerPath}" fill="none" stroke="${spec.innerColor}" stroke-width="${spec.innerWidth}" stroke-linejoin="round"/>`,
      )
    }
  }

  // Outer frame
  if (spec.outerWidth > 0) {
    if (spec.fillMode === 'fade-x') {
      defs.push(
        `<linearGradient id="${idPrefix}-stroke" x1="0" y1="0" x2="1" y2="0">` +
          `<stop offset="0%" stop-color="${spec.outerColor}" stop-opacity="0"/>` +
          `<stop offset="20%" stop-color="${spec.outerColor}" stop-opacity="1"/>` +
          `<stop offset="80%" stop-color="${spec.outerColor}" stop-opacity="1"/>` +
          `<stop offset="100%" stop-color="${spec.outerColor}" stop-opacity="0"/>` +
          `</linearGradient>`,
      )
      layers.push(
        `<path d="${outerPath}" fill="none" stroke="url(#${idPrefix}-stroke)" stroke-width="${spec.outerWidth}" stroke-linejoin="round"/>`,
      )
    } else if (spec.outerColor2) {
      defs.push(
        `<linearGradient id="${idPrefix}-stroke" ${gradientCoords(spec.outerGradientDirection)}>` +
          `<stop offset="0%" stop-color="${spec.outerColor}"/>` +
          `<stop offset="100%" stop-color="${spec.outerColor2}"/>` +
          `</linearGradient>`,
      )
      layers.push(
        `<path d="${outerPath}" fill="none" stroke="url(#${idPrefix}-stroke)" stroke-width="${spec.outerWidth}" stroke-linejoin="round"/>`,
      )
    } else {
      layers.push(
        `<path d="${outerPath}" fill="none" stroke="${spec.outerColor}" stroke-width="${spec.outerWidth}" stroke-linejoin="round"/>`,
      )
    }
  }

  // Edge diamond ornament
  if (spec.edgeDiamond) {
    const cx = w / 2
    const d = 6
    const col = spec.ornamentColor
    const stroke = spec.outerColor
    layers.push(
      `<polygon points="${cx},${-d * 1.4} ${cx + d},${0} ${cx},${d * 0.9} ${cx - d},${0}" fill="${col}" stroke="${stroke}" stroke-width="1.2"/>`,
    )
    layers.push(
      `<polygon points="${cx},${h - d * 0.9} ${cx + d},${h} ${cx},${h + d * 1.4} ${cx - d},${h}" fill="${col}" stroke="${stroke}" stroke-width="1.2"/>`,
    )
  }

  // Corner ornaments
  const ornamentMarkup = buildOrnamentSvg(spec, w, h)
  if (ornamentMarkup) {
    layers.push(ornamentMarkup)
  }

  const totalWidthSmall = w + pad * 2
  const totalHeightSmall = h + pad * 2
  const viewBox = `${-pad} ${-pad} ${totalWidthSmall} ${totalHeightSmall}`
  const crispAttr = px > 1 ? ' shape-rendering="crispEdges"' : ''

  const svgMarkup =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidthSmall}" height="${totalHeightSmall}" viewBox="${viewBox}"${crispAttr} style="overflow:visible">` +
    `<defs>${defs.join('')}</defs>` +
    layers.join('') +
    `</svg>`

  return {
    svgMarkup,
    dataUri: `data:image/svg+xml,${encodeURIComponent(svgMarkup)}`,
    pad: pad * px,
    viewBox,
    totalWidth: totalWidthSmall * px,
    totalHeight: totalHeightSmall * px,
    isPixelated: px > 1,
  }
}
