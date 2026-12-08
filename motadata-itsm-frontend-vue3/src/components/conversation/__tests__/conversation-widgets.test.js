import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

const getModuleRoute = vi.hoisted(() => vi.fn((m, a, o) => ({ name: `${m}.${a}`, ...o })))
const resolve = vi.hoisted(() => vi.fn((p) => ({ href: `/resolved/${p.name}` })))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, args) => (args?.id ? `${k}:${args.id}` : k), tc: (k) => k }),
}))
vi.mock('vue-router', () => ({ useRouter: () => ({ resolve }) }))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute, router: { resolve } }),
}))
vi.mock('@/constants', () => ({ default: { KNOWLEDGE: 'knowledge', REQUEST: 'request' } }))
vi.mock('@/components/ai-chatbot/utils/markdown', () => ({
  renderMarkdownSimple: vi.fn((s) => `<p>${s}</p>`),
}))
// SourceCitations is NOT mocked here: this file tests the real component.
// SolutionPreviewPopover uses shallowMount, so it gets an auto-stub anyway.

import SourceCitations from '../SourceCitations.vue'
import SolutionPreviewPopover from '../SolutionPreviewPopover.vue'

const st = (w) => w.vm.$.setupState

// ── SourceCitations ──────────────────────────────────────────────────────────

const mountCitations = (sources) => shallowMount(SourceCitations, { props: { sources } })
const citations = (sources) => st(mountCitations(sources)).processedCitations

describe('SourceCitations — citation shapes', () => {
  beforeEach(() => vi.clearAllMocks())

  it('builds a web citation with a favicon', () => {
    const [c] = citations([{ sourceType: 'web', url: 'https://example.com/a', entityName: 'Docs' }])
    expect(c).toMatchObject({
      type: 'web',
      icon: 'globe',
      label: 'Docs',
      url: 'https://example.com/a',
    })
    expect(c.image).toContain(encodeURIComponent('https://example.com'))
  })

  // BUG: getCitationInfo starts with `source.sourceType?.toLowerCase()`, and
  // `?.` guards only null/undefined — so a numeric sourceType throws before
  // reaching the `=== SOURCE_TYPE.WEB` comparisons the component declares for
  // exactly that case. Fix: `typeof x === 'string' ? x.toLowerCase() : x`.
  it.each([
    ['web', 2],
    ['knowledge', 0],
    ['request', 1],
  ])('throws on the numeric %s source type it declares an enum for', (_label, sourceType) => {
    expect(() => citations([{ sourceType, entityId: 1, url: 'https://example.com' }])).toThrow(
      TypeError
    )
  })

  it('falls back to the url then to a generic label', () => {
    expect(citations([{ sourceType: 'web', url: 'https://example.com' }])[0].label).toBe(
      'https://example.com'
    )
    expect(citations([{ sourceType: 'web' }])[0].label).toBe('website')
  })

  it('skips the favicon when the url will not parse', () => {
    expect(citations([{ sourceType: 'web', url: 'not a url' }])[0].image).toBeNull()
  })

  it('keeps a knowledge url the source already carries', () => {
    const [c] = citations([{ sourceType: 'knowledge', entityId: 5, url: '/kb/5' }])
    expect(c.url).toBe('/kb/5')
    expect(getModuleRoute).not.toHaveBeenCalled()
  })

  it('labels a knowledge citation by its id when it has no name', () => {
    expect(citations([{ sourceType: 'knowledge', entityId: 5 }])[0].label).toBe('knowledge_item:5')
  })

  it('labels a request citation by its id when it has no name', () => {
    expect(citations([{ sourceType: 'request', entityId: 9 }])[0].label).toBe('request_item:9')
  })

  it('matches the source type case-insensitively', () => {
    expect(citations([{ sourceType: 'WEB', url: 'https://x.com' }])[0].type).toBe('web')
    expect(citations([{ sourceType: 'Knowledge', entityId: 1 }])[0].type).toBe('knowledge')
  })

  it('drops a source of an unknown type', () => {
    expect(citations([{ sourceType: 'mystery', entityId: 1 }])).toEqual([])
  })

  it('handles an empty source list', () => {
    expect(citations([])).toEqual([])
  })
})

describe('SourceCitations — deduplication and expansion', () => {
  beforeEach(() => vi.clearAllMocks())

  it('collapses repeats of the same entity', () => {
    expect(
      citations([
        { sourceType: 'knowledge', entityId: 5 },
        { sourceType: 'knowledge', entityId: 5 },
      ])
    ).toHaveLength(1)
  })

  it('keeps the same id under different source types apart', () => {
    expect(
      citations([
        { sourceType: 'knowledge', entityId: 5 },
        { sourceType: 'request', entityId: 5 },
      ])
    ).toHaveLength(2)
  })

  it('dedupes web sources by url', () => {
    expect(
      citations([
        { sourceType: 'web', url: 'https://a.com' },
        { sourceType: 'web', url: 'https://a.com' },
        { sourceType: 'web', url: 'https://b.com' },
      ])
    ).toHaveLength(2)
  })

  it('shows at most three in the collapsed header', () => {
    const many = [1, 2, 3, 4, 5].map((entityId) => ({ sourceType: 'knowledge', entityId }))
    const w = mountCitations(many)
    expect(st(w).headerCitations).toHaveLength(3)
  })

  it('shows them all once expanded', async () => {
    const many = [1, 2, 3, 4, 5].map((entityId) => ({ sourceType: 'knowledge', entityId }))
    const w = mountCitations(many)
    st(w).isExpanded = true
    await nextTick()
    expect(st(w).headerCitations).toHaveLength(5)
  })

  it('starts collapsed', () => {
    expect(st(mountCitations([])).isExpanded).toBe(false)
  })
})

describe('SourceCitations — rendering', () => {
  const mountCitationsFull = (sources) =>
    mount(SourceCitations, {
      props: { sources },
      global: {
        stubs: {
          MIcon: { name: 'MIcon', props: ['name'], template: '<i :data-icon="name" />' },
          MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
        },
      },
    })

  beforeEach(() => vi.clearAllMocks())

  it('renders nothing when there is nothing to cite', () => {
    expect(mountCitationsFull([]).find('.cursor-pointer').exists()).toBe(false)
  })

  it('expands and collapses from the header', async () => {
    const w = mountCitationsFull([{ sourceType: 'knowledge', entityId: 1 }])
    expect(st(w).isExpanded).toBe(false)
    await w.find('.cursor-pointer').trigger('click')
    expect(st(w).isExpanded).toBe(true)
    await w.find('.cursor-pointer').trigger('click')
    expect(st(w).isExpanded).toBe(false)
  })

  it('opens the citation the reader clicks', async () => {
    vi.spyOn(window, 'open').mockImplementation(() => {})
    const w = mountCitationsFull([{ sourceType: 'web', url: 'https://example.com' }])
    await w.find('.cursor-pointer').trigger('click')
    const rows = w.findAll('.cursor-pointer')
    await rows[rows.length - 1].trigger('click')
    expect(window.open).toHaveBeenCalledWith('https://example.com', '_blank')
  })
})

describe('SourceCitations — opening a citation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(window, 'open').mockImplementation(() => {})
  })

  it('opens a web citation in a new tab', () => {
    const w = mountCitations([])
    st(w).handleClick({ type: 'web', url: 'https://example.com' })
    expect(window.open).toHaveBeenCalledWith('https://example.com', '_blank')
  })

  it('opens an internal citation in a new tab too', () => {
    const w = mountCitations([])
    st(w).handleClick({ type: 'knowledge', url: '/kb/5' })
    expect(window.open).toHaveBeenCalledWith('/kb/5', '_blank')
  })

  it('resolves a route object before opening it', () => {
    const w = mountCitations([])
    st(w).handleClick({ type: 'knowledge', url: { name: 'knowledge.read' } })
    expect(resolve).toHaveBeenCalledWith({ name: 'knowledge.read' })
    expect(window.open).toHaveBeenCalledWith('/resolved/knowledge.read', '_blank')
  })

  it('does nothing for a citation with no destination', () => {
    const w = mountCitations([])
    st(w).handleClick({ type: 'knowledge' })
    expect(window.open).not.toHaveBeenCalled()
  })
})

// ── SolutionPreviewPopover ───────────────────────────────────────────────────

const mountPopover = (props = {}) =>
  shallowMount(SolutionPreviewPopover, { props: { solutionData: {}, ...props } })

// full mount so the popover content slot renders; shallowMount hides it
const popoverStubs = {
  MPopover: {
    name: 'MPopover',
    props: ['open', 'getPopupContainer'],
    emits: ['open-change'],
    template: '<div class="popover"><slot name="trigger" /><slot name="content" /></div>',
  },
  MIcon: { name: 'MIcon', props: ['name'], template: '<i :data-icon="name" />' },
  MButton: {
    name: 'MButton',
    props: ['variant', 'disabled'],
    template: '<button :disabled="disabled" :data-variant="variant"><slot /></button>',
  },
  SourceCitations: {
    name: 'SourceCitations',
    props: ['sources'],
    template: '<div class="cites" />',
  },
}

const mountPopoverFull = (props = {}) =>
  mount(SolutionPreviewPopover, {
    props: { solutionData: {}, ...props },
    global: { stubs: popoverStubs },
  })

const btn = (w, variant) => w.find(`button[data-variant="${variant}"]`)

describe('SolutionPreviewPopover — content', () => {
  const WITH_SOLUTION = { solution: 'Try rebooting', title: 'Suggested fix' }

  it('titles the panel from the solution', () => {
    expect(mountPopoverFull({ solutionData: WITH_SOLUTION }).text()).toContain('Suggested fix')
  })

  it('falls back to the assistant name when the solution has no title', () => {
    const w = mountPopoverFull({ solutionData: { solution: 'Try rebooting' } })
    expect(w.text()).toContain('solution_assistant')
  })

  it('falls back to the assistant name when there is no solution at all', () => {
    expect(mountPopoverFull().text()).toContain('solution_assistant')
  })

  it('renders the solution html', () => {
    const w = mountPopoverFull({ solutionData: WITH_SOLUTION })
    expect(w.html()).toContain('<p>Try rebooting</p>')
  })

  it('explains itself when no solution could be generated', () => {
    const w = mountPopoverFull()
    expect(w.text()).toContain('problem_generating_solution')
    expect(w.html()).not.toContain('<p>')
  })

  it('shows citations only when the solution has sources', () => {
    expect(mountPopoverFull({ solutionData: WITH_SOLUTION }).find('.cites').exists()).toBe(false)
    const w = mountPopoverFull({
      solutionData: { ...WITH_SOLUTION, sources: [{ sourceType: 'web' }] },
    })
    expect(w.findComponent({ name: 'SourceCitations' }).props('sources')).toEqual([
      { sourceType: 'web' },
    ])
  })

  it('shows no citations when there is no solution to cite for', () => {
    const w = mountPopoverFull({ solutionData: { sources: [{ sourceType: 'web' }] } })
    expect(w.find('.cites').exists()).toBe(false)
  })

  it('passes the popup container through to the popover', () => {
    const getPopupContainer = () => document.body
    const w = mountPopoverFull({ getPopupContainer })
    expect(w.findComponent({ name: 'MPopover' }).props('getPopupContainer')).toBe(getPopupContainer)
  })
})

describe('SolutionPreviewPopover — actions', () => {
  const WITH_SOLUTION = { solution: 'Try rebooting' }

  it('asks for a regenerate', async () => {
    const w = mountPopoverFull({ solutionData: WITH_SOLUTION })
    await btn(w, 'secondary').trigger('click')
    expect(w.emitted('regenerate')).toHaveLength(1)
  })

  it('cancels from the cancel button', async () => {
    const w = mountPopoverFull({ visible: true, solutionData: WITH_SOLUTION })
    await btn(w, 'default').trigger('click')
    expect(w.emitted('cancel')).toHaveLength(1)
    expect(st(w).isVisible).toBe(false)
  })

  it('inserts from the insert button', async () => {
    const w = mountPopoverFull({ visible: true, solutionData: WITH_SOLUTION })
    await btn(w, 'primary').trigger('click')
    expect(w.emitted('insert')[0]).toEqual(['<p>Try rebooting</p>'])
  })

  it('disables insert while there is nothing to insert', () => {
    expect(btn(mountPopoverFull(), 'primary').attributes('disabled')).toBeDefined()
    expect(
      btn(mountPopoverFull({ solutionData: WITH_SOLUTION }), 'primary').attributes('disabled')
    ).toBeUndefined()
  })

  it('reports a dismissal driven by the popover chrome', async () => {
    const w = mountPopoverFull({ visible: true })
    await w.findComponent({ name: 'MPopover' }).vm.$emit('open-change', false)
    expect(w.emitted('update:visible')[0]).toEqual([false])
    expect(st(w).isVisible).toBe(false)
  })

  it('renders whatever the parent puts in the trigger slot', () => {
    const w = mount(SolutionPreviewPopover, {
      props: { solutionData: {} },
      slots: { default: '<button class="my-trigger">ask</button>' },
      global: { stubs: popoverStubs },
    })
    expect(w.find('.my-trigger').exists()).toBe(true)
  })
})

describe('SolutionPreviewPopover', () => {
  beforeEach(() => vi.clearAllMocks())

  it('follows the visibility handed down by the parent', async () => {
    const w = mountPopover({ visible: false })
    expect(st(w).isVisible).toBe(false)
    await w.setProps({ visible: true })
    expect(st(w).isVisible).toBe(true)
  })

  it('reports a visibility change made in the popover itself', () => {
    const w = mountPopover()
    st(w).handleOpenChange(true)
    expect(st(w).isVisible).toBe(true)
    expect(w.emitted('update:visible')[0]).toEqual([true])
  })

  it('renders the solution as markdown', () => {
    const w = mountPopover({ solutionData: { solution: 'Try rebooting' } })
    expect(st(w).formattedSolution).toBe('<p>Try rebooting</p>')
  })

  it('renders an empty solution rather than failing', () => {
    expect(st(mountPopover()).formattedSolution).toBe('<p></p>')
  })

  it('inserts the rendered html, not the raw markdown', () => {
    const w = mountPopover({ visible: true, solutionData: { solution: 'Try rebooting' } })
    st(w).handleInsert()
    expect(w.emitted('insert')[0]).toEqual(['<p>Try rebooting</p>'])
    expect(st(w).isVisible).toBe(false)
  })

  it('inserts nothing when there is no solution', () => {
    const w = mountPopover({ visible: true })
    st(w).handleInsert()
    expect(w.emitted('insert')).toBeUndefined()
    expect(st(w).isVisible).toBe(true)
  })

  it('closes and reports a cancel', () => {
    const w = mountPopover({ visible: true })
    st(w).handleCancel()
    expect(st(w).isVisible).toBe(false)
    expect(w.emitted('cancel')).toHaveLength(1)
  })
})
