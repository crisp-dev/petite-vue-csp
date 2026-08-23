import { Directive } from '.'
import { normalizeClass, normalizeStyle, isString } from '@vue/shared'

const forceAttrRE = /^(spellcheck|draggable|form|list|type)$/

export const bind: Directive<Element & { _class?: string }> = ({
  el,
  get,
  effect,
  arg
}) => {
  let prevValue: any

  // record static class
  if (arg === 'class') {
    el._class = el.className
  }

  effect(() => {
    let value = get()
    if (arg) {
      setProp(el, arg, value, prevValue)
    }
    prevValue = value
  })
}

const setProp = (
  el: Element & { _class?: string },
  key: string,
  value: any,
  prevValue?: any
) => {
  if (key === 'class') {
    el.setAttribute(
      'class',
      normalizeClass(el._class ? [el._class, value] : value) || ''
    )
  } else if (key === 'style') {
    value = normalizeStyle(value)
    const { style } = el as HTMLElement
    if (!value) {
      el.removeAttribute('style')
    } else if (!isString(value)) {
      for (const name in value) {
        style[name as any] = value[name] ?? ''
      }
      if (prevValue && !isString(prevValue)) {
        for (const name in prevValue) {
          if (value[name] == null) {
            style[name as any] = ''
          }
        }
      }
    }
  } else if (
    !(el instanceof SVGElement) &&
    key in el &&
    !forceAttrRE.test(key)
  ) {
    // @ts-ignore
    el[key] = value
    if (key === 'value') {
      // @ts-ignore
      el._value = value
    }
  } else if (value != null) {
    el.setAttribute(key, value)
  } else {
    el.removeAttribute(key)
  }
}
