import { createAppWithEvaluator } from './app'
import { evaluate } from './eval'

export const createApp = createAppWithEvaluator(evaluate)
export { nextTick } from './scheduler'
