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

vi.mock('../_200/system-200.vue', () => ({
  default: { name: 'System200', template: '<div class="system-page" />' },
}))
vi.mock('../_200/custom-200.vue', () => ({
  default: {
    name: 'Custom200',
    props: ['pageContent'],
    template: '<div class="custom-page" />',
  },
}))

import Error200 from '../_200.vue'

const customPage = (over = {}) => ({
  pageType: 'page_200',
  enabled: true,
  pageContent: '<h1>Branded 200</h1>',
  ...over,
})

/** Mount with a given pagesCustomization already in the store (the watcher is immediate). */
const mountWith = (pagesCustomization, query = {}) => {
  currentRoute.query = query
  holder.store.branding = { pagesCustomization }
  return shallowMount(Error200)
}

const system = (w) => w.findComponent({ name: 'System200' })
const custom = (w) => w.findComponent({ name: 'Custom200' })

describe('_200.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    currentRoute.query = {}
    holder.store.branding = { pagesCustomization: undefined }
  })

  it('shows the system page before any branding has loaded', () => {
    const wrapper = mountWith(undefined)
    expect(system(wrapper).exists()).toBe(true)
    expect(custom(wrapper).exists()).toBe(false)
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

  it('ignores a customisation value that is not a list', () => {
    expect(system(mountWith({ pageType: 'page_200' })).exists()).toBe(true)
  })

  it('honours ?__systemPage=true and stays on the system page', () => {
    const wrapper = mountWith([customPage()], { __systemPage: 'true' })
    expect(system(wrapper).exists()).toBe(true)
    expect(custom(wrapper).exists()).toBe(false)
  })

  it('treats any other value of that query param as not set', () => {
    expect(custom(mountWith([customPage()], { __systemPage: 'false' })).exists()).toBe(true)
  })

  it('reverts to the system page if the customisation is later withdrawn', async () => {
    const wrapper = mountWith([customPage()])
    expect(custom(wrapper).exists()).toBe(true)

    holder.store.branding = { pagesCustomization: [customPage({ enabled: false })] }
    await nextTick()

    expect(system(wrapper).exists()).toBe(true)
  })
})
