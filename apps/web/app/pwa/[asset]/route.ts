import sharp from 'sharp'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

const sizes = new Map<string, number>([
  ['apple-180.png', 180],
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['maskable-512.png', 512],
])

export const dynamic = 'force-static'
export const dynamicParams = false
export function generateStaticParams() {
  return Array.from(sizes.keys(), (asset) => ({ asset }))
}

export async function GET(_: Request, context: { params: Promise<{ asset: string }> }) {
  const { asset } = await context.params
  const size = sizes.get(asset)
  if (!size) return new Response(null, { status: 404 })
  const svg = await readFile(join(process.cwd(), 'apps/web/app/icon.svg'))
  const shield = await sharp(svg, { density: 1200 })
    .resize({
      height: Math.round(size * (asset.startsWith('maskable') ? 0.64 : 0.78)),
    })
    .png()
    .toBuffer()
  const icon = await sharp({
    create: { width: size, height: size, channels: 3, background: '#0b1011' },
  })
    .composite([{ input: shield, gravity: 'centre' }])
    .removeAlpha()
    .png()
    .toBuffer()
  return new Response(new Uint8Array(icon), {
    headers: { 'Content-Type': 'image/png' },
  })
}
