import { expect, test } from 'vitest'

import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const workflow = readFileSync('.github/workflows/bench.yml', 'utf8')
const [benchmark, publish] = workflow.split('\n  publish:\n')
const validation = publish.match(/^ {8}run: \|\n((?: {10}.*\n)+)/m)[1]
const names = readFileSync('bench/comparison-names.txt', 'utf8').trimEnd().split('\n')

test('publisher validates the uploaded files before storing results', () => {
  expect(benchmark).toContain(
    'name: benchmark-results\n          path: |\n            hex.txt\n            compare.txt'
  )
  const artifactDirectory = `\${{ runner.temp }}/benchmark-results`
  const download = `name: benchmark-results\n          path: ${artifactDirectory}`
  expect(publish).toContain(download)
  expect(publish.indexOf(download)).toBeLessThan(publish.indexOf(validation))
  expect(publish).toContain(
    `working-directory: ${artifactDirectory}\n        run: |\n${validation}`
  )
  for (const file of ['hex.txt', 'compare.txt']) {
    const store = `output-file-path: ${artifactDirectory}/${file}`
    expect(publish).toContain(store)
    expect(publish.indexOf(validation)).toBeLessThan(publish.indexOf(store))
  }
})

test.each([
  ['all published names', names, 'hex fixture\n', 0],
  [
    'a replacement at the same row count',
    ['unexpected|library', ...names.slice(1)],
    'hex fixture\n',
    1,
  ],
  ['a duplicate at the same row count', [names[1], ...names.slice(1)], 'hex fixture\n', 1],
  ['a missing hex file', names, undefined, 1],
  ['an empty hex file', names, '', 1],
  ['a missing comparison file', undefined, 'hex fixture\n', 1],
  ['an empty comparison file', [], 'hex fixture\n', 1],
])('publisher checks %s', (_description, rows, hex, status) => {
  const directory = mkdtempSync(join(tmpdir(), 'benchmark-results-'))
  try {
    if (hex !== undefined) writeFileSync(join(directory, 'hex.txt'), hex)
    if (rows !== undefined) {
      writeFileSync(
        join(directory, 'compare.txt'),
        rows.map((name) => `${name} x 1,000 ops/sec \u00b11.00% (5 runs sampled)\n`).join('')
      )
    }

    const result = spawnSync('bash', ['-e', '-o', 'pipefail', '-c', validation], {
      cwd: directory,
      encoding: 'utf8',
      env: { ...process.env, GITHUB_WORKSPACE: process.cwd() },
    })
    expect(result.status, result.stderr).toBe(status)
    if (!hex) expect(result.stderr).toContain('Missing or empty benchmark output: hex.txt')
    else if (!rows?.length) {
      expect(result.stderr).toContain('Missing or empty benchmark output: compare.txt')
    }
  } finally {
    rmSync(directory, { force: true, recursive: true })
  }
})
