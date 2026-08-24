import { Directive } from '.'
import {
  normalizeClass,
  normalizeStyle,
  isString,
  isArray,
  hyphenate
} from '@vue/shared'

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
    } else if (isString(value)) {
      if (value !== prevValue) style.cssText = value
    } else {
      for (const name in value) {
        setStyle(style, name, value[name] ?? '')
      }
      if (prevValue && !isString(prevValue)) {
        for (const name in prevValue) {
          if (value[name] == null) {
            setStyle(style, name, '')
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

const importantRE = /\s*!important$/

const setStyle = (
  style: CSSStyleDeclaration,
  name: string,
  value: string | string[]
) => {
  if (isArray(value)) {
    value.forEach((item) => setStyle(style, name, item))
  } else if (name.startsWith('--')) {
    style.setProperty(name, value)
  } else if (importantRE.test(value)) {
    style.setProperty(
      hyphenate(name),
      value.replace(importantRE, ''),
      'important'
    )
  } else {
    style[name as any] = value
  }
}
