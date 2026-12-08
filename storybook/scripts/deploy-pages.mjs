/**
 * Publishes ONLY the built Storybook to GitHub Pages; no source code is pushed.
 *
 *   npm run deploy-pages     (builds first, then runs this)
 *
 * The Pages repo's main branch is replaced with the contents of storybook-static/
 * each time, so it never holds history or source.
 */
import path from 'node:path'
import fs from 'node:fs'
import os from 'node:os'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const { pagesRepo } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
const repoName = pagesRepo.replace(/\.git$/, '').split('/').pop()

const site = path.join(root, 'storybook-static')
if (!fs.existsSync(path.join(site, 'index.html'))) {
  console.error('storybook-static/ is missing; run npm run build-storybook first.')
  process.exit(1)
}

// Product code loads /images/… at the domain root; Pages serves this site under /<repo>/.
execFileSync(process.execPath, [path.join(here, 'rebase-static.mjs'), `/${repoName}/`], { stdio: 'inherit' })

// Copy into a throwaway folder so storybook-static/ never becomes a git repo.
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-pages-'))
fs.cpSync(site, work, { recursive: true })
fs.writeFileSync(path.join(work, '.nojekyll'), '') // Jekyll would drop files starting with _

const git = (...args) => execFileSync('git', args, { cwd: work, stdio: 'inherit' })
git('init', '-q', '-b', 'main')
git('add', '-A')
git('commit', '-q', '-m', `Deploy Storybook ${new Date().toISOString()}`)
git('push', '-f', pagesRepo, 'main')

fs.rmSync(work, { recursive: true, force: true })
console.log(`\nPushed. Live in 1–2 minutes at https://${pagesRepo.split('/')[3]}.github.io/${repoName}/`)
