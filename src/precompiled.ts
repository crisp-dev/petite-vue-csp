import { createAppWithEvaluator } from './app'
import { ExpressionEvaluator } from './types'

export type PrecompiledExpression = (scope: any) => any

const expressions: Record<string, PrecompiledExpression> = Object.create(null)

export const registerExpressions = (
  compiled: Record<string, PrecompiledExpression>
) => {
  Object.assign(expressions, compiled)
}

const evaluate: ExpressionEvaluator = (scope, exp) => {
  const expression = expressions[exp]
  if (!expression) {
    throw new Error(`Expression was not precompiled: "${exp}"`)
  }
  return expression(scope)
}

export const createApp = createAppWithEvaluator(evaluate)
export { nextTick } from './scheduler'
