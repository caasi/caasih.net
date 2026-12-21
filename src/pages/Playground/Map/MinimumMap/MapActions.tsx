import React, { Fragment } from 'react'
import { MapContext } from './context'

function MapActions() {
  return (
    <div>
      <MapContext.Consumer>
        {({ actions, screen, viewport }) => {
          const scale = viewport.width / screen.width
          return (
            <Fragment>
              <button onClick={() => actions.scaleViewport(scale - 0.1)}>
                +
              </button>
              <button onClick={() => actions.scaleViewport(scale + 0.1)}>
                -
              </button>
            </Fragment>
          )
        }}
      </MapContext.Consumer>
    </div>
  )
}

export default MapActions
