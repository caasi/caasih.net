import type { Point, Box } from './geometry'
import { makeTransformers } from './transform'

export type MapObjectID = string

export type MapObject = Box & {
  readonly id: MapObjectID
}

export type Drag =
  | { readonly kind: 'idle' }
  | { readonly kind: 'dragging'; readonly start: Point; readonly prev: Point }

export type State = {
  readonly screen: Box
  readonly viewport: Box
  readonly viewportDrag: Drag
  readonly objects: ReadonlyMap<MapObjectID, MapObject>
  readonly selection: ReadonlyArray<MapObjectID>
  readonly boundingBox: Box
  readonly objectDrag: Drag
}

export type Action = (state: State) => State

const idle: Drag = { kind: 'idle' }

const emptyBox: Box = { x: 0, y: 0, width: 0, height: 0 }

// XXX: wrong direction, should use reduceRight
const pipe =
  (...fs: ReadonlyArray<Action>): Action =>
  (state) =>
    fs.reduce((s, f) => f(s), state)

export const init = (width: number, height: number) => (): State => ({
  // TODO: move into the dimension.js
  screen: { x: 0, y: 0, width, height },
  viewport: { x: 0, y: 0, width, height },
  // TODO: move into the input.js
  viewportDrag: idle,
  objects: new Map([
    ['0', { id: '0', x: 0, y: 0, width: 200, height: 160 }],
    ['1', { id: '1', x: 210, y: 20, width: 300, height: 200 }],
  ]),
  selection: [],
  boundingBox: emptyBox,
  // TODO: move into the input.js
  objectDrag: idle,
})

const selectedObjects = (state: State): ReadonlyArray<MapObject> =>
  state.selection.flatMap((id) => {
    const obj = state.objects.get(id)
    return obj ? [obj] : []
  })

export const updateObject =
  (obj: MapObject): Action =>
  (state) => ({ ...state, objects: new Map(state.objects).set(obj.id, obj) })

export const updateBoundingBox: Action = (state) => {
  const objects = selectedObjects(state)
  if (objects.length === 0) {
    return { ...state, boundingBox: emptyBox }
  }

  const box = objects.reduce(
    (box, obj) => ({
      left: Math.min(box.left, obj.x),
      top: Math.min(box.top, obj.y),
      right: Math.max(box.right, obj.x + obj.width),
      bottom: Math.max(box.bottom, obj.y + obj.height),
    }),
    { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity }
  )

  return {
    ...state,
    boundingBox: {
      x: box.left,
      y: box.top,
      width: box.right - box.left,
      height: box.bottom - box.top,
    },
  }
}

const _select =
  (obj: MapObject): Action =>
  (state) =>
    state.selection.includes(obj.id)
      ? state
      : { ...state, selection: [...state.selection, obj.id] }

export const select = (obj: MapObject): Action =>
  pipe(_select(obj), updateBoundingBox)

const _unselect =
  (obj: MapObject): Action =>
  (state) => ({
    ...state,
    selection: state.selection.filter((id) => id !== obj.id),
  })

export const unselect = (obj: MapObject): Action =>
  pipe(_unselect(obj), updateBoundingBox)

export const moveObject =
  (pt: Point) =>
  (obj: MapObject): Action =>
    updateObject({ ...obj, x: obj.x + pt.x, y: obj.y + pt.y })

type Dragging = Extract<Drag, { readonly kind: 'dragging' }>

// Drag points are client pixels. Only the distance between two of them is
// converted to map units: the viewport can move between two drags, so a
// point in map units from one drag means nothing in the next.
const startDrag = (pt: Point): Drag => ({
  kind: 'dragging',
  start: pt,
  prev: pt,
})

const dragDistance = (state: State, drag: Dragging, pt: Point): Point => {
  // TODO: should do this in the map component
  const { toGlobal } = makeTransformers(state.screen, state.viewport)
  const { width: x, height: y } = toGlobal({
    width: pt.x - drag.prev.x,
    height: pt.y - drag.prev.y,
  })
  return { x, y }
}

// A press and a release at the same client point.
export const isClick = (drag: Drag, pt: Point): boolean =>
  drag.kind === 'dragging' &&
  Math.abs(drag.start.x - pt.x) < Number.EPSILON &&
  Math.abs(drag.start.y - pt.y) < Number.EPSILON

export const dragStart =
  (pt: Point): Action =>
  (state) => ({ ...state, objectDrag: startDrag(pt) })

export const dragEnd = (): Action => (state) => ({ ...state, objectDrag: idle })

export const dragMove =
  (pt: Point): Action =>
  (state) => {
    const drag = state.objectDrag
    if (drag.kind === 'idle') return state
    const vector = dragDistance(state, drag, pt)
    return pipe(
      ...selectedObjects(state).map(moveObject(vector)),
      (state) => ({ ...state, objectDrag: { ...drag, prev: pt } }),
      updateBoundingBox
    )(state)
  }

const moveViewport =
  (pt: Point): Action =>
  (state) => {
    const vp = state.viewport
    return { ...state, viewport: { ...vp, x: vp.x + pt.x, y: vp.y + pt.y } }
  }

export const scaleViewport =
  (scale: number): Action =>
  (state) => ({
    ...state,
    viewport: {
      ...state.viewport,
      width: state.screen.width * scale,
      height: state.screen.height * scale,
    },
  })

export const dragViewportStart =
  (pt: Point): Action =>
  (state) => ({ ...state, viewportDrag: startDrag(pt) })

export const dragViewportEnd = (): Action => (state) => ({
  ...state,
  viewportDrag: idle,
})

export const dragViewportMove =
  (pt: Point): Action =>
  (state) => {
    const drag = state.viewportDrag
    if (drag.kind === 'idle') return state
    const vector = dragDistance(state, drag, pt)
    return pipe(moveViewport(vector), (state) => ({
      ...state,
      viewportDrag: { ...drag, prev: pt },
    }))(state)
  }

export const removeObject = (id: MapObjectID): Action =>
  pipe((state) => {
    const objects = new Map(state.objects)
    objects.delete(id)
    return {
      ...state,
      objects,
      selection: state.selection.filter((s) => s !== id),
    }
  }, updateBoundingBox)

// Changes the given fields of one rectangle. An id that is not on the map
// leaves the state as it is.
export const patchObject = (id: MapObjectID, box: Partial<Box>): Action =>
  pipe((state) => {
    const obj = state.objects.get(id)
    return obj ? updateObject({ ...obj, ...box })(state) : state
  }, updateBoundingBox)
