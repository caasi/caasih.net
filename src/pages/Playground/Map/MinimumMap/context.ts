import { createContext } from 'react'
import type { Point } from './geometry'
import * as S from './state'

export type Actions = {
  readonly scaleViewport: (scale: number) => void
  readonly dragViewportStart: (pt: Point) => void
  readonly dragViewportEnd: () => void
  readonly dragViewportMove: (pt: Point) => void
  readonly select: (obj: S.MapObject) => void
  readonly unselect: (obj: S.MapObject) => void
  readonly dragStart: (pt: Point) => void
  readonly dragEnd: () => void
  readonly dragMove: (pt: Point) => void
}

export type MapContextValue = S.State & { readonly actions: Actions }

const noop = () => {}

// Used only by a consumer outside a MinimumMap: it shows the initial map and
// ignores input.
const defaultValue: MapContextValue = {
  ...S.init(640, 480)(),
  actions: {
    scaleViewport: noop,
    dragViewportStart: noop,
    dragViewportEnd: noop,
    dragViewportMove: noop,
    select: noop,
    unselect: noop,
    dragStart: noop,
    dragEnd: noop,
    dragMove: noop,
  },
}

export const MapContext = createContext<MapContextValue>(defaultValue)
