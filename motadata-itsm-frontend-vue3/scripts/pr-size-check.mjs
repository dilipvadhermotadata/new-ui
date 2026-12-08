#!/usr/bin/env node
// PR size gate. Only "reviewable" code sets the level; tests are reported for
// information and generated/asset files are excluded, so coverage never pushes a PR over.
//
//   node scripts/pr-size-check.mjs [target=origin/master] [source=HEAD] [--json]
//
// Exit 1 on "block". In Azure Pipelines (TF_BUILD set) a "warn" marks the run
// SucceededWithIssues instead of failing it. --json adds the per-file list,
// whitespace-only files and branch age that /review-pr uses.
import { execFileSync } from 'node:child_process'

const LIMITS = {
  warn: { reviewLines: 400, reviewFiles: 25 },
  block: { reviewLines: 1000, reviewFiles: 50 },
}

const EXCLUDED = [
  /(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml)$/,
  /(^|\/)__snapshots__\/|\.snap$/,
  /(^|\/)locale\//,
  /^src\/assets\/icons\//,
  /\.(svg|png|jpe?g|gif|webp|ico|woff2?|ttf|eot|map)$/,
  /\.min\.(js|css)$/,
]
const TEST = /(^|\/)(__tests__|__mocks__|e2e|tests?)\/|\.(test|spec)\.[cm]?[jt]sx?$/

const args = process.argv.slice(2)
const asJson = args.includes('--json')
const [target = 'origin/master', source = 'HEAD'] = args.filter((a) => !a.startsWith('--'))

const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28 }).trim()

// numstat reports renames as "dir/{old => new}/f.js" or "old.js => new.js"
const newPath = (p) =>
  p
    .replace(/\{[^}]* => ([^}]*)\}/, '$1')
    .replace(/^.* => /, '')
    .replace(/\/\//g, '/')

const numstat = (...flags) =>
  git('diff', '--numstat', '-M', ...flags, base, source)
    .split('\n')
    .filter(Boolean)
    .map((row) => {
      const [add, del, ...rest] = row.split('\t')
      const lines = (add === '-' ? 0 : Number(add)) + (del === '-' ? 0 : Number(del))
      return { path: newPath(rest.join('\t')), lines }
    })

const base = git('merge-base', target, source)
const addedPaths = new Set(
  git('diff', '--name-only', '--diff-filter=A', '-M', base, source).split('\n').filter(Boolean)
)
const totals = {
  review: { files: 0, lines: 0, newFiles: 0, newLines: 0 },
  test: { files: 0, lines: 0 },
  excluded: { files: 0, lines: 0 },
}
const files = []

for (const { path, lines } of numstat()) {
  const kind = EXCLUDED.some((re) => re.test(path))
    ? 'excluded'
    : TEST.test(path)
      ? 'test'
      : 'review'
  const added = addedPaths.has(path)
  totals[kind].files++
  totals[kind].lines += lines
  if (kind === 'review' && added) {
    totals.review.newFiles++
    totals.review.newLines += lines
  }
  files.push({ path, kind, lines, added })
}

const breaches = (lim) =>
  [
    totals.review.lines > lim.reviewLines &&
      `${totals.review.lines} reviewable lines (> ${lim.reviewLines})`,
    totals.review.files > lim.reviewFiles &&
      `${totals.review.files} reviewable files (> ${lim.reviewFiles})`,
  ].filter(Boolean)

const blockReasons = breaches(LIMITS.block)
const warnReasons = breaches(LIMITS.warn)
const level = blockReasons.length ? 'block' : warnReasons.length ? 'warn' : 'ok'
const reasons = level === 'block' ? blockReasons : warnReasons

if (asJson) {
  // Files whose only change is whitespace: they vanish from a -w diff.
  const changedIgnoringSpace = new Set(
    numstat('-w')
      .filter((f) => f.lines > 0)
      .map((f) => f.path)
  )
  const whitespaceOnly = files
    .filter((f) => f.lines > 0 && !changedIgnoringSpace.has(f.path))
    .map((f) => f.path)
  const firstCommit = git('log', '--format=%at', '--reverse', `${base}..${source}`).split('\n')[0]
  const branchAgeDays = firstCommit
    ? Math.floor((Date.now() / 1000 - Number(firstCommit)) / 86400)
    : 0
  const commits = Number(git('rev-list', '--count', `${base}..${source}`))
  console.log(
    JSON.stringify({
      level,
      reasons,
      limits: LIMITS,
      ...totals,
      base,
      commits,
      branchAgeDays,
      whitespaceOnly,
      files,
    })
  )
} else {
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
  const row = (label, t) =>
    `  ${label.padEnd(11)}${String(t.lines).padStart(7)} lines in ${plural(t.files, 'file')}`
  const { newFiles, newLines } = totals.review
  console.log(`PR size: ${level.toUpperCase()}`)
  console.log(
    row('reviewable', totals.review) +
      (newFiles ? `  (${newLines} of them in ${plural(newFiles, 'new file')})` : '')
  )
  console.log(row('tests', totals.test))
  console.log(row('excluded', totals.excluded) + '  (lockfiles, snapshots, locale, icons, assets)')
  const top = files
    .filter((f) => f.kind === 'review')
    .sort((a, b) => b.lines - a.lines)
    .slice(0, 5)
  if (top.length) {
    const list = top.map((f) => `    ${String(f.lines).padStart(6)}  ${f.path}`).join('\n')
    console.log('  largest reviewable files:\n' + list)
  }
  if (reasons.length) console.log(`  over limit: ${reasons.join('; ')}`)
  if (level === 'block') {
    console.log(
      '  Split this PR, or ask a tech lead to complete it with "Override branch policies" and a reason.'
    )
  }
  if (level === 'warn') {
    console.log('  Say in the PR description why this could not be split. Two reviewers required.')
  }
}

// PR_SIZE_ENFORCE=false reports hard-limit breaches as warnings (rollout week 2).
const enforce = process.env.PR_SIZE_ENFORCE !== 'false'
const inPipeline = Boolean(process.env.TF_BUILD)
if (level === 'block' && enforce) {
  if (inPipeline) {
    console.log(`##vso[task.logissue type=error]PR size over hard limit: ${reasons.join('; ')}`)
  }
  process.exitCode = 1
} else if (level !== 'ok' && inPipeline) {
  const kind = level === 'block' ? 'hard limit (not enforced yet)' : 'target'
  console.log(`##vso[task.logissue type=warning]PR size over ${kind}: ${reasons.join('; ')}`)
  console.log('##vso[task.complete result=SucceededWithIssues;]')
}
