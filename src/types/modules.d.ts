// Declarations for the JavaScript modules that the TypeScript pages import.
// Each one lists only the props that a TypeScript caller uses: add a prop
// here when a caller needs it.

declare module '*.css' {
  // css-loader with `modules: true`: a class name in the file maps to its
  // generated name.
  const styles: { readonly [className: string]: string }
  export default styles
}

declare module 'react-helmet' {
  import type { ComponentType, ReactNode } from 'react'
  export const Helmet: ComponentType<{ children?: ReactNode }>
}

declare module 'react-dom/server' {
  import type { ReactElement } from 'react'
  export function renderToString(element: ReactElement): string
}

declare module 'components/Article' {
  import type { ComponentType, ReactNode } from 'react'
  const Article: ComponentType<{
    id?: string
    className?: string
    children?: ReactNode
  }>
  export default Article
}

declare module 'components/CreativeCommons' {
  import type { ComponentType } from 'react'
  const CreativeCommons: ComponentType<{
    className?: string
    version?: '4.0' | '3.0' | '2.5' | '2.0' | '1.0'
    type?: 'by' | 'by-sa' | 'by-nd' | 'by-nc' | 'by-nc-sa' | 'by-nc-nd'
    size?: 'normal' | 'compact'
  }>
  export default CreativeCommons
}
