import assert from 'node:assert/strict'
import test from 'node:test'
import precompilePetiteVue from '../vite-plugin.mjs'

const transform = (html, options) => {
  const plugin = precompilePetiteVue(options)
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
  assert.match(code, /v-if=\\"p0\\"/)
  assert.match(code, /v-for=\\"message in p2\\"/)
  assert.doesNotMatch(code, /v-if=\\"\$store/)
})

test('preserves method receivers and object property names', () => {
  const code = transform(
    `<div :data-name="$render.format(user.name)" :class="{ active }"></div>`
  )

  assert.match(code, /scope\.\$render\.format\(scope\.user\.name\)/)
  assert.match(code, /active:scope\.active/)
  assert.doesNotMatch(code, /scope\.format/)
})

test('can preserve expression names in generated HTML', () => {
  const code = transform(
    `<div v-if="$store.user.active">{{ user.name }}</div>`,
    { compress: false }
  )

  assert.match(code, /v-if=\\"\$store\.user\.active\\"/)
  assert.match(code, /\{\{ user\.name \}\}/)
  assert.match(code, /"\$store\.user\.active":scope/)
  assert.doesNotMatch(code, /v-if=\\"p0\\"/)
})

test('rejects unsupported dynamic functions', () => {
  assert.throws(
    () => transform(`<div :data-value="items.map(item => item.id)"></div>`),
    /unsupported ArrowFunctionExpression/
  )
})

test('precompiles v-for keys in compressed and uncompressed templates', () => {
  const html = `<span v-for="message in messages" :key="message.fingerprint"></span>`
  const compressed = transform(html)
  assert.match(compressed, /scope\.message\.fingerprint/)
  assert.ok(compressed.includes(':key=\\"p1\\"'))

  const uncompressed = transform(html, { compress: false })
  assert.ok(uncompressed.includes(':key=\\"message.fingerprint\\"'))
  assert.match(uncompressed, /scope\.message\.fingerprint/)
})
