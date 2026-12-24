// Picks the suites one CI job runs. A suite is never split, so all libraries of
// one case are measured on the same runner.
export function selectShard(suites, spec) {
  if (!spec) return suites

  const [, index, count] = (/^(\d+)\/(\d+)$/.exec(spec) ?? []).map(Number)
  if (!(index >= 1 && index <= count)) {
    throw new Error(`Invalid shard "${spec}", expected <index>/<count>, e.g. 1/2`)
  }

  const shards = Array.from({ length: count }, () => ({ size: 0, suites: [] }))
  for (const suite of suites) {
    const smallest = shards.reduce((a, b) => (b.size < a.size ? b : a), shards[0])
    smallest.suites.push(suite)
    smallest.size += suite.length
  }
  return shards[index - 1].suites
}
