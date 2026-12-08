import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getRoute: vi.fn((name, opts) => ({ name, ...opts })),
    getModuleRoute: vi.fn((mod, name, opts) => ({ name: `${mod}.${name}`, ...opts })),
  }),
}))

vi.mock('@components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div />' },
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => `date-${v}`),
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import MostReadCard from '../most-read-card.vue'

const sampleArticles = [
  { id: 1, name: 'KB Article 1', subject: 'Sub 1', createdTime: 1700000000, folderName: 'General' },
  { id: 2, name: 'KB Article 2', subject: 'Sub 2', createdTime: 1700100000, folderName: 'IT' },
  { id: 3, name: 'KB Article 3', subject: 'Sub 3', createdTime: 1700200000, folderName: 'HR' },
  { id: 4, name: 'KB Article 4', subject: 'Sub 4', createdTime: 1700300000, folderName: 'Finance' },
]

const viewAllLink = { name: 'kb.all' }

const stubs = {
  FlotoLink: true,
  ResourceListTitle: true,
  MIcon: true,
  MDivider: true,
  MRow: { name: 'MRow', template: '<div><slot /></div>' },
  MCol: { name: 'MCol', template: '<div><slot /></div>' },
}

function mountComponent(props = {}) {
  return shallowMount(MostReadCard, {
    props: {
      mostReadArticles: sampleArticles,
      viewAllLink,
      ...props,
    },
    global: { stubs },
  })
}

describe('MostReadCard', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('component name is MostReadCard', () => {
    expect(mountComponent().vm.$options.name).toBe('MostReadCard')
  })

  it('allMostReadArticles slices to max 3 items', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.allMostReadArticles).toHaveLength(3)
  })

  it('allMostReadArticles contains first 3 articles', () => {
    const wrapper = mountComponent()
    const ids = wrapper.vm.allMostReadArticles.map((a) => a.id)
    expect(ids).toEqual([1, 2, 3])
  })

  it('allMostReadArticles returns all items when fewer than 3', () => {
    const wrapper = mountComponent({
      mostReadArticles: [{ id: 1, name: 'Only Article', createdTime: 0, folderName: 'Gen' }],
    })
    expect(wrapper.vm.allMostReadArticles).toHaveLength(1)
  })

  it('allMostReadArticles returns empty array when no articles', () => {
    const wrapper = mountComponent({ mostReadArticles: [] })
    expect(wrapper.vm.allMostReadArticles).toEqual([])
  })

  it('formatDatetime formats the date value', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.formatDatetime(1700000000)).toBe('date-1700000000')
  })

  it('accepts viewAllLink prop', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$props.viewAllLink).toEqual(viewAllLink)
  })

  it('accepts mostReadArticles prop', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$props.mostReadArticles).toEqual(sampleArticles)
  })

  it('shows FlotoLink when more than 3 articles', () => {
    const wrapper = mountComponent()
    expect(wrapper.findComponent({ name: 'FlotoLink' }).exists()).toBe(true)
  })

  it('does not show FlotoLink when 3 or fewer articles', () => {
    const wrapper = mountComponent({
      mostReadArticles: sampleArticles.slice(0, 3),
    })
    expect(wrapper.findComponent({ name: 'FlotoLink' }).exists()).toBe(false)
  })
})
