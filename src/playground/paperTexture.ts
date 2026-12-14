/**
 * UiMaker (src/render/texture.ts) 準拠の紙ノイズ SVG 生成。
 * 細粒と低周波ムラの 2 つの feTurbulence を合成し、チャンネルごとの振幅で紙面を作る。
 */

const GRAIN_LAYER_STD = 15.85
const MOTTLE_LAYER_STD = 17.69
const QUANTIZE_CORRECTION = 0.0018

export interface PaperTextureOptions {
  baseColor: string
  tile: number
  grainStd: number
  grainWeight: number
  grainScaleX: number
  mottleScaleX: number
  seed: number
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const normalized = hex.replace('#', '').trim()
  const full =
    normalized.length === 3
      ? normalized
          .split('')
          .map((c) => c + c)
          .join('')
      : normalized.padEnd(6, '0').slice(0, 6)
  const value = Number.parseInt(full, 16)
  return {
    r: (value >> 16) & 0xff,
    g: (value >> 8) & 0xff,
    b: value & 0xff,
  }
}

const round = (value: number, digits = 4): string => {
  const factor = 10 ** digits
  return String(Math.round(value * factor) / factor)
}

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value))

export function buildPaperTextureSvg(options: PaperTextureOptions): string {
  const tile = Math.max(32, options.tile)
  const wGrain = clamp01(options.grainWeight)
  const wMottle = 1 - wGrain
  const grayStd = Math.max(0.001, Math.hypot(wGrain * GRAIN_LAYER_STD, wMottle * MOTTLE_LAYER_STD))
  const base = hexToRgb(options.baseColor)
  const target = {
    r: options.grainStd,
    g: options.grainStd * 2.2,
    b: options.grainStd * 3.7,
  }

  const slope = {
    r: target.r / grayStd,
    g: target.g / grayStd,
    b: target.b / grayStd,
  }
  const intercept = (channel: number, channelSlope: number): number =>
    clamp01(channel / 255 - channelSlope * 0.5 + QUANTIZE_CORRECTION)

  const fineFrequency = `${round(options.grainScaleX)} ${round(options.grainScaleX * 1.8)}`
  const mottleFrequency = `${round(options.mottleScaleX)} ${round(options.mottleScaleX * 1.4)}`

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${tile}" height="${tile}" viewBox="0 0 ${tile} ${tile}">` +
    '<filter id="paper" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' +
    `<feTurbulence type="fractalNoise" baseFrequency="${mottleFrequency}" numOctaves="4" seed="${options.seed}" stitchTiles="stitch" result="mottle"/>` +
    `<feTurbulence type="fractalNoise" baseFrequency="${fineFrequency}" numOctaves="2" seed="${options.seed + 5}" stitchTiles="stitch" result="fine"/>` +
    `<feComposite in="fine" in2="mottle" operator="arithmetic" k1="0" k2="${round(wGrain)}" k3="${round(wMottle)}" k4="0" result="mixed"/>` +
    '<feColorMatrix in="mixed" type="matrix" values="' +
    '0.3333 0.3333 0.3333 0 0 0.3333 0.3333 0.3333 0 0 0.3333 0.3333 0.3333 0 0 0 0 0 0 1" result="gray"/>' +
    '<feComponentTransfer in="gray">' +
    `<feFuncR type="linear" slope="${round(slope.r)}" intercept="${round(intercept(base.r, slope.r))}"/>` +
    `<feFuncG type="linear" slope="${round(slope.g)}" intercept="${round(intercept(base.g, slope.g))}"/>` +
    `<feFuncB type="linear" slope="${round(slope.b)}" intercept="${round(intercept(base.b, slope.b))}"/>` +
    '</feComponentTransfer>' +
    '</filter>' +
    `<rect width="${tile}" height="${tile}" filter="url(#paper)"/>` +
    '</svg>'
  )
}

export function buildPaperTextureDataUri(options: PaperTextureOptions): string {
  return `data:image/svg+xml,${encodeURIComponent(buildPaperTextureSvg(options))}`
}
