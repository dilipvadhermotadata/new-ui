/**
 * Renders the variant rules (rules.js):
 *   rulesSection(doc, kind)   "Rules: which variant for which use case", the last
 *                             section of both suggested tabs, with Copy as Markdown
 *   devSuggestedPage(id)      the whole DEV SUGGESTED page (shown by
 *                             stories/_shared/dev-library.js in place of our page)
 *   rulesStory(id)            the last story of a component file: the CODE
 *                             SUGGESTED rules at the bottom of its docs page
 *   rulesMarkdown(doc, kind)  the rules as Markdown, to hand over
 */
import { h, defineComponent, ref } from 'vue'
import { rulesFor } from './rules'
import { designMode, markSwitchable } from './switch/mode'

const fmt = (n) => Number(n).toLocaleString('en-US')
const KIND = {
  dev: { tab: 'DEV SUGGESTED', base: 'the developers’ library (motadata-ui-storybook), no new components' },
  code: { tab: 'CODE SUGGESTED', base: 'the suggested design system' },
}

export function rulesMarkdown(doc, kind) {
  const k = KIND[kind]
  const lines = [
    `# ${doc.component} rules (${k.tab})`,
    '',
    `Based on ${k.base}. Follow these rules on every screen so the same use case always looks the same.`,
    '',
    '## Which variant for which use case',
    '',
    '| Use case | Where | Write | Do not use |',
    '| --- | --- | --- | --- |',
    ...doc.useCases.map((u) => `| ${u.title} | ${u.where || ''} | \`${u.code.replace(/\n/g, ' ').replace(/\|/g, '\\|')}\` | ${u.avoid || ''} |`),
    '',
    '## Rules',
    '',
    ...doc.rules.map((r, i) => `${i + 1}. ${r}`),
  ]
  if (doc.issues?.length) lines.push('', '## Known library issues', '', ...doc.issues.map((t) => `- ${t}`))
  if (doc.retire?.length) {
    lines.push('', '## Stop using', '', '| Today | Use instead |', '| --- | --- |', ...doc.retire.map((r) => `| ${r.from} | ${r.to} |`))
  }
  return lines.join('\n') + '\n'
}

const CopyButton = defineComponent({
  props: { text: String, file: String },
  setup(props) {
    const done = ref('')
    const copy = async () => {
      try {
        await navigator.clipboard.writeText(props.text)
      } catch {
        const t = document.createElement('textarea')
        t.value = props.text
        document.body.appendChild(t)
        t.select()
        document.execCommand('copy')
        t.remove()
      }
      done.value = 'Copied'
      setTimeout(() => (done.value = ''), 1500)
    }
    const download = () => {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([props.text], { type: 'text/markdown' }))
      a.download = props.file
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    }
    return () =>
      h('div', { class: 'rl-actions' }, [
        h('button', { type: 'button', class: 'rl-btn', onClick: copy }, done.value || 'Copy rules as Markdown'),
        h('button', { type: 'button', class: 'rl-btn', onClick: download }, `Download ${props.file}`),
      ])
  },
})

/** The last section of a suggested tab. */
export function rulesSection(doc, kind) {
  const k = KIND[kind]
  return h('section', { class: 'vs-section rl-section', id: `rules-${kind}` }, [
    h('div', { class: 'rl-head' }, [
      h('div', null, [
        h('div', { class: 'sg-eyebrow' }, `${k.tab} · rules`),
        h('div', { class: 'rl-title' }, `Rules for ${doc.component}: which variant for which use case`),
        h('div', { class: 'vs-section-hint' }, `For UX designers and developers. Based on ${k.base}. Follow them on every screen so the same use case always looks the same.`),
      ]),
      h(CopyButton, { text: rulesMarkdown(doc, kind), file: `${doc.component.replace(/[<>\s]/g, '').replace(/searchable$/, '')}-${kind}-rules.md` }),
    ]),
    h('div', { class: 'rl-table' }, [
      h('div', { class: 'rl-row rl-row--head' }, ['Use case', 'Looks like', 'Write this', 'Do not use'].map((c) => h('div', null, c))),
      ...doc.useCases.map((u) =>
        h('div', { class: 'rl-row' }, [
          h('div', { class: 'uc-case' }, [h('b', null, u.title), u.where ? h('div', { class: 'uc-where' }, u.where) : null]),
          h('div', { class: 'uc-cell uc-suggested' }, [u.use()]),
          h('pre', { class: 'rl-code' }, u.code),
          h('div', { class: 'rl-avoid' }, u.avoid || '—'),
        ])
      ),
    ]),
    doc.issues?.length ? h('div', { class: 'rl-issues' }, [h('b', null, 'Known library issue: '), ...doc.issues.map((t) => h('span', null, t))]) : null,
    h('ol', { class: 'rl-list' }, doc.rules.map((r) => h('li', null, r))),
  ])
}

/** The whole DEV SUGGESTED page for a component. */
export function devSuggestedPage(id) {
  const doc = rulesFor(id)?.dev
  if (!doc) return h('div', { class: 'vs-page' }, 'No DEV SUGGESTED page for this component yet.')
  const changed = doc.useCases.filter((u) => u.today).length
  return h('div', { class: 'vs-page' }, [
    h('div', { class: 'vs-sheet sg-sheet' }, [
      h('div', { class: 'vs-header' }, [
        h('div', { class: 'sg-eyebrow' }, 'DEV SUGGESTED · the developers’ library, made consistent'),
        h('div', { class: 'vs-title' }, [h('code', null, doc.component)]),
        h('div', { class: 'vs-intro' }, doc.summary),
        h('div', { class: 'sg-compare' }, [
          h('div', { class: 'sg-compare-cell sg-compare-cell--before' }, [h('div', { class: 'sg-compare-label' }, 'DEV today'), h('div', null, doc.today)]),
          h('div', { class: 'sg-arrow', 'aria-hidden': 'true' }, '→'),
          h('div', { class: 'sg-compare-cell sg-compare-cell--after' }, [h('div', { class: 'sg-compare-label' }, 'DEV suggested'), h('div', null, doc.suggested)]),
        ]),
        h('div', { class: 'rl-note' }, [
          h('b', null, 'Same component, no new code. '),
          `Everything on this page is the real ${doc.component} from the product library, the component the developers document. Only which props are used changes. The rules are at the bottom.`,
        ]),
      ]),

      h('section', { class: 'vs-section uc-section' }, [
        h('div', { class: 'vs-section-head' }, [
          h('span', { class: 'vs-section-title' }, 'Use cases'),
          h('span', { class: 'vs-section-hint' }, `${changed} use cases: what the developers document today, and the one variant to use instead.`),
        ]),
        h('div', { class: 'uc-table' }, [
          h('div', { class: 'uc-row rl-uc-row uc-row--head' }, ['Use case', 'DEV today', 'DEV suggested', 'Places'].map((c) => h('div', null, c))),
          ...doc.useCases.map((u) =>
            h('div', { class: 'uc-row rl-uc-row' }, [
              h('div', { class: 'uc-case' }, [h('b', null, u.title), u.where ? h('div', { class: 'uc-where' }, u.where) : null]),
              h('div', { class: 'uc-cell uc-today' }, [u.today ? u.today() : '—']),
              h('div', { class: 'uc-cell uc-suggested' }, [u.use()]),
              h('div', { class: 'uc-count' }, u.count ? fmt(u.count) : '—'),
            ])
          ),
        ]),
      ]),

      doc.retire?.length
        ? h('section', { class: 'vs-section' }, [
            h('div', { class: 'vs-section-head' }, [h('span', { class: 'vs-section-title' }, 'Stop using'), h('span', { class: 'vs-section-hint' }, 'documented today, replaced by the rules below')]),
            h('table', { class: 'ov-table' }, [
              h('thead', null, h('tr', null, ['Today', 'Use instead', 'Uses in the product'].map((c) => h('th', null, c)))),
              h('tbody', null, doc.retire.map((r) => h('tr', null, [h('td', null, r.from), h('td', null, h('code', null, r.to)), h('td', { class: 'ov-num' }, r.count ? fmt(r.count) : '—')]))),
            ]),
          ])
        : null,

      rulesSection(doc, 'dev'),
    ]),
  ])
}

/**
 * Last story of a component file: CODE SUGGESTED rules at the bottom of the
 * docs page. On the CODE tab it only points to them.
 */
export function rulesStory(id) {
  const doc = rulesFor(id)?.code
  const Rules = defineComponent({
    setup() {
      markSwitchable()
      return () =>
        designMode.value === 'suggested'
          ? h('div', { class: 'vs-sheet sg-sheet rl-sheet' }, [rulesSection(doc, 'code')])
          : h('div', { class: 'rl-pointer' }, [
              h('b', null, 'Rules: which variant for which use case. '),
              'They belong to the suggested designs: switch to CODE SUGGESTED (or DEV SUGGESTED) in the toolbar to see them.',
            ])
    },
  })
  return {
    name: 'Rules',
    parameters: { layout: 'fullscreen', controls: { disable: true }, actions: { disable: true } },
    render: () => ({ components: { Rules }, template: '<div style="padding:16px"><Rules /></div>' }),
  }
}
