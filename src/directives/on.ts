import { Directive } from '.'
import { listen } from '../utils'

// same as vue 2
const simplePathRE =
  /^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*|\['[^']*?']|\["[^"]*?"]|\[\d+]|\[[A-Za-z_$][\w$]*])*$/

export const on: Directive = ({ el, get, exp, arg, ctx, modifiers }) => {
  if (!arg) {
    if (import.meta.env.DEV) {
      console.error(`v-on="obj" syntax is not supported in petite-vue.`)
    }
    return
  }

  var handler = (e: any) => {
    if (simplePathRE.test(exp)) {
      get(`${exp}`)(e);
    } else {
      ctx.scope.$event = e;
      get(`${exp}`);
      delete ctx.scope.$event;
    }
  };

  if (modifiers) {
    const raw = handler
    handler = (e: Event) => {
      if (modifiers.stop) e.stopPropagation()
      if (modifiers.prevent) e.preventDefault()
      return raw(e)
    }
  }

  listen(el, arg, handler)
}
