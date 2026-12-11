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
import { h, defineComponent, ref, onMounted, onBeforeUnmount } from 'vue'
import { rulesFor } from './rules'

// A "·" separator never starts a line: tie it to the word before with a non-breaking space.
const keepSeparators = (t) => (typeof t === 'string' ? t.replace(/ · /g, '\u00a0· ') : t)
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
    '## Rules',
    '',
    ...doc.rules.map((r, i) => `${i + 1}. ${r}`),
    '',
    '## Which variant for which use case',
    '',
    '| Use case | Where | Write | Do not use |',
    '| --- | --- | --- | --- |',
    ...doc.useCases.map((u) => `| ${u.title} | ${u.where || ''} | \`${u.code.replace(/\n/g, ' ').replace(/\|/g, '\\|')}\` | ${u.avoid || ''} |`),
  ]
  if (doc.colors?.length) {
    lines.push('', '## Colours per tone', '', '| Tone | Use for | Token | Light | Dark | Background 12% (light · dark) | Border 25% (light · dark) | Icon |', '| --- | --- | --- | --- | --- | --- | --- | --- |',
      ...doc.colors.map((c) => `| ${c.tone} | ${c.meaning} | var(${c.token}) | ${c.light} | ${c.dark} | ${c.fillLight} · ${c.fillDark} | ${c.borderLight} · ${c.borderDark} | ${c.icon} |`))
    if (doc.colorsNote) lines.push('', doc.colorsNote)
  }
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

/**
 * The last section of a suggested tab: the rules first (numbered, short), then
 * which variant for which use case, then known library issues. Each part has an id
 * so the page's "On this page" list can link to it.
 */
export function rulesSection(doc, kind) {
  const k = KIND[kind]
  const id = (part) => `rules-${kind}${part ? `-${part}` : ''}`
  return h('section', { class: 'vs-section rl-section', id: id() }, [
    h('div', { class: 'rl-head' }, [
      h('div', null, [
        h('div', { class: 'sg-eyebrow' }, `${k.tab} · rules`),
        h('div', { class: 'rl-title' }, `Rules for ${doc.component}`),
        h('div', { class: 'vs-section-hint' }, `For UX designers and developers. Based on ${k.base}. Follow them on every screen so the same use case always looks the same.`),
      ]),
      h(CopyButton, { text: rulesMarkdown(doc, kind), file: `${doc.component.replace(/[<>\s]/g, '').replace(/searchable$/, '')}-${kind}-rules.md` }),
    ]),

    h('div', { class: 'rl-sub', id: id('list') }, [
      h('div', { class: 'rl-sub-title' }, `The ${doc.rules.length} rules`),
      h('ol', { class: 'rl-list' }, doc.rules.map((r) => h('li', null, keepSeparators(r)))),
    ]),

    h('div', { class: 'rl-sub', id: id('table') }, [
      h('div', { class: 'rl-sub-title' }, 'Which variant for which use case'),
      h('div', { class: 'rl-table' }, [
        h('div', { class: 'rl-row rl-row--head' }, ['Use case', 'Looks like', 'Do not use'].map((c) => h('div', null, c))),
        ...doc.useCases.map((u) =>
          h('div', { class: 'rl-row' }, [
            h('div', { class: 'uc-case' }, [h('b', null, u.title), u.where ? h('div', { class: 'uc-where' }, u.where) : null]),
            h('div', { class: 'uc-cell uc-suggested' }, [u.use()]),
            h('div', { class: 'rl-avoid' }, u.avoid || '—'),
          ])
        ),
      ]),
    ]),

    doc.liveSize?.length
      ? h('div', { class: 'rl-sub', id: id('live') }, [
          h('div', { class: 'rl-sub-title' }, 'At live size: today and suggested at the same width'),
          h('div', { class: 'vs-section-hint' }, 'Each case is drawn at the width it has on the live product screens, with the real markup used there today. The numbers under each alert are measured here: width × height in px.'),
          ...doc.liveSize.map((c) =>
            h('div', { class: 'ls-case' }, [
              h('div', { class: 'ls-case-head' }, [h('b', null, c.title), h('span', { class: 'uc-where' }, ` · ${c.where} · ${c.width ? `${c.width} px wide` : 'full width of the content area'}`)]),
              ...[['Live project', c.today, ''], [`${KIND[kind].tab}`, c.use, 'ls-suggested']].map(([label, render, cls]) =>
                h('div', { class: ['ls-frame-wrap', cls] }, [
                  h('div', { class: 'ls-frame-label' }, label),
                  h(Measured, { width: c.width }, () => render()),
                ])
              ),
            ])
          ),
        ])
      : null,

    doc.issues?.length
      ? h('div', { class: 'rl-sub', id: id('issues') }, [
          h('div', { class: 'rl-sub-title' }, 'Known library issue'),
          h('div', { class: 'rl-issues' }, doc.issues.map((t) => h('div', null, t))),
        ])
      : null,

    doc.colors?.length
      ? h('details', { class: 'rl-footer', id: id('colors') }, [
          h('summary', { class: 'rl-footer-sum' }, [h('span', { class: 'rl-footer-tag' }, 'For developers'), 'Colours per tone: tokens and hex values']),
          h('table', { class: 'ov-table rl-colors' }, [
            h('thead', null, h('tr', null, ['Tone', 'Use for', 'Colour token', 'Background (12%)', 'Border (25%)', 'Icon and close (100%)'].map((c) => h('th', null, c)))),
            h('tbody', null, doc.colors.map((c) => h('tr', null, [
              h('td', null, h('span', { class: 'rl-tone', style: `--tone: var(${c.token})` }, c.tone)),
              h('td', null, c.meaning),
              h('td', null, [h('code', { class: 'rl-token' }, c.token), h('div', { class: 'rl-hex' }, `${c.light} light`), h('div', { class: 'rl-hex' }, `${c.dark} dark`)]),
              h('td', null, [h('span', { class: 'rl-sw', style: `background: color-mix(in srgb, var(${c.token}) 12%, var(--page-background-color))` }), h('span', { class: 'rl-hex' }, `${c.fillLight} · ${c.fillDark}`)]),
              h('td', null, [h('span', { class: 'rl-sw', style: `background: color-mix(in srgb, var(${c.token}) 25%, var(--page-background-color))` }), h('span', { class: 'rl-hex' }, `${c.borderLight} · ${c.borderDark}`)]),
              h('td', null, [h('span', { class: 'rl-sw', style: `background: var(${c.token})` }), h('span', { class: 'rl-hex' }, `icon ${c.icon}`)]),
            ]))),
          ]),
          doc.colorsNote ? h('div', { class: 'rl-note' }, doc.colorsNote) : null,
        ])
      : null,
  ])
}

/** Shows its content at a given width and prints the measured size of each alert inside. */
const Measured = defineComponent({
  props: { width: { type: Number, default: null } },
  setup(props, { slots }) {
    const el = ref(null)
    const sizes = ref([])
    let ro = null
    const measure = () => {
      if (!el.value) return
      sizes.value = [...el.value.querySelectorAll('.ant-alert, .ds-alert')].map((a) => `${Math.round(a.offsetWidth)} × ${Math.round(a.offsetHeight)}`)
    }
    onMounted(() => { ro = new ResizeObserver(() => requestAnimationFrame(measure)); ro.observe(el.value); setTimeout(measure, 300) })
    onBeforeUnmount(() => ro?.disconnect())
    return () =>
      h('div', { class: 'ls-frame' }, [
        h('div', { ref: el, class: 'ls-frame-box', style: props.width ? `width:${props.width}px;max-width:100%` : 'width:100%' }, slots.default?.()),
        h('div', { class: 'ls-size' }, sizes.value.length ? sizes.value.map((s) => `${s} px`).join('   ·   ') : '…'),
      ])
  },
})

/**
 * The rules as their own block at the end of the page, outside the page's main
 * box, the same in DEV SUGGESTED and CODE SUGGESTED.
 */
export function rulesBlock(doc, kind) {
  return h('div', { class: ['rl-standalone', `rl-standalone--${kind}`] }, [rulesSection(doc, kind)])
}

/**
 * "On this page" on the right, like Storybook's docs pages (same width, title, line
 * and active item). Follows the scroll and jumps to a section on click.
 */
const PageToc = defineComponent({
  props: { tree: { type: Array, required: true } },
  setup(props) {
    const flat = (list) => list.flatMap((it) => [it, ...flat(it.children || [])])
    const active = ref(props.tree[0]?.id)
    const onScroll = () => {
      const items = flat(props.tree)
      let cur = items[0]?.id
      for (const it of items) {
        const el = document.getElementById(it.id)
        if (el && el.offsetParent !== null && el.getBoundingClientRect().top <= 120) cur = it.id
      }
      // at the very bottom the last section is the active one
      if (window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) cur = items.at(-1)?.id
      active.value = cur
    }
    // The page is mounted before it is shown and its examples render late: measure again when its size changes.
    let resize = null
    onMounted(() => {
      window.addEventListener('scroll', onScroll, { passive: true })
      resize = new ResizeObserver(() => requestAnimationFrame(onScroll))
      resize.observe(document.body)
      onScroll()
    })
    onBeforeUnmount(() => {
      window.removeEventListener('scroll', onScroll)
      resize?.disconnect()
    })
    const go = (e, id) => {
      e.preventDefault()
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      active.value = id
    }
    const item = (it) => {
      const on = active.value === it.id
      return h('li', { class: 'pt-item' }, [
        h('a', { href: `#${it.id}`, class: ['pt-link', on && 'is-active'], 'aria-current': on ? 'location' : undefined, onClick: (e) => go(e, it.id) }, it.label),
        it.children?.length ? h('ul', { class: 'pt-list pt-list--sub' }, it.children.map(item)) : null,
      ])
    }
    return () =>
      h('aside', { class: 'pt-toc' }, [
        h('nav', { 'aria-labelledby': 'pt-toc-title' }, [h('h2', { id: 'pt-toc-title', class: 'pt-title' }, 'On this page'), h('ul', { class: 'pt-list' }, props.tree.map(item))]),
      ])
  },
})

/** The whole DEV SUGGESTED page for a component. */
// "Use instead": code (props, slots, tags) in code font; plain advice ("leave the icon on") as text.
// Neither in red: it is the recommended value, not an error.
const codeOrText = (t) => (/[=<>#:"]|^[a-z-]+$/.test(String(t)) && !/\s(to|the|a|on|or|as|only|for)\s/.test(' ' + t + ' ') ? h('code', { class: 'ov-use-code' }, t) : t)

export function devSuggestedPage(id) {
  const doc = rulesFor(id)?.dev
  if (!doc) return h('div', { class: 'vs-page' }, 'No DEV SUGGESTED page for this component yet.')
  const toc = [
    { id: 'dsg-overview', label: 'Overview' },
    { id: 'dsg-use-cases', label: 'Use cases' },
    doc.retire?.length ? { id: 'dsg-stop-using', label: 'Stop using' } : null,
    {
      id: 'rules-dev',
      label: 'Rules',
      children: [
        { id: 'rules-dev-list', label: `The ${doc.rules.length} rules` },
        { id: 'rules-dev-table', label: 'Variant per use case' },
        doc.liveSize?.length ? { id: 'rules-dev-live', label: 'At live size' } : null,
        doc.issues?.length ? { id: 'rules-dev-issues', label: 'Known library issue' } : null,
      ].filter(Boolean),
    },
  ].filter(Boolean)
  return h('div', { class: 'vs-page pt-layout' }, [
    h(PageToc, { tree: toc }),
    h('div', { class: 'pt-main' }, [
    h('div', { class: 'vs-sheet sg-sheet' }, [
      h('div', { class: 'vs-header', id: 'dsg-overview' }, [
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
          `Everything on this page is the real ${doc.component} from the product library, the component the developers document, drawn with the developers’ own styles. Only which props are used changes. The rules follow in their own section at the end of the page.`,
        ]),
      ]),

      h('section', { class: 'vs-section uc-section', id: 'dsg-use-cases' }, [
        h('div', { class: 'vs-section-head' }, [
          h('span', { class: 'vs-section-title' }, 'Use cases'),
          h('span', { class: 'vs-section-hint' }, `${doc.useCases.length} use case${doc.useCases.length === 1 ? '' : 's'}: what the developers document today, and the one variant to use instead.`),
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
        ? h('section', { class: 'vs-section', id: 'dsg-stop-using' }, [
            h('div', { class: 'vs-section-head' }, [h('span', { class: 'vs-section-title' }, 'Stop using'), h('span', { class: 'vs-section-hint' }, 'documented today, replaced by the rules below')]),
            h('table', { class: 'ov-table' }, [
              h('thead', null, h('tr', null, ['Today', 'Use instead', 'Uses in the product'].map((c) => h('th', null, c)))),
              h('tbody', null, doc.retire.map((r) => h('tr', null, [h('td', null, r.from), h('td', { class: 'ov-use' }, codeOrText(r.to)), h('td', { class: 'ov-num' }, r.count ? fmt(r.count) : '—')]))),
            ]),
          ])
        : null,
    ]),

    // Rules: a separate section after the page box.
    rulesBlock(doc, 'dev'),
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
          ? rulesBlock(doc, 'code')
          : h('div', { class: 'rl-pointer' }, [
              h('b', null, 'Rules: which variant for which use case. '),
              'They belong to the suggested designs: switch to CODE SUGGESTED (or DEV SUGGESTED) in the toolbar to see them.',
            ])
    },
  })
  return {
    name: 'Rules',
    parameters: { layout: 'fullscreen', controls: { disable: true }, actions: { disable: true }, docs: { canvas: { sourceState: 'none', withToolbar: false } } },
    render: () => ({ components: { Rules }, template: '<div class="rl-story"><Rules /></div>' }),
  }
}
