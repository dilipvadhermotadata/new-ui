import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'request', id: '1' }, query: {}, meta: {} }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n) => ({ name: n ? `${m}.${n}` : m })),
    getRoute: vi.fn((n) => ({ name: n })),
    setCurrentModule: vi.fn(),
  }),
}))

import BulkUpdateErrorDrawer from '../../components/bulk-update-error-drawer.vue'

describe('bulk-update-error-drawer.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  const errors = [
    { id: 1, name: 'REQ-1', subject: 'Test', message: 'Error 1' },
    { id: 2, name: 'REQ-2', subject: 'Test2', message: 'Error 2' },
  ]

  const mount = (props = {}) =>
    shallowMount(BulkUpdateErrorDrawer, {
      props: { errors, moduleName: 'request', ...props },
      global: {
        stubs: {
          ResizableTable: { template: '<div><slot /></div>' },
          ResourceListTitle: { template: '<div />' },
        },
      },
    })

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('isOpen defaults to false', () => {
    expect(mount().vm.isOpen).toBe(false)
  })

  it('accepts errors prop', () => {
    expect(mount().props('errors')).toHaveLength(2)
  })

  it('renders error rows matching errors length', () => {
    const wrapper = mount()
    const rows = wrapper.findAll('tbody tr')
    expect(rows).toHaveLength(2)
  })

  it('displays error messages in the table', () => {
    const wrapper = mount()
    expect(wrapper.text()).toContain('Error 1')
    expect(wrapper.text()).toContain('Error 2')
  })
})
