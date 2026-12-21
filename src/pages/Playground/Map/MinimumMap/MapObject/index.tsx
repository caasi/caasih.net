import React from 'react'
import type { MouseEvent } from 'react'
import cx from 'classnames'
import type { Box } from '../geometry'
import { makeTransformers } from '../transform'
import styles from './index.css'

function round(value: number) {
  return Math.floor(value * 100) / 100
}

type Props = Box & {
  readonly id: string
  readonly className?: string
  readonly screen: Box
  readonly viewport: Box
  readonly selected?: boolean
  readonly onMouseDown?: (e: MouseEvent<HTMLDivElement>) => void
  readonly onMouseUp?: (e: MouseEvent<HTMLDivElement>) => void
}

function MapObject({
  id,
  className = '',
  screen,
  viewport,
  selected = false,
  onMouseDown,
  onMouseUp,
  ...box
}: Props) {
  const classes = cx(styles.className, 'minmap-object', { selected }, className)
  const { toScreen } = makeTransformers(screen, viewport)
  const { x: left, y: top, width, height } = toScreen(box)
  const style = { left, top, width, height }

  return (
    <div
      id={id}
      className={classes}
      style={style}
      onMouseDown={onMouseDown}
      onMouseUp={onMouseUp}
    >
      <span>{`pos: (${round(left)}, ${round(top)})`}</span>
      <br />
      <span>{`dim: (${round(width)}, ${round(height)})`}</span>
    </div>
  )
}

export default MapObject
