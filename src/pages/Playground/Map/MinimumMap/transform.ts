import type { Box } from './geometry'

export type Transformers = {
  readonly toScreen: (box: Partial<Box>) => Box
  readonly toGlobal: (box: Partial<Box>) => Box
}

export const makeTransformers = (screen: Box, viewport: Box): Transformers => ({
  toScreen: ({ x = 0, y = 0, width = 0, height = 0 }) => {
    const scaleX = screen.width / viewport.width
    const scaleY = screen.height / viewport.height
    return {
      x: (x - viewport.x) * scaleX,
      y: (y - viewport.y) * scaleY,
      width: width * scaleX,
      height: height * scaleY,
    }
  },
  toGlobal: ({ x = 0, y = 0, width = 0, height = 0 }) => {
    const scaleX = viewport.width / screen.width
    const scaleY = viewport.height / screen.height
    return {
      x: x * scaleX + viewport.x,
      y: y * scaleY + viewport.y,
      width: width * scaleX,
      height: height * scaleY,
    }
  },
})
