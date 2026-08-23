import { parseExpressionAt } from 'acorn'
import { fullAncestor } from 'acorn-walk'
import MagicString from 'magic-string'
import { parseFragment, serialize } from 'parse5'

const staticTemplateRE = /\.static\.(?:pug|jade)$/
const staticModuleRE = /^\s*export default (.*);\s*$/s
const forAliasRE = /([\s\S]*?)\s+(in|of)\s+([\s\S]*)/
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

const makeInterpolationExpression = (text) => {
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
  return segments.join('+')
}

const precompileHtml = (html, getId, compress) => {
  const expressions = new Map()
  const fragment = parseFragment(html)
  const visit = (node) => {
    if (node.nodeName === '#text') {
      const expression = makeInterpolationExpression(node.value)
      if (expression) {
        if (compress) {
          const expressionId = getId(expression)
          node.value = `{{${expressionId}}}`
          expressions.set(`$s(${expressionId})`, expression)
        } else {
          expressions.set(expression, expression)
        }
      }
    }

    if (node.attrs) {
      for (const attribute of node.attrs) {
        const { name, value } = attribute
        if (name === 'v-for') {
          const match = value.match(forAliasRE)
          if (!match) throw new Error(`Invalid v-for expression: "${value}"`)
          const expression = match[3].trim()
          if (compress) {
            const expressionId = getId(expression)
            attribute.value = `${match[1].trim()} ${match[2]} ${expressionId}`
            expressions.set(expressionId, expression)
          } else {
            expressions.set(expression, expression)
          }
        } else if (
          value &&
          (name[0] === ':' || name[0] === '@' || name.startsWith('v-'))
        ) {
          if (compress) {
            const expressionId = getId(value)
            attribute.value = expressionId
            expressions.set(expressionId, value)
          } else {
            expressions.set(value, value)
          }
        }
      }
    }

    if (node.childNodes) node.childNodes.forEach(visit)
    if (node.content) visit(node.content)
  }

  visit(fragment)
  return {
    expressions,
    html: serialize(fragment)
  }
}

export default function precompilePetiteVue(options = {}) {
  const compress = options.compress !== false
  const expressionIds = new Map()
  const getId = (expression) => {
    let expressionId = expressionIds.get(expression)
    if (!expressionId) {
      expressionId = `p${expressionIds.size.toString(36)}`
      expressionIds.set(expression, expressionId)
    }
    return expressionId
  }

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

      let result
      try {
        result = precompileHtml(html, getId, compress)
      } catch (error) {
        this.error(`${id}: ${error.message}`)
      }

      if (!result.expressions.size) return null

      let registrations
      try {
        registrations = [...result.expressions]
          .map(
            ([expressionId, expression]) =>
              `${JSON.stringify(expressionId)}:${compileExpression(expression, id)}`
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
          `export default ${JSON.stringify(result.html)};\n`,
        map: null
      }
    }
  }
}
