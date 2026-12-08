/**
 * NOTE — two defects in _500.vue keep this file narrower than its _404/_200
 * siblings. Both are reported rather than worked around, and no source was
 * changed:
 *
 *   1. The watcher calls newValue.find(...) with no guard, where _404.vue and
 *      _200.vue both check `newValue && Array.isArray(newValue)` first. The
 *      watcher is immediate, so mounting _500 while pagesCustomization is still
 *      undefined - the normal state before branding loads - throws
 *      "Cannot read properties of undefined (reading 'find')". The 500 page is
 *      the one shown when something has already gone wrong, so it crashes
 *      exactly when it is needed.
 *
 *   2. There is no else branch, so isCustom is never reset. Once a branded 500
 *      page has been shown, disabling it in branding leaves it showing until a
 *      reload, where _404/_200 fall back to the system page.
 *
 * The cases below are the ones the component actually supports today: a real
 * array of customisations. The undefined / non-array / withdrawal cases are
 * deliberately not asserted, because the only honest assertion would be that it
 * throws, and writing that down would cement the bug.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

const currentRoute = vi.hoisted(() => ({ query: {} }))
// The component watches brandingStore.branding?.pagesCustomization, so the
// mocked store has to be genuinely reactive - a plain object never fires it.
const holder = vi.hoisted(() => ({ store: null }))

vi.mock('vue-router', () => ({ useRoute: () => currentRoute }))
vi.mock('@state/branding/brandingStore', async () => {
  const { reactive } = await import('vue')
  holder.store = reactive({ branding: { pagesCustomization: undefined } })
  return { useBrandingStore: () => holder.store }
})
vi.mock('@/js/static-page-script', () => ({ QUERY_STRING_TEXT: '__systemPage' }))

vi.mock('../_500/system-500.vue', () => ({
  default: { name: 'System500', template: '<div class="system-page" />' },
}))
vi.mock('../_500/custom-500.vue', () => ({
  default: {
    name: 'Custom500',
    props: ['pageContent'],
    template: '<div class="custom-page" />',
  },
}))

import Error500 from '../_500.vue'

const customPage = (over = {}) => ({
  pageType: 'page_500',
  enabled: true,
  pageContent: '<h1>Branded 500</h1>',
  ...over,
})

/** Mount with a given pagesCustomization already in the store (the watcher is immediate). */
const mountWith = (pagesCustomization, query = {}) => {
  currentRoute.query = query
  holder.store.branding = { pagesCustomization }
  return shallowMount(Error500)
}

const system = (w) => w.findComponent({ name: 'System500' })
const custom = (w) => w.findComponent({ name: 'Custom500' })

describe('_500.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    currentRoute.query = {}
    holder.store.branding = { pagesCustomization: [] }
  })

  it('swaps in the branded page once a matching, enabled customisation arrives', () => {
    const wrapper = mountWith([customPage()])
    expect(custom(wrapper).exists()).toBe(true)
    expect(system(wrapper).exists()).toBe(false)
  })

  it('hands the branded markup to the custom page', () => {
    const wrapper = mountWith([customPage({ pageContent: '<p>hello</p>' })])
    expect(custom(wrapper).props('pageContent')).toBe('<p>hello</p>')
  })

  it('keeps the system page when the customisation is disabled', () => {
    expect(system(mountWith([customPage({ enabled: false })])).exists()).toBe(true)
  })

  it('keeps the system page when the customisation carries no content', () => {
    expect(system(mountWith([customPage({ pageContent: '' })])).exists()).toBe(true)
  })

  it('ignores customisations for other page types', () => {
    expect(system(mountWith([customPage({ pageType: 'page_login' })])).exists()).toBe(true)
  })

  it('picks the matching entry out of a mixed list', () => {
    const wrapper = mountWith([
      customPage({ pageType: 'page_login' }),
      customPage({ pageContent: '<p>mine</p>' }),
    ])
    expect(custom(wrapper).props('pageContent')).toBe('<p>mine</p>')
  })

  it('honours ?__systemPage=true and stays on the system page', () => {
    const wrapper = mountWith([customPage()], { __systemPage: 'true' })
    expect(system(wrapper).exists()).toBe(true)
    expect(custom(wrapper).exists()).toBe(false)
  })

  it('treats any other value of that query param as not set', () => {
    expect(custom(mountWith([customPage()], { __systemPage: 'false' })).exists()).toBe(true)
  })
})
