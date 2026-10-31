// One-off: rasterize the canonical CardSparky logo (public/cardsparky.svg)
// into the full PWA/apple icon set referenced by public/manifest.json and
// index.html. Run with: node scripts/gen-icons.mjs
import sharp from 'sharp'
import { readFileSync, mkdirSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, resolve } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = resolve(__dirname, '..')
const svgPath = resolve(root, 'public/cardsparky.svg')
const outDir = resolve(root, 'public/icons')
mkdirSync(outDir, { recursive: true })

const svg = readFileSync(svgPath)
const WHITE = { r: 255, g: 255, b: 255, alpha: 1 }

// Standard "any"-purpose icons: logo on white, contained with a little padding.
const anySizes = [72, 96, 128, 144, 152, 192, 384, 512]
// Maskable icons: logo shrunk into the ~80% safe zone on a white field.
const maskableSizes = [192, 512]
// App shortcut icons (manifest shortcuts) — reuse the logo so they aren't 404s.
const shortcuts = ['mycards', 'scan', 'prices', 'cart']

async function renderAny(size) {
  // Rasterize the SVG at high density, contain within the square on white.
  const buf = await sharp(svg, { density: 512 })
    .resize(size, size, { fit: 'contain', background: WHITE })
    .flatten({ background: WHITE })
    .png()
    .toBuffer()
  return buf
}

async function renderMaskable(size) {
  const inner = Math.round(size * 0.8)
  const pad = Math.round((size - inner) / 2)
  const logo = await sharp(svg, { density: 512 })
    .resize(inner, inner, { fit: 'contain', background: WHITE })
    .flatten({ background: WHITE })
    .png()
    .toBuffer()
  return sharp({ create: { width: size, height: size, channels: 4, background: WHITE } })
    .composite([{ input: logo, top: pad, left: pad }])
    .png()
    .toBuffer()
}

const written = []
for (const s of anySizes) {
  const buf = await renderAny(s)
  const f = resolve(outDir, `icon-${s}x${s}.png`)
  await sharp(buf).toFile(f)
  written.push(`icon-${s}x${s}.png`)
}
for (const s of maskableSizes) {
  const buf = await renderMaskable(s)
  const f = resolve(outDir, `icon-maskable-${s}x${s}.png`)
  await sharp(buf).toFile(f)
  written.push(`icon-maskable-${s}x${s}.png`)
}
for (const name of shortcuts) {
  const buf = await renderAny(96)
  const f = resolve(outDir, `shortcut-${name}-96x96.png`)
  await sharp(buf).toFile(f)
  written.push(`shortcut-${name}-96x96.png`)
}

console.log(`Generated ${written.length} icons:\n` + written.join('\n'))
