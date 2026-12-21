import React, { PureComponent } from 'react'
import cx from 'classnames'
import type { Box } from '../geometry'
import { makeTransformers } from '../transform'
import styles from './index.css'

type Props = Box & {
  readonly id?: string
  readonly className?: string
  // TODO:
  //   should create a pre-rendering function instead of passing the
  //   viewport.
  readonly screen: Box
  readonly viewport: Box
}

class BoundingBox extends PureComponent<Props> {
  render() {
    const { id, className = '', screen, viewport, ...box } = this.props
    const classes = cx(styles.className, 'minmap-bounding-box', className)
    const { toScreen } = makeTransformers(screen, viewport)
    const { x: left, y: top, width, height } = toScreen(box)
    const style = { left, top, width, height }

    return <div id={id} className={classes} style={style} />
  }
}

export default BoundingBox
