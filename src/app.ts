import { Block } from './block'
import { Directive } from './directives'
import { bindContextMethods, createContext } from './context'
import { toDisplayString } from './directives/text'
import { nextTick } from './scheduler'
import { ExpressionEvaluator, PetiteVueImports } from './types'

export const createAppWithEvaluator = (evaluate: ExpressionEvaluator) => (
  imports: PetiteVueImports,
  initialData?: any
) => {
  // root context
  const ctx = createContext(imports, evaluate)
  if (initialData) {
    ctx.scope = imports.reactive(initialData)
    bindContextMethods(ctx.scope)
  }

  // global internal helpers
  ctx.scope.$s = toDisplayString
  ctx.scope.$nextTick = nextTick

  let rootBlocks: Block[]

  return {
    directive(name: string, def?: Directive) {
      if (def) {
        ctx.dirs[name] = def
        return this
      } else {
        return ctx.dirs[name]
      }
    },

    mount(el?: string | Element | null) {
      if (typeof el === 'string') {
        el = document.querySelector(el)
        if (!el) {
          import.meta.env.DEV &&
            console.error(`selector ${el} has no matching element.`)
          return
        }
      }

      el = el || document.documentElement

      if (import.meta.env.DEV && el === document.documentElement) {
        console.warn(
          `Mounting on documentElement - this is non-optimal as petite-vue ` +
            `will be forced to crawl the entire page's DOM.`
        )
      }

      rootBlocks = [new Block(el, ctx, true)]
      return this
    },

    unmount() {
      rootBlocks.forEach((block) => block.teardown())
    }
  }
}
