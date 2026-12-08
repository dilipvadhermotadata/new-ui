import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({
    resolve: vi.fn((link) => ({ href: `/ticket/view/${link?.params?.id || ''}` })),
    push: vi.fn(),
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((mod, route, opts) => ({
      name: `${mod}-${route}`,
      params: opts?.params,
    })),
  }),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((d) => String(d)),
}))

import RequestItem from '../request-item.vue'

describe('RequestItem', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const defaultRequest = {
    id: 1,
    name: 'REQ-001',
    subject: 'Test subject',
    statusId: 10,
    priorityId: 2,
    createdAt: 1700000000000,
    requesterData: { name: 'John Doe', email: 'john@example.com' },
  }

  const mountComponent = (props = {}) =>
    shallowMount(RequestItem, {
      props: {
        request: defaultRequest,
        moduleName: 'request',
        isPrimary: false,
        ...props,
      },
      global: { plugins: [createPinia()] },
    })

  it('renders without error', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts request prop', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('request')).toEqual(defaultRequest)
  })

  it('accepts moduleName prop', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('moduleName')).toBe('request')
  })

  it('isPrimary defaults to false', () => {
    const wrapper = mountComponent()
    expect(wrapper.props('isPrimary')).toBe(false)
  })

  it('accepts isPrimary=true prop', () => {
    const wrapper = mountComponent({ isPrimary: true })
    expect(wrapper.props('isPrimary')).toBe(true)
  })

  it('renders request name in template', () => {
    const wrapper = mountComponent()
    expect(wrapper.html()).toContain('REQ-001')
  })

  it('renders request subject in template', () => {
    const wrapper = mountComponent()
    expect(wrapper.html()).toContain('Test subject')
  })

  it('renders requester name', () => {
    const wrapper = mountComponent()
    expect(wrapper.html()).toContain('John Doe')
  })

  it('applies shadow-md class when isPrimary is true', () => {
    const wrapper = mountComponent({ isPrimary: true })
    expect(wrapper.find('.request-item-container').classes()).toContain('shadow-md')
  })

  it('does not apply shadow-md when isPrimary is false', () => {
    const wrapper = mountComponent({ isPrimary: false })
    const container = wrapper.find('.request-item-container')
    expect(container.classes()).not.toContain('shadow-md')
  })

  it('renders actions slot content', () => {
    const wrapper = shallowMount(RequestItem, {
      props: { request: defaultRequest, moduleName: 'request' },
      slots: { actions: '<button id="action-btn">Action</button>' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.find('#action-btn').exists()).toBe(true)
  })

  it('falls back to email when requesterData.name is empty', () => {
    const request = { ...defaultRequest, requesterData: { name: '', email: 'fallback@test.com' } }
    const wrapper = mountComponent({ request })
    expect(wrapper.html()).toContain('fallback@test.com')
  })
})
