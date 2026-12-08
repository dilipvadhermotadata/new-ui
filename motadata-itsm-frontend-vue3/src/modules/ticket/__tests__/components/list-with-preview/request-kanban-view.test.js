import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'request' }, query: {}, meta: {} }),
}))
vi.mock('../../../ticket-api', () => ({
  getTicketsByStatusIdApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

import RequestKanbanView from '../../../components/list-with-preview/request-kanban-view.vue'

describe('request-kanban-view.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  const mount = (props = {}) =>
    shallowMount(RequestKanbanView, {
      props: { ...props },
      global: {
        stubs: {
          KanbanView: { template: '<div class="kanban-stub" />' },
          FormRulesProvider: { template: '<div class="form-rules-stub"><slot /></div>' },
        },
      },
    })

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('computes moduleName from route params', () => {
    expect(mount().vm.moduleName).toBe('request')
  })

  it('uses dashboardModuleName prop when provided', () => {
    expect(mount({ dashboardModuleName: 'problem' }).vm.moduleName).toBe('problem')
  })

  it('handleUpdate resolves with the item', async () => {
    const wrapper = mount()
    const item = { id: 1 }
    const result = await wrapper.vm.handleUpdate(item)
    expect(result).toEqual(item)
  })

  it('wraps KanbanView in FormRulesProvider', () => {
    const wrapper = mount()
    expect(wrapper.find('.form-rules-stub').exists()).toBe(true)
    expect(wrapper.find('.kanban-stub').exists()).toBe(true)
  })
})
