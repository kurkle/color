import { selectShard } from '../bench/shard.js'

// Sized like the suites of bench/compare.js, which cannot be imported here:
// it runs the benchmarks on import.
const sizes = [7, 7, 7, 7, 7, 7, 7, 7, 3, 2, 3, 3, 2, 2, 2, 3, 2, 3, 2, 3, 3]
const suites = sizes.map((length, id) => ({ id, length }))
const total = (shard) => shard.reduce((sum, suite) => sum + suite.length, 0)

describe('benchmark shards', () => {
  it('runs every suite in exactly one of two balanced shards', () => {
    const first = selectShard(suites, '1/2')
    const second = selectShard(suites, '2/2')

    expect([...first, ...second].map((s) => s.id).sort((a, b) => a - b)).toEqual(
      suites.map((s) => s.id)
    )
    expect(Math.abs(total(first) - total(second))).toBeLessThanOrEqual(3)
  })

  it('runs every suite without a shard setting', () => {
    expect(selectShard(suites, undefined)).toEqual(suites)
    expect(selectShard(suites, '')).toEqual(suites)
  })

  it.each(['0/2', '3/2', 'abc'])('rejects the shard setting %s', (spec) => {
    expect(() => selectShard(suites, spec)).toThrow('Invalid shard')
  })
})
