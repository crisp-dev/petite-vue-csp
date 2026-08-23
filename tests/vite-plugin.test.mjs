import assert from 'node:assert/strict'
import test from 'node:test'
import precompilePetiteVue from '../vite-plugin.mjs'

const transform = (html) => {
  const plugin = precompilePetiteVue()
  return plugin.transform.call(
    {
      error(message) {
        throw new Error(message)
      }
    },
    `export default ${JSON.stringify(html)};\n`,
    '/templates/example.static.pug'
  ).code
}

test('precompiles directives, loops and interpolations', () => {
  const code = transform(`
    <div v-if="$store.user?.active" :style="{ color: theme }">
      <span v-for="message in $store.messages">{{ message.text }}</span>
    </div>
  `)

  assert.match(code, /scope\.\$store\.user\?\.active/)
  assert.match(code, /\{\s*color:\s*scope\.theme\s*\}/)
  assert.match(code, /scope\.\$store\.messages/)
  assert.match(code, /scope\.\$s\(\s*scope\.message\.text\s*\)/)
  assert.match(code, /petite-vue-csp\/precompiled/)
})

test('preserves method receivers and object property names', () => {
  const code = transform(
    `<div :data-name="$render.format(user.name)" :class="{ active }"></div>`
  )

  assert.match(code, /scope\.\$render\.format\(scope\.user\.name\)/)
  assert.match(code, /active:scope\.active/)
  assert.doesNotMatch(code, /scope\.format/)
})

test('rejects unsupported dynamic functions', () => {
  assert.throws(
    () => transform(`<div :data-value="items.map(item => item.id)"></div>`),
    /unsupported ArrowFunctionExpression/
  )
})
