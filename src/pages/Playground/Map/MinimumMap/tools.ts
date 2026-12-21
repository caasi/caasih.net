import * as S from './state'

export type Result<T> =
  | { readonly kind: 'ok'; readonly value: T }
  | { readonly kind: 'error'; readonly error: string }

// One change to the map that a tool asks for, after its input was parsed.
export type MapCommand =
  | { readonly kind: 'create'; readonly object: S.MapObject }
  | { readonly kind: 'delete'; readonly id: S.MapObjectID }
  | {
      readonly kind: 'move'
      readonly id: S.MapObjectID
      readonly x: number
      readonly y: number
    }
  | {
      readonly kind: 'resize'
      readonly id: S.MapObjectID
      readonly width: number
      readonly height: number
    }

// The arguments of a tool call, as the agent sent them. The JSON Schema of
// a tool is a description for the agent, not a check: parse each field.
export type ToolInput = Readonly<Record<string, unknown>>

const ok = <T>(value: T): Result<T> => ({ kind: 'ok', value })
const error = <T>(message: string): Result<T> => ({
  kind: 'error',
  error: message,
})

const parseNumber = (input: ToolInput, name: string): Result<number> => {
  const value = input[name]
  return typeof value === 'number' && Number.isFinite(value)
    ? ok(value)
    : error(`${name} must be a finite number`)
}

const parseSize = (input: ToolInput, name: string): Result<number> => {
  const value = parseNumber(input, name)
  return value.kind === 'ok' && value.value <= 0
    ? error(`${name} must be greater than 0`)
    : value
}

const parseId = (state: S.State, input: ToolInput): Result<S.MapObjectID> => {
  const id = input.id
  return typeof id === 'string' && state.objects.has(id)
    ? ok(id)
    : error(`no rectangle with id ${JSON.stringify(id)}`)
}

// Ids are decimal strings. The next one is one more than the largest.
const nextId = (objects: ReadonlyMap<S.MapObjectID, S.MapObject>) =>
  String(
    Array.from(objects.keys()).reduce(
      (max, id) => Math.max(max, Number(id) || 0),
      -1
    ) + 1
  )

export const parseCreate = (
  state: S.State,
  input: ToolInput
): Result<MapCommand> => {
  const x = parseNumber(input, 'x')
  if (x.kind === 'error') return x
  const y = parseNumber(input, 'y')
  if (y.kind === 'error') return y
  const width = parseSize(input, 'width')
  if (width.kind === 'error') return width
  const height = parseSize(input, 'height')
  if (height.kind === 'error') return height
  return ok({
    kind: 'create',
    object: {
      id: nextId(state.objects),
      x: x.value,
      y: y.value,
      width: width.value,
      height: height.value,
    },
  })
}

export const parseDelete = (
  state: S.State,
  input: ToolInput
): Result<MapCommand> => {
  const id = parseId(state, input)
  if (id.kind === 'error') return id
  return ok({ kind: 'delete', id: id.value })
}

export const parseMove = (
  state: S.State,
  input: ToolInput
): Result<MapCommand> => {
  const id = parseId(state, input)
  if (id.kind === 'error') return id
  const x = parseNumber(input, 'x')
  if (x.kind === 'error') return x
  const y = parseNumber(input, 'y')
  if (y.kind === 'error') return y
  return ok({ kind: 'move', id: id.value, x: x.value, y: y.value })
}

export const parseResize = (
  state: S.State,
  input: ToolInput
): Result<MapCommand> => {
  const id = parseId(state, input)
  if (id.kind === 'error') return id
  const width = parseSize(input, 'width')
  if (width.kind === 'error') return width
  const height = parseSize(input, 'height')
  if (height.kind === 'error') return height
  return ok({
    kind: 'resize',
    id: id.value,
    width: width.value,
    height: height.value,
  })
}

export const toAction = (command: MapCommand): S.Action => {
  switch (command.kind) {
    case 'create':
      return S.updateObject(command.object)
    case 'delete':
      return S.removeObject(command.id)
    case 'move':
      return S.patchObject(command.id, { x: command.x, y: command.y })
    case 'resize':
      return S.patchObject(command.id, {
        width: command.width,
        height: command.height,
      })
    default: {
      const unknown: never = command
      throw new Error(`unknown map command: ${JSON.stringify(unknown)}`)
    }
  }
}

export type Parse = (state: S.State, input: ToolInput) => Result<MapCommand>

export type StepResult = Result<ReadonlyArray<S.MapObject>>

// Parses the input against the state that it changes, so the id of a new
// rectangle and the check of an existing id read the same state as the
// change. The result lists the rectangles after the change.
export const step =
  (parse: Parse, input: ToolInput) =>
  (state: S.State): readonly [S.State, StepResult] => {
    const command = parse(state, input)
    if (command.kind === 'error') return [state, command] as const
    const next = toAction(command.value)(state)
    return [next, ok(Array.from(next.objects.values()))] as const
  }
