import { cpSync, mkdirSync, rmSync, symlinkSync } from 'node:fs'
import { join } from 'node:path'

// A copy, not a link: Node resolves an import from a file's real path, so a
// linked chart.js would find the published @kurkle/color in the root
// node_modules instead of the one linked beside it here.
const here = import.meta.dirname
const root = join(here, '..', '..')
const modules = join(here, 'node_modules')

rmSync(modules, { force: true, recursive: true })
mkdirSync(join(modules, '@kurkle'), { recursive: true })
cpSync(join(root, 'node_modules', 'chart.js'), join(modules, 'chart.js'), { recursive: true })
symlinkSync(root, join(modules, '@kurkle', 'color'), 'junction')
