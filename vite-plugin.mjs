import { parseExpressionAt } from 'acorn'
import { fullAncestor } from 'acorn-walk'
import MagicString from 'magic-string'
import { parseFragment } from 'parse5'

const staticTemplateRE = /\.static\.(?:pug|jade)$/
const staticModuleRE = /^\s*export default (.*);\s*$/s
const forAliasRE = /([\s\S]*?)\s+(?:in|of)\s+([\s\S]*)/
const interpolationRE = /\{\{([^]+?)\}\}/g

const supportedNodes = new Set([
  'ArrayExpression',
  'AssignmentExpression',
  'BinaryExpression',
  'CallExpression',
  'ChainExpression',
  'ConditionalExpression',
  'Identifier',
  'Literal',
  'LogicalExpression',
  'MemberExpression',
  'ObjectExpression',
  'Property',
  'SequenceExpression',
  'ThisExpression',
  'UnaryExpression',
  'UpdateExpression'
])

const isReference = (node, parent) => {
  if (!parent) return true
  if (parent.type === 'MemberExpression' && parent.property === node) {
    return parent.computed
  }
  if (parent.type === 'Property' && parent.key === node) {
    return parent.computed || parent.shorthand
  }
  return true
}

const compileExpression = (expression, id) => {
  let ast
  try {
    ast = parseExpressionAt(expression, 0, { ecmaVersion: 'latest' })
  } catch (error) {
    throw new Error(`${id}: cannot precompile "${expression}": ${error.message}`)
  }

  if (expression.slice(ast.end).trim()) {
    throw new Error(`${id}: unexpected tokens in expression "${expression}"`)
  }

  const code = new MagicString(expression)
  fullAncestor(ast, (node, _state, ancestors) => {
    if (!supportedNodes.has(node.type)) {
      throw new Error(
        `${id}: unsupported ${node.type} in expression "${expression}"`
      )
    }

    const parent = ancestors[ancestors.length - 2]
    if (node.type === 'ThisExpression') {
      code.overwrite(node.start, node.end, 'scope')
    } else if (node.type === 'Identifier' && isReference(node, parent)) {
      const replacement =
        parent && parent.type === 'Property' && parent.shorthand
          ? `${node.name}:scope.${node.name}`
          : `scope.${node.name}`
      code.overwrite(node.start, node.end, replacement)
    }
  })

  return `scope=>(${code.toString()})`
}

const collectInterpolation = (text, expressions) => {
  let lastIndex = 0
  let match
  const segments = []
  interpolationRE.lastIndex = 0

  while ((match = interpolationRE.exec(text))) {
    const leading = text.slice(lastIndex, match.index)
    if (leading) segments.push(JSON.stringify(leading))
    segments.push(`$s(${match[1]})`)
    lastIndex = match.index + match[0].length
  }

  if (!segments.length) return
  if (lastIndex < text.length) {
    segments.push(JSON.stringify(text.slice(lastIndex)))
  }
  expressions.add(segments.join('+'))
}

const collectExpressions = (html) => {
  const expressions = new Set()
  const visit = (node) => {
    if (node.nodeName === '#text') {
      collectInterpolation(node.value, expressions)
    }

    if (node.attrs) {
      for (const { name, value } of node.attrs) {
        if (name === 'v-for') {
          const match = value.match(forAliasRE)
          if (!match) throw new Error(`Invalid v-for expression: "${value}"`)
          expressions.add(match[2].trim())
        } else if (name === 'key') {
          expressions.add(JSON.stringify(value))
        } else if (
          value &&
          (name[0] === ':' || name[0] === '@' || name.startsWith('v-'))
        ) {
          expressions.add(value)
        }
      }
    }

    if (node.childNodes) node.childNodes.forEach(visit)
    if (node.content) visit(node.content)
  }

  visit(parseFragment(html))
  return expressions
}

export default function precompilePetiteVue() {
  return {
    name: 'petite-vue-csp-precompile',
    enforce: 'post',
    transform(code, id) {
      if (!staticTemplateRE.test(id)) return null

      const match = code.match(staticModuleRE)
      if (!match) {
        this.error(
          `${id}: petite-vue precompiler must run after rollup-plugin-pug`
        )
      }

      let html
      try {
        html = JSON.parse(match[1])
      } catch (error) {
        this.error(`${id}: cannot read compiled Pug HTML: ${error.message}`)
      }

      let expressions
      try {
        expressions = [...collectExpressions(html)]
      } catch (error) {
        this.error(`${id}: ${error.message}`)
      }

      if (!expressions.length) return null

      let registrations
      try {
        registrations = expressions
          .map(
            (expression) =>
              `${JSON.stringify(expression)}:${compileExpression(expression, id)}`
          )
          .join(',')
      } catch (error) {
        this.error(error.message)
      }

      return {
        code:
          `import{registerExpressions as __registerPetiteVueExpressions}` +
          `from"petite-vue-csp/precompiled";` +
          `__registerPetiteVueExpressions({${registrations}});` +
          code,
        map: null
      }
    }
  }
}
