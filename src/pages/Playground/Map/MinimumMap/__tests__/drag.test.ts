import * as S from '../state'

const initial = S.init(640, 480)()

const obj = (state: S.State, id: string) => {
  const o = state.objects.get(id)
  if (!o) throw new Error(`no object ${id}`)
  return o
}

// Pans the viewport by dragging the background from `from` to `to`, in
// client pixels. The component passes negated client points.
const pan = (from: S.State, dx: number, dy: number) =>
  [
    S.dragViewportStart({ x: -100, y: -100 }),
    S.dragViewportMove({ x: -100 - dx, y: -100 - dy }),
    S.dragViewportEnd(),
  ].reduce((s, f) => f(s), from)

describe('map drag', () => {
  it('moves a selected object by the drag distance after the viewport moved', () => {
    const selected = S.select(obj(initial, '1'))(initial)
    const panned = pan(selected, -40, -20)
    const before = obj(panned, '1')
    const state = [
      S.dragStart({ x: 300, y: 200 }),
      S.dragMove({ x: 310, y: 205 }),
      S.dragEnd(),
    ].reduce((s, f) => f(s), panned)
    expect(obj(state, '1')).toEqual({
      ...before,
      x: before.x + 10,
      y: before.y + 5,
    })
  })

  it('scales the drag distance to map units when zoomed', () => {
    const zoomed = S.scaleViewport(2)(S.select(obj(initial, '0'))(initial))
    const state = [
      S.dragStart({ x: 50, y: 50 }),
      S.dragMove({ x: 60, y: 55 }),
    ].reduce((s, f) => f(s), zoomed)
    expect(obj(state, '0')).toMatchObject({ x: 20, y: 10 })
  })

  it('pans the viewport by the drag distance each time', () => {
    const once = pan(initial, -40, -20)
    expect(once.viewport).toMatchObject({ x: 40, y: 20 })
    const twice = pan(once, -40, -20)
    expect(twice.viewport).toMatchObject({ x: 80, y: 40 })
  })

  it('counts a press and release at the same client point as a click', () => {
    const panned = pan(initial, -40, -20)
    const pressed = S.dragStart({ x: 300, y: 200 })(panned)
    expect(S.isClick(pressed.objectDrag, { x: 300, y: 200 })).toBe(true)
    expect(S.isClick(pressed.objectDrag, { x: 301, y: 200 })).toBe(false)
    expect(S.isClick(panned.objectDrag, { x: 300, y: 200 })).toBe(false)
  })
})
