import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const crawlerHeaders = {
  'X-Robots-Tag': 'noindex, nofollow, nosnippet, noarchive',
  'Cache-Control': 'private, no-store, max-age=0',
}

function foldLine(line: string): string {
  let remaining = Buffer.from(line, 'utf8')
  const chunks: Buffer[] = []

  while (remaining.length > 75) {
    let end = 75
    while (end > 0 && (remaining[end] & 0xc0) === 0x80) end -= 1
    chunks.push(remaining.subarray(0, end))
    remaining = Buffer.concat([Buffer.from(' '), remaining.subarray(end)])
  }

  chunks.push(remaining)
  return Buffer.concat(chunks).toString('utf8')
}

export async function GET() {
  const ukPhone = process.env.VCARD_UK_PHONE
  const uaePhone = process.env.VCARD_UAE_PHONE

  const isE164 = (value: string | undefined) => Boolean(value && /^\+[1-9]\d{5,14}$/.test(value))

  if (!isE164(ukPhone) || !isE164(uaePhone)) {
    return new Response('Contact card unavailable', {
      status: 503,
      headers: {
        ...crawlerHeaders,
        'Content-Type': 'text/plain; charset=utf-8',
      },
    })
  }

  const photo = await readFile(join(process.cwd(), 'public', 'harrison-gwinnett-headshot.jpg'))
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    'N:Gwinnett;Harrison;;;',
    'FN:Harrison Gwinnett',
    'ORG:Aarvo',
    `item1.TEL;TYPE=CELL;TYPE=PREF:${ukPhone}`,
    'item1.X-ABLabel:UK',
    `item2.TEL;TYPE=CELL:${uaePhone}`,
    'item2.X-ABLabel:UAE',
    'URL:https://aarvo.com',
    'URL:https://www.linkedin.com/in/harrisongwinnett/',
    `PHOTO;ENCODING=b;TYPE=JPEG:${photo.toString('base64')}`,
    'END:VCARD',
  ]
  const vcard = `${lines.map(foldLine).join('\r\n')}\r\n`

  return new Response(vcard, {
    headers: {
      ...crawlerHeaders,
      'Content-Type': 'text/vcard; charset=utf-8',
      'Content-Disposition': 'attachment; filename="harrison-gwinnett.vcf"',
    },
  })
}
