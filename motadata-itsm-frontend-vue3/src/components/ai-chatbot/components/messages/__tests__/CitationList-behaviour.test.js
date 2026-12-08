import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

const auth = vi.hoisted(() => ({ portal: false }))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, params) => (params ? `${k}_${JSON.stringify(params)}` : k) }),
}))
vi.mock('@utils/auth', () => ({
  token: () => 'tok',
  isPortalLogin: () => auth.portal,
}))

import CitationList from '../CitationList.vue'

const favicon = (origin) =>
  `https://t1.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(origin)}&size=32`

const group = (...refs) => [{ references: refs }]

describe('CitationList behaviour', () => {
  let wrappers
  let openSpy

  beforeEach(() => {
    auth.portal = false
    wrappers = []
    openSpy = vi.spyOn(window, 'open').mockImplementation(() => null)
    openSpy.mockClear()
  })
  afterEach(() => wrappers.forEach((w) => w.unmount()))

  function mountCmp(references) {
    const w = mount(CitationList, { props: { references } })
    wrappers.push(w)
    return w
  }
  const cites = (w) => w.vm.$.setupState.allCitations

  it.each([
    [
      'file on technician side',
      false,
      {
        entity_type: 'FILE',
        entity_id: 1,
        source_type: 'FLOTO_FILE',
        file_ref: 'r1',
        file_name: 'a.pdf',
      },
      { type: 'file', label: 'a.pdf', url: '/api/download/file/r1?isViewOnly=true&mid=tok' },
    ],
    [
      'file on portal',
      true,
      { entity_type: 'FILE', entity_id: 1, source_type: 'floto_file', file_ref: 'r1' },
      {
        type: 'file',
        label: 'document',
        url: '/api/cportal/download/file/r1?isViewOnly=true&mid=tok',
      },
    ],
    [
      'live web search with a page title',
      false,
      {
        entity_type: 'WEB_SEARCH',
        entity_id: 2,
        source_url: 'https://a.com/x',
        page_title: 'Title',
      },
      { type: 'website', label: 'Title', url: 'https://a.com/x', image: favicon('https://a.com') },
    ],
    [
      'live web search label from url host and path',
      false,
      { entity_type: 'WEB_SEARCH', entity_id: 2, source_url: 'https://a.com/some/path' },
      { type: 'website', label: 'a.com/some/path', url: 'https://a.com/some/path' },
    ],
    [
      'live web search with an invalid url',
      false,
      { entity_type: 'WEB_SEARCH', entity_id: 2, source_url: 'not a url' },
      { type: 'website', label: 'not a url', url: 'not a url', image: null },
    ],
    [
      'live web search with no url at all',
      false,
      { entity_type: 'WEB_SEARCH', entity_id: 2 },
      { type: 'website', label: 'website', url: undefined, image: null },
    ],
    [
      'indexed website',
      false,
      {
        entity_type: 'X',
        entity_id: 3,
        source_type: 'website',
        source_url: 'https://b.org/',
        page_title: 'B',
      },
      {
        type: 'website',
        label: 'B',
        url: 'https://b.org/',
        image: favicon('https://b.org'),
        section: 'knowledge',
      },
    ],
    [
      'indexed website with root path and bad url',
      false,
      { entity_type: 'X', entity_id: 3, source_type: 'website', source_url: '::bad' },
      { type: 'website', label: '::bad', image: null, url: '::bad' },
    ],
    [
      'indexed website root path label',
      false,
      { entity_type: 'X', entity_id: 3, source_type: 'website', source_url: 'https://b.org/' },
      { type: 'website', label: 'b.org', url: 'https://b.org/' },
    ],
    [
      'KB article without a name falls back to article number',
      false,
      { entity_type: 'knowledge', entity_id: 7 },
      { type: 'kb', label: 'article_number_{"number":7}', url: '/knowledge/7/read', subject: '' },
    ],
    [
      'AI knowledge website is caught by the website branch first',
      false,
      {
        entity_type: 'AI_KNOWLEDGE',
        entity_id: 4,
        source_type: 'website',
        source_url: 'https://c.io',
        page_title: 'C',
      },
      { type: 'website', label: 'C', url: 'https://c.io' },
    ],
    [
      'AI knowledge file has no action',
      false,
      { entity_type: 'AI_KNOWLEDGE', entity_id: 4, file_name: 'f.txt' },
      { type: 'knowledge', label: 'f.txt', url: undefined },
    ],
    [
      'AI knowledge with only the generic label',
      false,
      { entity_type: 'AI_KNOWLEDGE', entity_id: 4, source_type: 'pdf' },
      { type: 'knowledge', label: 'knowledge', url: undefined },
    ],
    [
      'unknown source falls back to a generic source',
      false,
      { entity_type: 'ZZZ', entity_id: 9 },
      { type: 'unknown', label: 'source', url: undefined },
    ],
  ])('classifies %s', (_n, portal, meta, expected) => {
    auth.portal = portal
    const w = mountCmp(group({ meta_data: meta }))
    const [c] = cites(w)
    expect(c.type).toBe(expected.type)
    expect(c.label).toBe(expected.label)
    expect(c.action?.url).toBe(expected.url)
    if ('image' in expected) expect(c.image).toBe(expected.image)
    if (expected.section) expect(c.section).toBe(expected.section)
    if ('subject' in expected) expect(c.subject).toBe(expected.subject)
  })

  it('uses the reference name for unknown and AI knowledge labels when present', () => {
    const w = mountCmp(
      group(
        { name: 'Named', meta_data: { entity_type: 'ZZZ', entity_id: 9 } },
        { name: 'AI name', meta_data: { entity_type: 'AI_KNOWLEDGE', entity_id: 10 } }
      )
    )
    expect(cites(w).map((c) => c.label)).toEqual(['Named', 'AI name'])
  })

  it('gives a metadata-less reference a time-based key and collapses bare refs into one', () => {
    const w = mountCmp(group({ name: 'bare' }, { name: 'bare2' }))
    expect(cites(w)).toHaveLength(1)
    expect(cites(w)[0].key).toMatch(/^unknown_\d+$/)
  })

  it('ignores groups without references and dedupes identical entities', () => {
    const meta = { entity_type: 'knowledge', entity_id: 1 }
    const w = mountCmp([
      {},
      { references: [{ meta_data: meta }, { meta_data: meta }] },
      { references: [{ meta_data: meta }] },
    ])
    expect(cites(w)).toHaveLength(1)
    expect(w.text()).toContain('sources_count_{"count":1}')
  })

  it('splits sections knowledge first then web search, with a divider on later sections', async () => {
    const w = mountCmp(
      group(
        { meta_data: { entity_type: 'WEB_SEARCH', entity_id: 1, page_title: 'Web' } },
        { name: 'KB', meta_data: { entity_type: 'knowledge', entity_id: 2 } }
      )
    )
    const sections = w.vm.$.setupState.citationSections
    expect(sections.map((s) => s.key)).toEqual(['knowledge', 'web_search'])
    expect(w.text()).toContain('knowledge_base')
    expect(w.text()).toContain('web_search')
    expect(w.findAll('.border-t')).toHaveLength(2)
  })

  it('renders only the web search section when there are no knowledge citations', () => {
    const w = mountCmp(group({ meta_data: { entity_type: 'WEB_SEARCH', entity_id: 1 } }))
    expect(w.vm.$.setupState.citationSections.map((s) => s.key)).toEqual(['web_search'])
  })

  it('renders favicon images for web citations and icons for others', () => {
    const w = mountCmp(
      group(
        { meta_data: { entity_type: 'WEB_SEARCH', entity_id: 1, source_url: 'https://a.com' } },
        { meta_data: { entity_type: 'ZZZ', entity_id: 2 } }
      )
    )
    expect(w.findAll('img').length).toBeGreaterThanOrEqual(1)
    expect(w.find('img').attributes('src')).toBe(favicon('https://a.com'))
  })

  it('shows the KB subject only when present and hides the type icon for KB rows', () => {
    const w = mountCmp(
      group(
        { name: 'K1', meta_data: { entity_type: 'knowledge', entity_id: 1, subject: 'Subj' } },
        { name: 'K2', meta_data: { entity_type: 'knowledge', entity_id: 2 } }
      )
    )
    expect(w.findAll('.resource-name-pill')).toHaveLength(2)
    expect(w.findAll('span[title]')).toHaveLength(1)
    expect(w.text()).toContain('Subj')
  })

  it('header stack shows 3 citations collapsed and all when expanded', async () => {
    const refs = [1, 2, 3, 4, 5].map((i) => ({
      meta_data: { entity_type: 'WEB_SEARCH', entity_id: i },
    }))
    const w = mountCmp(group(...refs))
    expect(w.vm.$.setupState.headerCitations).toHaveLength(3)
    await w.find('.cursor-pointer').trigger('click')
    expect(w.vm.$.setupState.headerCitations).toHaveLength(5)
    expect(w.find('.rotate-90').exists()).toBe(true)
  })

  it('clicking a row opens its url in a new tab and rows without action do nothing', async () => {
    const w = mountCmp(
      group(
        { name: 'K', meta_data: { entity_type: 'knowledge', entity_id: 5 } },
        { name: 'U', meta_data: { entity_type: 'ZZZ', entity_id: 6 } }
      )
    )
    const rows = w.findAll('.group\\/item')
    expect(rows).toHaveLength(2)
    await rows[0].trigger('click')
    expect(openSpy).toHaveBeenCalledWith('/knowledge/5/read', '_blank')
    openSpy.mockClear()
    await rows[1].trigger('click')
    expect(openSpy).not.toHaveBeenCalled()
  })
})
