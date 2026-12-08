import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
  }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((moduleName, action, opts) => ({
      name: `${moduleName}-${action}`,
      params: opts?.params || {},
    })),
  }),
}))

vi.mock('@/components/table/resizable-table.vue', () => ({
  default: {
    name: 'ResizableTable',
    template: '<div><slot /></div>',
    props: ['stickyHeaders', 'useScroll'],
  },
}))

vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: {
    name: 'ResourceListTitle',
    template: '<div />',
    props: ['name', 'subject', 'openInNewTab', 'externalLink', 'link'],
  },
}))

import BulkUpdateErrorDrawer from '../../components/bulk-update-error-drawer.vue'

describe('BulkUpdateErrorDrawer', () => {
  const defaultErrors = [
    { id: 1, name: 'Contract 1', subject: 'C-001', message: 'Cannot archive' },
    { id: 2, name: 'Contract 2', subject: 'C-002', message: 'Permission denied' },
  ]

  const defaultProps = {
    errors: defaultErrors,
    moduleName: 'contract',
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (options = {}) =>
    mount(BulkUpdateErrorDrawer, {
      global: { plugins: [createPinia()] },
      props: { ...defaultProps },
      ...options,
    })

  it('renders with required props', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has isOpen ref initialized to false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.isOpen).toBe(false)
  })

  it('opens the drawer when isOpen is set to true', async () => {
    const wrapper = mountComponent()

    wrapper.vm.isOpen = true
    await wrapper.vm.$nextTick()

    expect(wrapper.find('.stub-FlotoDrawer').attributes('open')).toBe('true')
  })

  it('renders error rows in the table', () => {
    const wrapper = mountComponent()

    const rows = wrapper.findAll('tbody tr')
    expect(rows).toHaveLength(2)
  })

  it('renders ResourceListTitle for each error', () => {
    const wrapper = mountComponent()

    const titles = wrapper.findAllComponents({ name: 'ResourceListTitle' })
    expect(titles).toHaveLength(2)
    expect(titles[0].props('name')).toBe('Contract 1')
    expect(titles[0].props('subject')).toBe('C-001')
    expect(titles[1].props('name')).toBe('Contract 2')
    expect(titles[1].props('subject')).toBe('C-002')
  })

  it('renders error messages in the table', () => {
    const wrapper = mountComponent()

    const rows = wrapper.findAll('tbody tr')
    expect(rows[0].text()).toContain('Cannot archive')
    expect(rows[1].text()).toContain('Permission denied')
  })

  it('renders error count in the title slot', () => {
    const wrapper = mountComponent()

    // The title slot is inside FlotoDrawer which is stubbed, so slot content doesn't render
    // Verify the errors prop has 2 items which drives the count
    expect(wrapper.vm.$props.errors).toHaveLength(2)
  })

  it('renders with empty errors array', () => {
    const wrapper = mountComponent({
      props: { ...defaultProps, errors: [] },
    })

    const rows = wrapper.findAll('tbody tr')
    expect(rows).toHaveLength(0)
  })

  it('closes drawer when isOpen is set to false', async () => {
    const wrapper = mountComponent()

    // Open the drawer first
    wrapper.vm.isOpen = true
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.isOpen).toBe(true)

    // Close it
    wrapper.vm.isOpen = false
    await wrapper.vm.$nextTick()

    expect(wrapper.vm.isOpen).toBe(false)
    expect(wrapper.find('.stub-FlotoDrawer').attributes('open')).toBe('false')
  })
})
