/**
 * Test type: Integration
 * Covers: views/view.vue — passes route id to DetailView, handles delete -> list route
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@constants', () => ({
  default: {
    SOFTWARE_LICENSE: 'software_license',
  },
}))

const routerPushSpy = vi.fn()
vi.mock('vue-router', () => ({
  useRoute: vi.fn(() => ({ params: { id: '42' } })),
  useRouter: vi.fn(() => ({ push: routerPushSpy })),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: vi.fn((m) => ({ name: m })) }),
}))

vi.mock('../../components/detail.vue', () => ({
  default: {
    name: 'DetailView',
    props: {
      useTransition: Boolean,
      moduleName: String,
      resourceId: String,
      isPage: Boolean,
      backLink: Object,
    },
    emits: ['delete'],
    template: '<div class="detail-view-stub" />',
  },
}))

import ViewPage from '../view.vue'

describe('SoftwareLicenseView (views/view.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  function createWrapper() {
    return shallowMount(ViewPage)
  }

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('passes the route id to DetailView as resource-id', () => {
    const wrapper = createWrapper()
    const detail = wrapper.findComponent({ name: 'DetailView' })
    expect(detail.exists()).toBe(true)
    expect(detail.props('resourceId')).toBe('42')
  })

  it('passes module name to DetailView', () => {
    const wrapper = createWrapper()
    const detail = wrapper.findComponent({ name: 'DetailView' })
    expect(detail.props('moduleName')).toBe('software_license')
  })

  it('renders the detail as a page with a back link to the list', () => {
    const detail = createWrapper().findComponent({ name: 'DetailView' })
    expect(detail.props('isPage')).toBe(true)
    expect(detail.props('backLink')).toEqual({ name: 'software-license' })
  })

  it('goes to the license list when DetailView emits delete', async () => {
    const wrapper = createWrapper()
    wrapper.findComponent({ name: 'DetailView' }).vm.$emit('delete')
    await wrapper.vm.$nextTick()
    expect(routerPushSpy).toHaveBeenCalledWith({ name: 'software-license' })
  })
})
