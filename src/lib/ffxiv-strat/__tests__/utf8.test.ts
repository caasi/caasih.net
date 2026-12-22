import { decodeUtf8 } from '../utf8'

function withoutTextDecoder<T>(run: () => T): T {
  const saved = globalThis.TextDecoder
  // @ts-expect-error TS2790: TextDecoder is not optional in the DOM types
  delete globalThis.TextDecoder
  try {
    return run()
  } finally {
    globalThis.TextDecoder = saved
  }
}

const SAMPLES = ['', 'Board 1', '散開・頭割り', '中文攻略', 'dragon 🐉 here', 'café']

describe('decodeUtf8 without TextDecoder', () => {
  it.each(SAMPLES)('decodes %j as TextDecoder does', text => {
    const bytes = new TextEncoder().encode(text)
    const expected = new TextDecoder('utf-8').decode(bytes)
    expect(withoutTextDecoder(() => decodeUtf8(bytes))).toBe(expected)
  })

  it('writes U+FFFD for a byte that starts no sequence', () => {
    const bytes = new Uint8Array([0x41, 0xff, 0x42])
    const expected = new TextDecoder('utf-8').decode(bytes)
    expect(withoutTextDecoder(() => decodeUtf8(bytes))).toBe(expected)
  })
})
