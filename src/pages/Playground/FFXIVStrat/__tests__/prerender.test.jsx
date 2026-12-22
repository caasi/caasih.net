import React from 'react'
import { renderToString } from 'react-dom/server'
import FFXIVStrat from '..'

describe('FFXIVStrat pre-render', () => {
  it('decodes the sample code without TextDecoder', () => {
    const saved = globalThis.TextDecoder
    delete globalThis.TextDecoder
    try {
      const html = renderToString(<FFXIVStrat />)
      expect(html).not.toContain('Error:')
      expect(html).toContain('decoded')
    } finally {
      globalThis.TextDecoder = saved
    }
  })
})
