/**
 * 切り抜き画像から代表色（外周・面・文字・影など）を自動抽出するユーティリティ。
 */

function toHex(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, '0')
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

export async function extractImagePalette(imageUrl: string, maxColors = 8): Promise<string[]> {
  if (typeof document === 'undefined' || !imageUrl) return []

  const img = new Image()
  img.crossOrigin = 'anonymous'

  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve()
    img.onerror = () => reject(new Error('Failed to load image'))
    img.src = imageUrl
  }).catch(() => undefined)

  if (!img.naturalWidth || !img.naturalHeight) return []

  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return []

  ctx.drawImage(img, 0, 0, size, size)
  const data = ctx.getImageData(0, 0, size, size).data

  // 12単位で量子化してバケット集計
  const buckets = new Map<string, { r: number; g: number; b: number; count: number }>()
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3] ?? 0
    if (a < 180) continue
    const r = data[i] ?? 0
    const g = data[i + 1] ?? 0
    const b = data[i + 2] ?? 0
    const kr = Math.round(r / 14) * 14
    const kg = Math.round(g / 14) * 14
    const kb = Math.round(b / 14) * 14
    const key = `${kr},${kg},${kb}`
    const existing = buckets.get(key)
    if (existing) {
      existing.r += r
      existing.g += g
      existing.b += b
      existing.count += 1
    } else {
      buckets.set(key, { r, g, b, count: 1 })
    }
  }

  const sorted = Array.from(buckets.values())
    .map((b) => ({
      r: b.r / b.count,
      g: b.g / b.count,
      b: b.b / b.count,
      count: b.count,
    }))
    .sort((a, b) => b.count - a.count)

  // 似た色を間引きながら代表色を選出
  const picked: { r: number; g: number; b: number }[] = []
  for (const cand of sorted) {
    const tooClose = picked.some((p) => {
      const dr = p.r - cand.r
      const dg = p.g - cand.g
      const db = p.b - cand.b
      return Math.sqrt(dr * dr + dg * dg + db * db) < 30
    })
    if (!tooClose) {
      picked.push(cand)
      if (picked.length >= maxColors) break
    }
  }

  return picked.map((p) => rgbToHex(p.r, p.g, p.b))
}
