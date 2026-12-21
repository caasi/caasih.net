import React, { Component } from 'react'
import cx from 'classnames'
import type { Point } from './geometry'
import * as S from './state'
import { MapContext } from './context'
import type { Actions } from './context'
import MapObject from './MapObject'
import BoundingBox from './BoundingBox'
import MapActions from './MapActions'
import styles from './index.css'

type Props = {
  readonly id?: string
  readonly className?: string
}

const isSamePoint = (a: Point, b: Point) =>
  Math.abs(a.x - b.x) < Number.EPSILON && Math.abs(a.y - b.y) < Number.EPSILON

class MinimumMap extends Component<Props, S.State> {
  state: S.State = S.init(640, 480)()

  private readonly actions: Actions = {
    scaleViewport: (scale) => this.setState(S.scaleViewport(scale)),
    dragViewportStart: (pt) => this.setState(S.dragViewportStart(pt)),
    dragViewportEnd: () => this.setState(S.dragViewportEnd()),
    dragViewportMove: (pt) => this.setState(S.dragViewportMove(pt)),
    select: (obj) => this.setState(S.select(obj)),
    unselect: (obj) => this.setState(S.unselect(obj)),
    dragStart: (pt) => this.setState(S.dragStart(pt)),
    dragEnd: () => this.setState(S.dragEnd()),
    dragMove: (pt) => this.setState(S.dragMove(pt)),
  }

  render() {
    const { id, className = '' } = this.props
    const classes = cx(styles.className, 'playground-minmap', className)
    const { actions } = this
    const {
      screen,
      viewport,
      viewportDrag,
      objects,
      selection,
      boundingBox,
      objectDrag,
    } = this.state

    return (
      <div id={id} className={classes}>
        <div
          className={styles.content}
          onMouseDown={(e) => {
            actions.dragViewportStart({ x: -e.clientX, y: -e.clientY })
          }}
          onMouseMove={(e) => {
            if (viewportDrag.kind === 'dragging') {
              actions.dragViewportMove({ x: -e.clientX, y: -e.clientY })
            }
            if (objectDrag.kind === 'dragging') {
              actions.dragMove({ x: e.clientX, y: e.clientY })
            }
          }}
          onMouseUp={() => {
            actions.dragViewportEnd()
          }}
        >
          {Array.from(objects.values()).map((o) => {
            const isSelected = selection.includes(o.id)

            return (
              <MapObject
                {...o}
                key={o.id}
                screen={screen}
                viewport={viewport}
                selected={isSelected}
                onMouseDown={(e) => {
                  e.stopPropagation()

                  actions.dragStart({ x: e.clientX, y: e.clientY })
                }}
                onMouseUp={(e) => {
                  e.stopPropagation()

                  const pt = { x: e.clientX, y: e.clientY }
                  const drag = this.state.objectDrag
                  actions.dragEnd()

                  if (drag.kind === 'dragging' && isSamePoint(drag.start, pt)) {
                    isSelected ? actions.unselect(o) : actions.select(o)
                  }
                }}
              />
            )
          })}
          <BoundingBox {...boundingBox} screen={screen} viewport={viewport} />
        </div>
        <MapContext.Provider value={{ ...this.state, actions }}>
          <MapActions />
        </MapContext.Provider>
      </div>
    )
  }
}

export default MinimumMap
