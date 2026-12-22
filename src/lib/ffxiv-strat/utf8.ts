/**
 * Decodes UTF-8 bytes to a string.
 *
 * The page decodes its sample code during render, and react-snapshot
 * pre-renders it in jsdom 9, which has no TextDecoder. The fallback lets
 * the snapshot hold the decoded board. A reader without JavaScript sees it,
 * and the browser then renders the same markup again.
 *
 * Limit: on a truncated or invalid sequence the fallback writes one U+FFFD
 * for each byte, where TextDecoder writes one for each maximal subpart. So
 * the two can give a different count of U+FFFD for the same invalid input.
 * The fallback also keeps a leading byte order mark (EF BB BF), which
 * TextDecoder removes.
 */
export function decodeUtf8(bytes: Uint8Array): string {
  if (typeof TextDecoder !== 'undefined') {
    return new TextDecoder('utf-8').decode(bytes)
  }
  const chars: string[] = []
  let offset = 0
  while (offset < bytes.length) {
    const [codePoint, length] = nextCodePoint(bytes, offset)
    chars.push(String.fromCodePoint(codePoint))
    offset += length
  }
  return chars.join('')
}

const INVALID = [0xfffd, 1] as const

const MIN_CODE_POINT = [0, 0, 0x80, 0x800, 0x10000] as const

function sequenceLength(lead: number): 0 | 1 | 2 | 3 | 4 {
  if (lead < 0x80) return 1
  if (lead >= 0xc2 && lead <= 0xdf) return 2
  if (lead >= 0xe0 && lead <= 0xef) return 3
  if (lead >= 0xf0 && lead <= 0xf4) return 4
  return 0
}

function nextCodePoint(
  bytes: Uint8Array,
  start: number
): readonly [codePoint: number, length: number] {
  const length = sequenceLength(bytes[start])
  if (length === 1) return [bytes[start], 1] as const
  if (length === 0 || start + length > bytes.length) return INVALID
  let codePoint = bytes[start] & (0xff >> (length + 1))
  for (let i = 1; i < length; i += 1) {
    const byte = bytes[start + i]
    if ((byte & 0xc0) !== 0x80) return INVALID
    codePoint = (codePoint << 6) | (byte & 0x3f)
  }
  const isSurrogate = codePoint >= 0xd800 && codePoint <= 0xdfff
  if (codePoint < MIN_CODE_POINT[length] || codePoint > 0x10ffff || isSurrogate) {
    return INVALID
  }
  return [codePoint, length] as const
}
