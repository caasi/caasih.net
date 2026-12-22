import React from 'react'
import { renderToString } from 'react-dom/server'
import MinimumMap from '..'

// react-snapshot renders each page with an old jsdom that has no
// AbortController. renderToString runs the constructor but not
// componentDidMount.
describe('MinimumMap pre-render', () => {
  it('renders without AbortController', () => {
    const saved = globalThis.AbortController
    // @ts-expect-error TS2790: AbortController is not optional in the DOM types
    delete globalThis.AbortController
    try {
      expect(renderToString(<MinimumMap />)).toContain('playground-minmap')
    } finally {
      globalThis.AbortController = saved
    }
  })
})
