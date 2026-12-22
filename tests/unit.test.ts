import { spawnSync } from 'node:child_process'
import { expect, test } from 'vitest'

test.each([
  ['development', 'production', undefined],
  ['production', 'local', undefined],
  ['development', 'preview', '--remote'],
])('fixtures refuse %s %s %s', (NODE_ENV, target, flag) => {
  const targets = flag ? [target!, flag] : [target!]
  const result = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/fixtures.ts', ...targets],
    { env: { ...process.env, NODE_ENV }, encoding: 'utf8' })
  expect(result.status).toBe(1)
  expect(result.stderr).toContain('Refusing unsafe fixture target')
})
