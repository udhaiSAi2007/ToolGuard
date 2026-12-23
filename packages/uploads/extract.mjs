// Isolated parser. Only stdin and stdout carry uploaded data. Never open a user path.
import { fromBuffer } from 'yauzl'
import { XMLParser, XMLValidator } from 'fast-xml-parser'
import { parse } from 'csv-parse/sync'

const fail = () => {
  throw new Error('Rejected document')
}
const maxText = 200_000
const utf8 = (bytes) => new TextDecoder('utf-8', { fatal: true }).decode(bytes)
const plain = (str) => {
  if (
    /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(str) ||
    /^(\s*#!|%PDF-|PK\x03\x04|\s*<(!doctype|html|script|svg)\b)/i.test(str)
  )
    fail()
  return str
}

function xmlContent(xml) {
  if (
    /<!DOCTYPE|<!ENTITY|<\?xml-stylesheet|<\w+:(?:altChunk|object|instrText|fldSimple|control)\b/i.test(xml) ||
    XMLValidator.validate(xml) !== true
  )
    fail()
  const parser = new XMLParser({
    preserveOrder: true,
    ignoreAttributes: true,
    parseTagValue: false,
    trimValues: false,
    removeNSPrefix: true,
    processEntities: true,
  })
  const out = []
  function walk(nodes, depth = 0) {
    if (depth > 64) fail()
    for (const node of nodes) {
      const [tag] = Object.keys(node)
      if (tag === '#text') out.push(String(node[tag]))
      else if (Array.isArray(node[tag])) walk(node[tag], depth + 1)
      if (['p', 'br', 'cr'].includes(tag)) out.push('\n')
      if (['tab', 'tc'].includes(tag)) out.push('\t')
    }
  }
  walk(parser.parse(xml))
  return out.join('')
}

async function docx(buffer) {
  const zip = await new Promise((resolve, reject) =>
    fromBuffer(
      buffer,
      {
        lazyEntries: true,
        validateEntrySizes: true,
        strictFileNames: true,
      },
      (err, result) => (err ? reject(err) : resolve(result)),
    ),
  )
  if (zip.entryCount > 160) fail()
  const parts = new Map()
  let expanded = 0
  await new Promise((resolve, reject) => {
    zip.on('error', reject)
    zip.on('end', resolve)
    zip.on('entry', (entry) => {
      const name = entry.fileName
      expanded += entry.uncompressedSize
      if (
        entry.isEncrypted() ||
        expanded > 8_388_608 ||
        entry.uncompressedSize > 200 * entry.compressedSize ||
        /vbaProject|embeddings\/|activeX\/|\.bin$|\.exe$|\.js$|\.vbs$|\.ps1$|:|\.\.\//i.test(name) ||
        parts.has(name)
      )
        return reject(new Error('Unsafe archive'))
      if (
        !/^(\[Content_Types\]\.xml|word\/(document|footer\d+|header\d+|footnotes|endnotes|comments)\.xml|.+\.rels)$/i.test(
          name,
        )
      ) {
        zip.readEntry()
        return
      }
      zip.openReadStream(entry, (err, stream) => {
        if (err) return reject(err)
        const chunks = []
        let size = 0
        stream.on('error', reject)
        stream.on('data', (chunk) => {
          size += chunk.length
          if (size > 4_194_304) stream.destroy(new Error('Oversized part'))
          else chunks.push(chunk)
        })
        stream.on('end', () => {
          try {
            const xml = utf8(Buffer.concat(chunks))
            if (/<!DOCTYPE|<!ENTITY|macroEnabled|TargetMode\s*=\s*["']External|vbaProject/i.test(xml)) fail()
            parts.set(name, xml)
            zip.readEntry()
          } catch (error) {
            reject(error)
          }
        })
      })
    })
    zip.readEntry()
  })
  zip.close()
  if (
    !parts.get('[Content_Types].xml')?.includes('wordprocessingml.document.main+xml') ||
    !/<(?:\w+:)?document\b/.test(parts.get('word/document.xml') || '')
  )
    fail()
  return [...parts]
    .filter(([name]) => /^word\/.+\.xml$/.test(name))
    .map(([, xml]) => xmlContent(xml))
    .join('\n')
}

async function pdf(bytes) {
  if (
    !bytes
      .subarray(0, 8)
      .toString('ascii')
      .match(/^%PDF-[12]\./) ||
    !bytes.subarray(-1024).includes('%%EOF') ||
    /\/(?:Launch|JavaScript|JS|EmbeddedFile|RichMedia|XFA|Encrypt|SubmitForm|ImportData)\b/i.test(
      bytes.toString('latin1'),
    )
  )
    fail()
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const loader = getDocument({
    data: new Uint8Array(bytes),
    verbosity: 0,
    disableFontFace: true,
    isEvalSupported: false,
    isOffscreenCanvasSupported: false,
    useSystemFonts: false,
    enableXfa: false,
    useWasm: false,
    disableAutoFetch: true,
    disableStream: true,
    disableRange: true,
    stopAtErrors: true,
    maxImageSize: 0,
  })
  try {
    const doc = await loader.promise
    if (
      doc.numPages > 50 ||
      (await doc.hasJSActions()) ||
      (await doc.getAttachments()) ||
      (await doc.getJSActions())
    )
      fail()
    let text = ''
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n)
      if (await page.getJSActions()) fail()
      const { items } = await page.getTextContent()
      text += items.map((x) => x.str + (x.hasEOL ? '\n' : ' ')).join('') + '\n'
      if (text.length > maxText) fail()
      page.cleanup()
    }
    return text
  } finally {
    await loader.destroy()
  }
}

async function extract(bytes, format) {
  if (format === 'docx') return docx(bytes)
  if (format === 'pdf') return pdf(bytes)
  const source = plain(utf8(bytes))
  if (format === 'txt') return source
  if (format === 'csv') {
    const rows = parse(source, { skip_empty_lines: true, max_record_size: 16_384 })
    if (!rows.length || rows.length > 10_000 || rows[0].length < 2 || rows[0].length > 200) fail()
    return rows.map((cells) => cells.join('\t')).join('\n')
  }
  if (format === 'json') {
    // Validate syntax and inspect decoded strings, including repeated keys.
    JSON.parse(source)
    return plain(source.replace(/"(?:\\.|[^"\\])*"/g, (s) => JSON.parse(s)))
  }
  fail()
}

// Keep parser diagnostics and document content out of server logs.
console.warn = console.log = console.error = () => {}
try {
  const chunks = []
  for await (const chunk of process.stdin) chunks.push(chunk)
  const text = (await extract(Buffer.concat(chunks), process.argv[2])).trim()
  if (!text || text.length > maxText) fail()
  process.stdout.write(JSON.stringify({ text }))
} catch {
  process.exitCode = 1
}
