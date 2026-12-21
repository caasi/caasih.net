import * as S from '../state'
import { registerMapTools } from '../webmcp'

type Registered = {
  readonly tool: WebMCP.ModelContextTool
  readonly signal: AbortSignal
}

// A fake document.modelContext that keeps each registration.
const installContext = (): Registered[] => {
  const registered: Registered[] = []
  Object.defineProperty(window, 'isSecureContext', {
    value: true,
    configurable: true,
  })
  Object.defineProperty(document, 'modelContext', {
    value: {
      registerTool: async (
        tool: WebMCP.ModelContextTool,
        options: { signal: AbortSignal }
      ) => {
        registered.push({ tool, signal: options.signal })
      },
    },
    configurable: true,
  })
  return registered
}

const execute = (
  registered: Registered[],
  name: string,
  input: Record<string, unknown>
) => {
  const found = registered.find((r) => r.tool.name === name)
  if (!found) throw new Error(`no tool ${name}`)
  return found.tool.execute(input, { signal: new AbortController().signal })
}

describe('registerMapTools', () => {
  it('ends a call that is running when the map closes', async () => {
    const registered = installContext()
    const tools = new AbortController()
    const result = await registerMapTools(
      {
        getState: () => S.init(640, 480)(),
        // An unmounted map: React never calls back.
        apply: () => new Promise(() => {}),
      },
      tools.signal
    )
    expect(result).toEqual({ kind: 'ok', value: undefined })

    const call = execute(registered, 'create_rect', {
      x: 0,
      y: 0,
      width: 1,
      height: 1,
    })
    tools.abort()
    await expect(call).resolves.toEqual({
      kind: 'error',
      error: 'the map was closed',
    })
  })

  it('tells the agent the shape of the result in each description', async () => {
    const registered = installContext()
    await registerMapTools(
      {
        getState: () => S.init(640, 480)(),
        apply: () => new Promise(() => {}),
      },
      new AbortController().signal
    )
    expect(registered).toHaveLength(5)
    for (const { tool } of registered) {
      expect(tool.description).toContain(
        'The result has kind ok, with the rectangles in value, or kind error, with the reason in error.'
      )
    }
  })

  it('marks only list_rects as read-only', async () => {
    const registered = installContext()
    await registerMapTools(
      {
        getState: () => S.init(640, 480)(),
        apply: () => new Promise(() => {}),
      },
      new AbortController().signal
    )
    const readOnly = registered
      .filter(({ tool }) => tool.annotations?.readOnlyHint === true)
      .map(({ tool }) => tool.name)
    expect(readOnly).toEqual(['list_rects'])
  })

  it('changes the map with the tool that the agent names', async () => {
    const registered = installContext()
    let state = S.init(640, 480)()
    await registerMapTools(
      {
        getState: () => state,
        apply: async (step) => {
          const [next, result] = step(state)
          state = next
          return result
        },
      },
      new AbortController().signal
    )
    const box = (id: string) => {
      const found = state.objects.get(id)
      if (!found) throw new Error(`no rectangle ${id}`)
      return [found.x, found.y, found.width, found.height]
    }

    const before = new Set(state.objects.keys())
    await execute(registered, 'create_rect', {
      x: 1,
      y: 2,
      width: 3,
      height: 4,
    })
    const [id] = Array.from(state.objects.keys()).filter((k) => !before.has(k))
    expect(box(id)).toEqual([1, 2, 3, 4])
    await execute(registered, 'move_rect', { id, x: 5, y: 6 })
    expect(box(id)).toEqual([5, 6, 3, 4])
    await execute(registered, 'resize_rect', { id, width: 7, height: 8 })
    expect(box(id)).toEqual([5, 6, 7, 8])
    const deleted = await execute(registered, 'delete_rect', { id })
    expect(state.objects.has(id)).toBe(false)
    expect(deleted).toEqual({
      kind: 'ok',
      value: Array.from(state.objects.values()),
    })
    expect(await execute(registered, 'list_rects', {})).toEqual(deleted)
  })
})
