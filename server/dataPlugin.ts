import fs from 'node:fs'
import path from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin, ResolvedConfig } from 'vite'
import type {
  ArticleItem,
  GameItem,
  ScrapItem,
  ScrapbookBundle,
  SourceItem,
  ThemeItem,
} from '../src/types/scrapbook'

const MIME_MAP: Record<string, string> = {
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '')
  if (!cleaned) {
    throw new Error('Invalid id')
  }
  return cleaned
}

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }
}

function readJsonSafe<T>(filePath: string, fallback: T): T {
  if (!fs.existsSync(filePath)) return fallback
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as T
  } catch {
    return fallback
  }
}

function writeJsonPretty(filePath: string, data: unknown) {
  ensureDir(path.dirname(filePath))
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n', 'utf-8')
}

function decodeBase64DataUrl(dataUrl: string): { ext: string; buffer: Buffer } {
  const match = /^data:image\/([a-zA-Z0-9+.-]+);base64,(.+)$/.exec(dataUrl)
  if (!match) {
    throw new Error('Invalid image data URL')
  }
  const mimeSub = match[1].toLowerCase()
  const ext = mimeSub === 'jpeg' ? 'jpg' : mimeSub === 'svg+xml' ? 'svg' : mimeSub
  return {
    ext,
    buffer: Buffer.from(match[2], 'base64'),
  }
}

function readBodyJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    req.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)))
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf-8')
        resolve(text ? (JSON.parse(text) as Record<string, unknown>) : {})
      } catch (err) {
        reject(err)
      }
    })
    req.on('error', reject)
  })
}

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(payload))
}

function copyDirRecursive(srcDir: string, destDir: string) {
  if (!fs.existsSync(srcDir)) return
  ensureDir(destDir)
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name)
    const destPath = path.join(destDir, entry.name)
    if (entry.name === '.git') continue
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath)
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath)
    }
  }
}

export function buildBundleFromDisk(dataDir: string): ScrapbookBundle {
  ensureDir(dataDir)
  ensureDir(path.join(dataDir, 'sources'))
  ensureDir(path.join(dataDir, 'scraps'))
  ensureDir(path.join(dataDir, 'articles'))
  ensureDir(path.join(dataDir, 'elements'))

  const themesDoc = readJsonSafe<{ themes?: ThemeItem[] }>(path.join(dataDir, 'themes.json'), {
    themes: [],
  })
  const gamesDoc = readJsonSafe<{ games?: GameItem[] }>(path.join(dataDir, 'games.json'), {
    games: [],
  })
  const tagsDoc = readJsonSafe<{ tags?: string[] }>(path.join(dataDir, 'tags.json'), {
    tags: [],
  })

  const sourcesDir = path.join(dataDir, 'sources')
  const sources: SourceItem[] = []
  for (const entry of fs.readdirSync(sourcesDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const metaPath = path.join(sourcesDir, entry.name, 'source.json')
    if (!fs.existsSync(metaPath)) continue
    const item = readJsonSafe<SourceItem | null>(metaPath, null)
    if (item) sources.push(item)
  }
  sources.sort((a, b) => b.capturedAt.localeCompare(a.capturedAt))

  const scrapsDir = path.join(dataDir, 'scraps')
  const scraps: ScrapItem[] = []
  for (const entry of fs.readdirSync(scrapsDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const metaPath = path.join(scrapsDir, entry.name, 'meta.json')
    if (!fs.existsSync(metaPath)) continue
    const item = readJsonSafe<ScrapItem | null>(metaPath, null)
    if (item) scraps.push(item)
  }
  scraps.sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  const articlesDir = path.join(dataDir, 'articles')
  const articles: ArticleItem[] = []
  if (fs.existsSync(articlesDir)) {
    for (const entry of fs.readdirSync(articlesDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue
      const metaPath = path.join(articlesDir, entry.name, 'article.json')
      if (!fs.existsSync(metaPath)) continue
      const item = readJsonSafe<ArticleItem | null>(metaPath, null)
      if (item) articles.push(item)
    }
  }
  articles.sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  const elementsDir = path.join(dataDir, 'elements')
  const notes: Record<string, string> = {}
  if (fs.existsSync(elementsDir)) {
    for (const entry of fs.readdirSync(elementsDir, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith('.md')) continue
      const themeId = entry.name.slice(0, -3)
      notes[themeId] = fs.readFileSync(path.join(elementsDir, entry.name), 'utf-8')
    }
  }

  return {
    generatedAt: new Date().toISOString(),
    themes: themesDoc.themes ?? [],
    games: gamesDoc.games ?? [],
    tags: tagsDoc.tags ?? [],
    sources,
    scraps,
    articles,
    notes,
  }
}

export function rebuildIndexFile(dataDir: string): ScrapbookBundle {
  const bundle = buildBundleFromDisk(dataDir)
  writeJsonPretty(path.join(dataDir, 'index.json'), bundle)
  return bundle
}

export function scrapbookDataPlugin(): Plugin {
  let rootDir = process.cwd()
  let outDir = 'dist'

  return {
    name: 'scrapbook-data-plugin',

    configResolved(config: ResolvedConfig) {
      rootDir = config.root
      outDir = config.build.outDir
    },

    configureServer(server) {
      const dataDir = path.join(rootDir, 'data')
      rebuildIndexFile(dataDir)

      // Serve /data/* directly from disk with no-store during local development
      server.middlewares.use('/data', (req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          next()
          return
        }
        const urlPath = (req.url || '/').split('?')[0]
        const relPath = decodeURIComponent(urlPath).replace(/^\/+/, '')
        const resolved = path.resolve(dataDir, relPath)
        if (!resolved.startsWith(path.resolve(dataDir))) {
          res.statusCode = 403
          res.end('Forbidden')
          return
        }
        if (!fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
          res.statusCode = 404
          res.end('Not found')
          return
        }
        const ext = path.extname(resolved).toLowerCase()
        res.setHeader('Content-Type', MIME_MAP[ext] || 'application/octet-stream')
        res.setHeader('Cache-Control', 'no-store')
        fs.createReadStream(resolved).pipe(res)
      })

      // Local-only write/read API
      server.middlewares.use('/__api', async (req, res) => {
        const urlPath = (req.url || '/').split('?')[0]
        const method = (req.method || 'GET').toUpperCase()

        try {
          if (method === 'GET' && urlPath === '/health') {
            sendJson(res, 200, { ok: true, mode: 'local-edit' })
            return
          }

          if (method === 'GET' && urlPath === '/bundle') {
            const bundle = rebuildIndexFile(dataDir)
            sendJson(res, 200, bundle)
            return
          }

          if (method === 'PUT' && urlPath === '/themes') {
            const body = await readBodyJson(req)
            const themes = Array.isArray(body.themes) ? body.themes : []
            writeJsonPretty(path.join(dataDir, 'themes.json'), { themes })
            const bundle = rebuildIndexFile(dataDir)
            sendJson(res, 200, bundle)
            return
          }

          if (method === 'PUT' && urlPath === '/games') {
            const body = await readBodyJson(req)
            const games = Array.isArray(body.games) ? body.games : []
            writeJsonPretty(path.join(dataDir, 'games.json'), { games })
            const bundle = rebuildIndexFile(dataDir)
            sendJson(res, 200, bundle)
            return
          }

          // PUT /notes/:themeId
          if (method === 'PUT' && urlPath.startsWith('/notes/')) {
            const themeId = sanitizeId(urlPath.slice('/notes/'.length))
            const body = await readBodyJson(req)
            const content = typeof body.content === 'string' ? body.content : ''
            const elementsDir = path.join(dataDir, 'elements')
            ensureDir(elementsDir)
            fs.writeFileSync(path.join(elementsDir, `${themeId}.md`), content, 'utf-8')
            const bundle = rebuildIndexFile(dataDir)
            sendJson(res, 200, bundle)
            return
          }

          // POST /sources
          if (method === 'POST' && urlPath === '/sources') {
            const body = await readBodyJson(req)
            const source = body.source as SourceItem
            const id = sanitizeId(source.id)
            const sourceDir = path.join(dataDir, 'sources', id)
            ensureDir(sourceDir)

            if (typeof body.imageDataUrl === 'string' && body.imageDataUrl.length > 0) {
              const { ext, buffer } = decodeBase64DataUrl(body.imageDataUrl)
              const fileName = `image.${ext}`
              fs.writeFileSync(path.join(sourceDir, fileName), buffer)
              if (source.image) {
                source.image.file = fileName
              }
            }

            writeJsonPretty(path.join(sourceDir, 'source.json'), { ...source, id })
            const bundle = rebuildIndexFile(dataDir)
            sendJson(res, 201, { source: { ...source, id }, bundle })
            return
          }

          // PUT /sources/:id
          if (method === 'PUT' && urlPath.startsWith('/sources/')) {
            const id = sanitizeId(urlPath.slice('/sources/'.length))
            const body = await readBodyJson(req)
            const source = body.source as SourceItem
            const sourceDir = path.join(dataDir, 'sources', id)
            ensureDir(sourceDir)

            if (typeof body.imageDataUrl === 'string' && body.imageDataUrl.length > 0) {
              const { ext, buffer } = decodeBase64DataUrl(body.imageDataUrl)
              const fileName = `image.${ext}`
              fs.writeFileSync(path.join(sourceDir, fileName), buffer)
              if (source.image) {
                source.image.file = fileName
              }
            }

            const updated: SourceItem = {
              ...source,
              id,
              updatedAt: new Date().toISOString(),
            }
            writeJsonPretty(path.join(sourceDir, 'source.json'), updated)
            const bundle = rebuildIndexFile(dataDir)
            sendJson(res, 200, { source: updated, bundle })
            return
          }

          // POST /scraps
          if (method === 'POST' && urlPath === '/scraps') {
            const body = await readBodyJson(req)
            const scrap = body.scrap as ScrapItem
            const id = sanitizeId(scrap.id)
            const scrapDir = path.join(dataDir, 'scraps', id)
            ensureDir(scrapDir)

            if (typeof body.cropDataUrl === 'string' && body.cropDataUrl.length > 0) {
              const { ext, buffer } = decodeBase64DataUrl(body.cropDataUrl)
              const fileName = `crop.${ext}`
              fs.writeFileSync(path.join(scrapDir, fileName), buffer)
              scrap.crop.file = fileName
            }

            writeJsonPretty(path.join(scrapDir, 'meta.json'), { ...scrap, id })
            const bundle = rebuildIndexFile(dataDir)
            sendJson(res, 201, { scrap: { ...scrap, id }, bundle })
            return
          }

          // PUT /scraps/:id
          if (method === 'PUT' && urlPath.startsWith('/scraps/')) {
            const id = sanitizeId(urlPath.slice('/scraps/'.length))
            const body = await readBodyJson(req)
            const scrap = body.scrap as ScrapItem
            const scrapDir = path.join(dataDir, 'scraps', id)
            ensureDir(scrapDir)

            if (typeof body.cropDataUrl === 'string' && !scrap.states?.length) {
              const { ext, buffer } = decodeBase64DataUrl(body.cropDataUrl)
              const fileName = `crop.${ext}`
              fs.writeFileSync(path.join(scrapDir, fileName), buffer)
              scrap.crop.file = fileName
            }

            if (Array.isArray(body.stateCrops) && Array.isArray(scrap.states)) {
              for (const item of body.stateCrops as Array<{ stateId?: string; dataUrl?: string }>) {
                if (!item.stateId || !item.dataUrl) continue
                const targetState = scrap.states.find((s) => s.id === item.stateId)
                if (!targetState) continue
                const safeStateId = sanitizeId(item.stateId)
                const { ext, buffer } = decodeBase64DataUrl(item.dataUrl)
                const fileName = `crop-${safeStateId}.${ext}`
                fs.writeFileSync(path.join(scrapDir, fileName), buffer)
                targetState.crop.file = fileName
              }
              if (scrap.states[0]) {
                scrap.crop = { ...scrap.states[0].crop }
                scrap.annotations = scrap.states[0].annotations
              }
            }

            const updated: ScrapItem = {
              ...scrap,
              id,
              updatedAt: new Date().toISOString(),
            }
            writeJsonPretty(path.join(scrapDir, 'meta.json'), updated)
            const bundle = rebuildIndexFile(dataDir)
            sendJson(res, 200, { scrap: updated, bundle })
            return
          }

          // DELETE /scraps/:id
          if (method === 'DELETE' && urlPath.startsWith('/scraps/')) {
            const id = sanitizeId(urlPath.slice('/scraps/'.length))
            const scrapDir = path.join(dataDir, 'scraps', id)
            if (fs.existsSync(scrapDir)) {
              fs.rmSync(scrapDir, { recursive: true, force: true })
            }
            const bundle = rebuildIndexFile(dataDir)
            sendJson(res, 200, { ok: true, bundle })
            return
          }

          // POST /articles
          if (method === 'POST' && urlPath === '/articles') {
            const body = await readBodyJson(req)
            const article = body.article as ArticleItem
            const id = sanitizeId(article.id)
            const articleDir = path.join(dataDir, 'articles', id)
            ensureDir(articleDir)

            if (typeof body.thumbnailDataUrl === 'string' && body.thumbnailDataUrl.length > 0) {
              const { ext, buffer } = decodeBase64DataUrl(body.thumbnailDataUrl)
              const fileName = `thumb.${ext}`
              fs.writeFileSync(path.join(articleDir, fileName), buffer)
              article.thumbnailFile = fileName
            }

            writeJsonPretty(path.join(articleDir, 'article.json'), { ...article, id })
            const bundle = rebuildIndexFile(dataDir)
            sendJson(res, 201, { article: { ...article, id }, bundle })
            return
          }

          // PUT /articles/:id
          if (method === 'PUT' && urlPath.startsWith('/articles/')) {
            const id = sanitizeId(urlPath.slice('/articles/'.length))
            const body = await readBodyJson(req)
            const article = body.article as ArticleItem
            const articleDir = path.join(dataDir, 'articles', id)
            ensureDir(articleDir)

            if (typeof body.thumbnailDataUrl === 'string' && body.thumbnailDataUrl.length > 0) {
              const { ext, buffer } = decodeBase64DataUrl(body.thumbnailDataUrl)
              const fileName = `thumb.${ext}`
              fs.writeFileSync(path.join(articleDir, fileName), buffer)
              article.thumbnailFile = fileName
            }

            const updated: ArticleItem = {
              ...article,
              id,
              updatedAt: new Date().toISOString(),
            }
            writeJsonPretty(path.join(articleDir, 'article.json'), updated)
            const bundle = rebuildIndexFile(dataDir)
            sendJson(res, 200, { article: updated, bundle })
            return
          }

          // DELETE /articles/:id
          if (method === 'DELETE' && urlPath.startsWith('/articles/')) {
            const id = sanitizeId(urlPath.slice('/articles/'.length))
            const articleDir = path.join(dataDir, 'articles', id)
            if (fs.existsSync(articleDir)) {
              fs.rmSync(articleDir, { recursive: true, force: true })
            }
            const bundle = rebuildIndexFile(dataDir)
            sendJson(res, 200, { ok: true, bundle })
            return
          }

          sendJson(res, 404, { error: 'API route not found' })
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Unknown error'
          sendJson(res, 500, { error: message })
        }
      })
    },

    closeBundle() {
      const dataDir = path.join(rootDir, 'data')
      if (!fs.existsSync(dataDir)) return
      rebuildIndexFile(dataDir)
      const destDataDir = path.resolve(rootDir, outDir, 'data')
      copyDirRecursive(dataDir, destDataDir)
    },
  }
}
