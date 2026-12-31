import benchmark from 'benchmark'
import color from 'chartjs-color'
import chroma from 'chroma-js'
import parse from 'color-parse'
import parser from 'color-parser'
import colorString from 'color-string'
import tinycolor from 'tinycolor2'

import kcolor from '../dist/color.esm.js'

const { get: ostring } = colorString

const parsedStrings = [
  '#d6F',
  '#AABB',
  '#555555',
  '#a7a7a779',
  'rgb(255, 0, 0)',
  'rgba(255, 0, 0, 0.5)',
  'hsla(240, 100, 60, 0.5)',
  'blue',
]

const parsers = {
  '@kurkle/color': kcolor,
  'chartjs-color': color,
  'chroma-js': chroma,
  'color-parse': parse,
  'color-parser': parser,
  'color-string': ostring,
  tinycolor2: tinycolor,
}

const called = ['tinycolor2', 'chroma-js', 'color-parse', 'color-parser', 'color-string']
const constructed = new Set(['@kurkle/color', 'chartjs-color'])
const manipulators = ['@kurkle/color', 'chroma-js', 'chartjs-color']

const options = {
  initCount: 1,
  maxTime: 1,
  minSamples: 5,
}

const cycle = (event) => {
  if (!event.target.error) {
    console.log(`${event.target}`)
    // Force garbage collection between benchmarks if available
    global.gc?.()
  }
}

const benchmarkSuites = []

// parsing suites

for (const str of parsedStrings) {
  const suite = new benchmark.Suite()

  for (const lib of constructed) {
    suite.add(
      `parse ${str}|${lib}`,
      () => {
        const c = new parsers[lib](str)
        if (!c) {
          throw new Error('failed')
        }
      },
      options
    )
  }

  for (const lib of called) {
    suite.add(
      `parse ${str}|${lib}`,
      () => {
        const c = parsers[lib](str)
        if (!c) {
          throw new Error('failed')
        }
      },
      options
    )
  }

  benchmarkSuites.push(suite)
}

// manipulation suites

const manipulationParams = {
  alpha: [0.5],
  clearer: [0.5],
  clone: [],
  darken: [0, 1],
  desaturate: [0.5],
  hexString: [],
  hslString: [],
  lighten: [0, 1],
  mix: ['#33333380', 0.5],
  negate: [],
  opaquer: [0.5],
  rgbString: [],
  saturate: [0.5],
}

const manupulatedColors = {
  alpha: '#aaaaaa',
  darken: '#aaaaaa',
  lighten: '#aaaaaa',
  mix: '#aaaaaa',
  negate: 'rgb(0, 100, 255)',
}

const parserFn = (lib, input) =>
  constructed.has(lib) ? new parsers[lib](input) : parsers[lib](input)

for (const fn of Object.keys(manipulationParams)) {
  const suite = new benchmark.Suite()
  const args = manipulationParams[fn]
  const input = manupulatedColors[fn] ?? 'hsl(100, 50%, 50%)'

  for (const lib of manipulators) {
    const instance = parserFn(lib, input)

    if (!(fn in instance)) {
      continue
    } // not supported

    const instanceArgs = args.map((arg) => (typeof arg === 'string' ? parserFn(lib, arg) : arg))

    suite.add(
      `${fn}|${lib}`,
      () => {
        instance[fn](...instanceArgs)
      },
      options
    )
  }
  benchmarkSuites.push(suite)
}

// run the suites
const { COMPARISON_SHARD_INDEX, COMPARISON_SHARD_COUNT } = process.env
const shardIndex = Number(COMPARISON_SHARD_INDEX ?? '0')
const shardCount = Number(COMPARISON_SHARD_COUNT ?? '1')

if (
  (COMPARISON_SHARD_INDEX !== undefined || COMPARISON_SHARD_COUNT !== undefined) &&
  (!/^\d+$/.test(COMPARISON_SHARD_INDEX ?? '') ||
    !/^\d+$/.test(COMPARISON_SHARD_COUNT ?? '') ||
    !Number.isSafeInteger(shardIndex) ||
    !Number.isSafeInteger(shardCount) ||
    shardIndex >= shardCount)
) {
  throw new Error(
    'Set both COMPARISON_SHARD_INDEX and COMPARISON_SHARD_COUNT with 0 <= index < count'
  )
}

const filter = process.argv[2]
const filterFn = filter ? (bench) => bench.name.startsWith(filter) : () => true

// Run suites in sequence with async/await to prevent memory pressure
// This is more efficient than running all suites in parallel
for (const [index, suite] of benchmarkSuites.entries()) {
  if (index % shardCount !== shardIndex) continue
  // A suite without matching benchmarks never emits 'complete', so skip it
  const selected = suite.filter(filterFn)
  if (selected.length === 0) continue
  // List the names that would be published, without timing them
  if (process.env.COMPARISON_LIST) {
    selected.forEach((bench) => {
      try {
        bench.fn()
        console.log(bench.name)
      } catch {
        // A library that cannot handle the case is not published either
      }
    })
    continue
  }
  await new Promise((resolve) => {
    selected
      .on('cycle', cycle)
      .on('complete', () => resolve())
      .run({ async: true })
  })
}
