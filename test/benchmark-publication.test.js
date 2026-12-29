import { expect, test } from 'vitest'

import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const workflow = readFileSync('.github/workflows/bench.yml', 'utf8')
const assembly = workflow.match(
  /- name: Assemble benchmark outputs\n[\s\S]*? {8}run: \|\n([\s\S]*?)(?= {6}- name:)/
)[1]
const names = readFileSync('bench/comparison-names.txt', 'utf8').trimEnd().split('\n')

test.each([
  ['all published names', names, 0],
  ['a replacement at the same row count', ['unexpected|library', ...names.slice(1)], 1],
])('comparison publisher validates %s', (_description, rows, status) => {
  const directory = mkdtempSync(join(tmpdir(), 'benchmark-results-'))
  try {
    mkdirSync(join(directory, 'benchmark-hex'))
    writeFileSync(join(directory, 'benchmark-hex', 'hex.txt'), 'hex fixture\n')
    for (const index of [0, 1, 2]) {
      const shard = join(directory, `benchmark-compare-${index}`)
      mkdirSync(shard)
      writeFileSync(
        join(shard, 'compare.txt'),
        rows
          .filter((_, row) => row % 3 === index)
          .map((name) => `${name} x 1,000 ops/sec \u00b11.00% (5 runs sampled)\n`)
          .join('')
      )
    }

    const result = spawnSync('bash', ['-e', '-o', 'pipefail', '-c', assembly], {
      cwd: directory,
      encoding: 'utf8',
      env: { ...process.env, GITHUB_WORKSPACE: process.cwd() },
    })
    expect(result.status, result.stderr).toBe(status)
  } finally {
    rmSync(directory, { force: true, recursive: true })
  }
})
