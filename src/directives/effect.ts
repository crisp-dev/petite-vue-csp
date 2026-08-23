import { Directive } from '.'
import { nextTick } from '../scheduler'

export const effect: Directive = ({ el, ctx, exp, effect }) => {
  nextTick(() => effect(() => ctx.evaluate(ctx.scope, exp, el)))
}
