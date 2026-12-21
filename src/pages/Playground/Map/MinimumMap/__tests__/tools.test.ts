import * as S from '../state'
import {
  parseCreate,
  parseDelete,
  parseMove,
  parseResize,
  step,
  toAction,
} from '../tools'

const initial = S.init(640, 480)()

const apply = (state: S.State, result: ReturnType<typeof parseCreate>) => {
  if (result.kind === 'error') throw new Error(result.error)
  return toAction(result.value)(state)
}

describe('map tools', () => {
  describe('parse', () => {
    it('gives a new rectangle the next free id', () => {
      expect(parseCreate(initial, { x: 1, y: 2, width: 3, height: 4 })).toEqual(
        {
          kind: 'ok',
          value: {
            kind: 'create',
            object: { id: '2', x: 1, y: 2, width: 3, height: 4 },
          },
        }
      )
    })

    it.each([
      [{ x: 1, y: 2, width: 3 }, 'height must be a finite number'],
      [{ x: '1', y: 2, width: 3, height: 4 }, 'x must be a finite number'],
      [{ x: NaN, y: 2, width: 3, height: 4 }, 'x must be a finite number'],
      [{ x: 1, y: Infinity, width: 3, height: 4 }, 'y must be a finite number'],
      [{ x: 1, y: 2, width: 0, height: 4 }, 'width must be greater than 0'],
      [{ x: 1, y: 2, width: 3, height: -4 }, 'height must be greater than 0'],
    ])('refuses to create from %j', (input, error) => {
      expect(parseCreate(initial, input)).toEqual({ kind: 'error', error })
    })

    it('refuses an id that is not on the map', () => {
      const error = 'no rectangle with id "9"'
      expect(parseDelete(initial, { id: '9' })).toEqual({
        kind: 'error',
        error,
      })
      expect(parseMove(initial, { id: '9', x: 0, y: 0 })).toEqual({
        kind: 'error',
        error,
      })
      expect(parseResize(initial, { id: '9', width: 1, height: 1 })).toEqual({
        kind: 'error',
        error,
      })
    })

    it('refuses an id that is not a string', () => {
      expect(parseDelete(initial, { id: 0 })).toEqual({
        kind: 'error',
        error: 'no rectangle with id 0',
      })
    })

    it('refuses to resize to a size that is not positive', () => {
      expect(parseResize(initial, { id: '0', width: 0, height: 1 })).toEqual({
        kind: 'error',
        error: 'width must be greater than 0',
      })
    })
  })

  describe('apply', () => {
    it('creates a rectangle', () => {
      const state = apply(
        initial,
        parseCreate(initial, { x: 1, y: 2, width: 3, height: 4 })
      )
      expect(state.objects.get('2')).toEqual({
        id: '2',
        x: 1,
        y: 2,
        width: 3,
        height: 4,
      })
      expect(state.objects.size).toBe(3)
    })

    it('moves a rectangle and keeps its size', () => {
      const state = apply(initial, parseMove(initial, { id: '1', x: 5, y: 6 }))
      expect(state.objects.get('1')).toEqual({
        id: '1',
        x: 5,
        y: 6,
        width: 300,
        height: 200,
      })
    })

    it('resizes a rectangle and keeps its top-left corner', () => {
      const state = apply(
        initial,
        parseResize(initial, { id: '1', width: 7, height: 8 })
      )
      expect(state.objects.get('1')).toEqual({
        id: '1',
        x: 210,
        y: 20,
        width: 7,
        height: 8,
      })
    })

    it('deletes a selected rectangle and updates the selection box', () => {
      const obj0 = initial.objects.get('0')
      const obj1 = initial.objects.get('1')
      if (!obj0 || !obj1) throw new Error('fixture changed')
      const selected = S.select(obj1)(S.select(obj0)(initial))
      const state = apply(selected, parseDelete(selected, { id: '0' }))
      expect(state.objects.has('0')).toBe(false)
      expect(state.selection).toEqual(['1'])
      expect(state.boundingBox).toEqual({
        x: 210,
        y: 20,
        width: 300,
        height: 200,
      })
    })

    it('updates the selection box when a selected rectangle moves', () => {
      const obj1 = initial.objects.get('1')
      if (!obj1) throw new Error('fixture changed')
      const selected = S.select(obj1)(initial)
      const state = apply(
        selected,
        parseMove(selected, { id: '1', x: 0, y: 0 })
      )
      expect(state.boundingBox).toEqual({ x: 0, y: 0, width: 300, height: 200 })
    })

    it('does not change the state it is given', () => {
      const before = Array.from(initial.objects.values())
      apply(initial, parseDelete(initial, { id: '0' }))
      expect(Array.from(initial.objects.values())).toEqual(before)
    })
  })
})

describe('map tool step', () => {
  it('gives each create the next id of the state it changes', () => {
    const box = { x: 1, y: 2, width: 3, height: 4 }
    const [once] = step(parseCreate, box)(initial)
    const [twice, result] = step(parseCreate, box)(once)
    expect(Array.from(twice.objects.keys())).toEqual(['0', '1', '2', '3'])
    expect(result).toEqual({
      kind: 'ok',
      value: Array.from(twice.objects.values()),
    })
  })

  it('refuses to move a rectangle that the state no longer has', () => {
    const [deleted] = step(parseDelete, { id: '0' })(initial)
    const [state, result] = step(parseMove, { id: '0', x: 1, y: 1 })(deleted)
    expect(result).toEqual({ kind: 'error', error: 'no rectangle with id "0"' })
    expect(state).toBe(deleted)
  })
})
