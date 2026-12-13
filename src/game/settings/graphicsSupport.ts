export type GraphicsIssue = 'unsupported' | 'context_creation' | 'context_lost' | 'initialization'

export const GRAPHICS_MESSAGES: Record<GraphicsIssue, string> = {
  unsupported: 'This browser does not support WebGL 2.',
  context_creation: 'The browser could not create a WebGL 2 context.',
  context_lost: 'The browser lost the 3D graphics context.',
  initialization: 'The 3D scene could not finish loading.',
}

export function supportsWebGL2(): boolean {
  return typeof window.WebGL2RenderingContext !== 'undefined'
}

export class GraphicsError extends Error {
  readonly issue: GraphicsIssue

  constructor(issue: GraphicsIssue, options?: ErrorOptions) {
    super(GRAPHICS_MESSAGES[issue], options)
    this.issue = issue
  }
}
