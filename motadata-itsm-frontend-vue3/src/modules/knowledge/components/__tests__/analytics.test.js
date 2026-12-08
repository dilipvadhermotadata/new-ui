import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('../../knowledge-api', () => ({
  knowledgeAnalyticsApi: vi.fn().mockResolvedValue({
    mostSearchKeyword: [],
    mostRead: [],
    mostHelpful: [],
  }),
}))

const portalRef = ref(false)
vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: portalRef }),
}))
vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ theme: ref('light') }),
}))
vi.mock('@components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div class="title-stub" />' },
}))
vi.mock('@utils/color', () => ({
  getTagStyleFromColor: vi.fn(() => ({ color: '#000' })),
  colors: { primary: '#0ff' },
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getRoute: vi.fn(() => '/kb/1/read') }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt(${v})` }))

import Analytics from '../analytics.vue'
import { knowledgeAnalyticsApi } from '../../knowledge-api'

beforeEach(() => {
  vi.clearAllMocks()
  portalRef.value = false
  knowledgeAnalyticsApi.mockResolvedValue({
    mostSearchKeyword: [],
    mostRead: [],
    mostHelpful: [],
  })
})

describe('Analytics', () => {
  it('renders without errors', () => {
    const wrapper = mount(Analytics)
    expect(wrapper.exists()).toBe(true)
  })

  it('starts loading and resolves to !loading after the API call', async () => {
    const wrapper = mount(Analytics)
    expect(wrapper.vm.loading).toBe(true)
    await new Promise((r) => setTimeout(r, 0))
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.loading).toBe(false)
  })

  it('populates mostRead/mostHelpful/mostSearchKeyword from the API response', async () => {
    knowledgeAnalyticsApi.mockResolvedValueOnce({
      mostSearchKeyword: ['vue', 'pinia'],
      mostRead: [{ id: 1, name: 'A' }],
      mostHelpful: [{ id: 2, name: 'B' }],
    })
    const wrapper = mount(Analytics)
    await new Promise((r) => setTimeout(r, 0))
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.mostSearchKeyword).toEqual(['vue', 'pinia'])
    expect(wrapper.vm.mostRead).toHaveLength(1)
    expect(wrapper.vm.mostHelpful).toHaveLength(1)
  })

  it('coerces mostSearchKeyword to [] when the API returns a non-array', async () => {
    knowledgeAnalyticsApi.mockResolvedValueOnce({
      mostSearchKeyword: 'oops',
      mostRead: [],
      mostHelpful: [],
    })
    const wrapper = mount(Analytics)
    await new Promise((r) => setTimeout(r, 0))
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.mostSearchKeyword).toEqual([])
  })

  it('normalizeItems coerces missing fields to safe defaults', () => {
    const wrapper = mount(Analytics)
    const result = wrapper.vm.normalizeItems([
      { id: 1, title: 'T', likes: 5, dislikes: 2 },
    ])
    expect(result[0].name).toBe('T')
    expect(result[0].positiveFeedback).toBe(5)
    expect(result[0].negativeFeedback).toBe(2)
  })

  it('normalizeItems handles non-array input', () => {
    const wrapper = mount(Analytics)
    expect(wrapper.vm.normalizeItems(null)).toEqual([])
    expect(wrapper.vm.normalizeItems(undefined)).toEqual([])
  })

  it('normalizeItems falls back to subject and uses 0 when feedback is missing', () => {
    const wrapper = mount(Analytics)
    const result = wrapper.vm.normalizeItems([{ id: 1, subject: 'S' }])
    expect(result[0].name).toBe('S')
    expect(result[0].positiveFeedback).toBe(0)
    expect(result[0].negativeFeedback).toBe(0)
  })

  it('tableColumns includes thumbs column for non-portal user', () => {
    const wrapper = mount(Analytics)
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('thumbs')
  })

  it('tableColumns excludes thumbs column when portal login', () => {
    portalRef.value = true
    const wrapper = mount(Analytics)
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('thumbs')
  })

  it('fetchMostRead returns the current mostRead state', async () => {
    const wrapper = mount(Analytics)
    wrapper.vm.mostRead = [{ id: 1 }, { id: 2 }]
    const result = await wrapper.vm.fetchMostRead()
    expect(result.items).toHaveLength(2)
    expect(result.total).toBe(2)
  })

  it('fetchMostHelpful returns the current mostHelpful state', async () => {
    const wrapper = mount(Analytics)
    wrapper.vm.mostHelpful = [{ id: 9 }]
    const result = await wrapper.vm.fetchMostHelpful()
    expect(result.items).toEqual([{ id: 9 }])
  })

  it('getReadRoute delegates to modulesStore.getRoute', () => {
    const wrapper = mount(Analytics)
    expect(wrapper.vm.getReadRoute(1)).toBe('/kb/1/read')
  })
})
