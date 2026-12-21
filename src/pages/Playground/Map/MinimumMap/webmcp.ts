import * as S from './state'
import type { Parse, Result, StepResult, ToolInput } from './tools'
import { parseCreate, parseDelete, parseMove, parseResize, step } from './tools'

type MapAccess = {
  // Returns the state of the last commit.
  readonly getState: () => S.State
  // Runs the step in one state update, and resolves with its result after
  // React commits the update.
  readonly apply: (
    step: (state: S.State) => readonly [S.State, StepResult]
  ) => Promise<StepResult>
}

const loadModelContext = async (): Promise<Result<WebMCP.ModelContext>> => {
  if (window.isSecureContext !== true) {
    return { kind: 'error', error: 'WebMCP needs HTTPS or localhost' }
  }
  if (!('modelContext' in document)) {
    try {
      // webpack 4 does not read the `exports` field of package.json, so
      // the import names the file.
      await import('@w3c/webmcp-polyfill/dist/auto.js')
    } catch (e) {
      return { kind: 'error', error: `cannot load the polyfill: ${e}` }
    }
  }
  const context = document.modelContext
  return context
    ? { kind: 'ok', value: context }
    : { kind: 'error', error: 'document.modelContext is missing' }
}

const rect = {
  x: { type: 'number', description: 'Left edge, in map units' },
  y: { type: 'number', description: 'Top edge, in map units' },
  width: {
    type: 'number',
    description: 'Width, in map units, greater than 0',
  },
  height: {
    type: 'number',
    description: 'Height, in map units, greater than 0',
  },
} as const

// Each tool returns a result value, also for a refused input, so the agent
// must read kind. The description says so.
const withResult = (text: string) =>
  `${text} The result has kind ok, with the rectangles in value, or kind error, with the reason in error.`

const id = {
  id: { type: 'string', description: 'The id of a rectangle' },
} as const

export const registerMapTools = async (
  map: MapAccess,
  signal: AbortSignal
): Promise<Result<void>> => {
  const context = await loadModelContext()
  if (context.kind === 'error') return context
  const options = { signal }
  // React drops the update of an unmounted map and never calls back, so a
  // call that runs when the map closes ends with this result.
  const closed = new Promise<StepResult>((resolve) =>
    signal.addEventListener(
      'abort',
      () => resolve({ kind: 'error', error: 'the map was closed' }),
      { once: true }
    )
  )
  // A refused input is a result, not an exception: an exception reaches the
  // agent as an OperationError without its message.
  const call = (parse: Parse) => (input: ToolInput) =>
    Promise.race([map.apply(step(parse, input)), closed])

  try {
    await context.value.registerTool(
      {
        name: 'list_rects',
        annotations: { readOnlyHint: true },
        description: withResult('List the rectangles on the map.'),
        inputSchema: { type: 'object', properties: {} },
        execute: () => ({
          kind: 'ok',
          value: Array.from(map.getState().objects.values()),
        }),
      },
      options
    )
    await context.value.registerTool(
      {
        name: 'create_rect',
        description: withResult(
          'Create a rectangle on the map. The new rectangle has the largest id.'
        ),
        inputSchema: {
          type: 'object',
          properties: rect,
          required: ['x', 'y', 'width', 'height'],
        },
        execute: call(parseCreate),
      },
      options
    )
    await context.value.registerTool(
      {
        name: 'delete_rect',
        description: withResult('Delete a rectangle from the map.'),
        inputSchema: { type: 'object', properties: id, required: ['id'] },
        execute: call(parseDelete),
      },
      options
    )
    await context.value.registerTool(
      {
        name: 'move_rect',
        description: withResult(
          'Move a rectangle so that its top-left corner is at (x, y). The size stays.'
        ),
        inputSchema: {
          type: 'object',
          properties: { ...id, x: rect.x, y: rect.y },
          required: ['id', 'x', 'y'],
        },
        execute: call(parseMove),
      },
      options
    )
    await context.value.registerTool(
      {
        name: 'resize_rect',
        description: withResult(
          'Change the width and height of a rectangle. The top-left corner stays.'
        ),
        inputSchema: {
          type: 'object',
          properties: { ...id, width: rect.width, height: rect.height },
          required: ['id', 'width', 'height'],
        },
        execute: call(parseResize),
      },
      options
    )
  } catch (e) {
    return { kind: 'error', error: `cannot register the map tools: ${e}` }
  }
  return { kind: 'ok', value: undefined }
}
