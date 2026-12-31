import { expect, test } from 'vitest'

import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

// The script runs on import and its dependency is only installed under bench/,
// so it is evaluated here with a stub suite that records the cases.
function collectCases() {
  const cases = {}
  class Suite {
    add(name, fn, options) {
      expect(options, name).toEqual({ maxTime: 2.5, minSamples: 5 })
      cases[name] = fn
      return this
    }
    on() {
      return this
    }
    run() {
      return this
    }
  }
  const source = readFileSync('bench/hexbench.js', 'utf8')
  runInNewContext(source.replace("import benchmark from 'benchmark'", ''), {
    benchmark: { Suite },
  })
  return cases
}

test('hex benchmark cases parse the sample color', () => {
  const cases = collectCases()
  const array = [175, 8, 223, 136]
  const object = { a: 136, b: 223, g: 8, r: 175 }
  const results = Object.fromEntries(Object.entries(cases).map(([name, fn]) => [name, fn()]))

  expect(results).toEqual({
    map: array,
    'map obj': object,
    'parseInt +': array,
    'parseInt + shift': array,
    'parseInt + shift obj': object,
    'parseInt slice': array,
  })
})
