import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    resolve: vi.fn(() => ({ href: '/ticket/request/1' })),
  }),
  useRoute: () => ({ params: { ticketType: 'request', id: '1' }, query: {}, meta: {} }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n, opts) => ({ name: `${m}.${n}`, ...opts })),
  }),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => `formatted-${v}`),
}))

import RequestItem from '../../../components/action-menu-items/merge/request-item.vue'

describe('RequestItem', () => {
  const defaultProps = {
    request: {
      id: 1,
      name: 'REQ-001',
      subject: 'Test Request',
      statusId: 5,
      priorityId: 3,
      requesterData: { name: 'John Doe', email: 'john@test.com' },
      createdAt: '2025-01-01T00:00:00Z',
    },
    moduleName: 'request',
    isPrimary: false,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (props = {}) => {
    return shallowMount(RequestItem, {
      props: { ...defaultProps, ...props },
      global: {
        stubs: {
          FlotoStatusPicker: { template: '<div class="stub-FlotoStatusPicker"><slot name="trigger" /></div>', props: ['modelValue', 'moduleName'] },
          FlotoPriorityPicker: { template: '<div class="stub-FlotoPriorityPicker"><slot name="trigger" /></div>', props: ['modelValue', 'moduleName'] },
          FlotoDropdownTrigger: { template: '<div class="stub-FlotoDropdownTrigger" />' },
        },
      },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('displays request name and subject', () => {
    const wrapper = mountComponent()
    expect(wrapper.html()).toContain('REQ-001')
    expect(wrapper.html()).toContain('Test Request')
  })

  it('displays requester name when available', () => {
    const wrapper = mountComponent()
    expect(wrapper.html()).toContain('John Doe')
  })

  it('displays requester email when name is not available', () => {
    const wrapper = mountComponent({
      request: {
        ...defaultProps.request,
        requesterData: { email: 'jane@test.com' },
      },
    })
    expect(wrapper.html()).toContain('jane@test.com')
  })

  it('adds shadow-md class when isPrimary is true', () => {
    const wrapper = mountComponent({ isPrimary: true })
    expect(wrapper.find('.request-item-container').classes()).toContain('shadow-md')
  })

  it('does not add shadow-md class when isPrimary is false', () => {
    const wrapper = mountComponent({ isPrimary: false })
    expect(wrapper.find('.request-item-container').classes()).not.toContain('shadow-md')
  })

  it('renders actions slot', () => {
    const wrapper = shallowMount(RequestItem, {
      props: defaultProps,
      slots: {
        actions: '<button class="test-action">Action</button>',
      },
      global: {
        stubs: {
          FlotoStatusPicker: { template: '<div class="stub-FlotoStatusPicker"><slot name="trigger" /></div>' },
          FlotoPriorityPicker: { template: '<div class="stub-FlotoPriorityPicker"><slot name="trigger" /></div>' },
          FlotoDropdownTrigger: { template: '<div class="stub-FlotoDropdownTrigger" />' },
        },
      },
    })
    expect(wrapper.html()).toContain('test-action')
  })

  it('renders formatted date', () => {
    const wrapper = mountComponent()
    expect(wrapper.html()).toContain('formatted-2025-01-01T00:00:00Z')
  })
})
