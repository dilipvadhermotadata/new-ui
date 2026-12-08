import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { ticketType: 'request' }, query: {}, meta: {}, name: '' }),
  useRouter: () => ({ push: vi.fn(), resolve: vi.fn(() => ({ href: '/' })) }),
}))

vi.mock('../../../ticket-api', () => ({
  getTicketsByStatusIdApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

vi.mock('@/components/kanban-view/kanban-view.vue', () => ({
  default: { name: 'KanbanView', template: '<div/>' },
}))

vi.mock('@components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: { name: 'FormRulesProvider', template: '<div><slot/></div>' },
}))

import RequestKanbanView from '../request-kanban-view.vue'
import { getTicketsByStatusIdApi } from '../../../ticket-api'

describe('RequestKanbanView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const mountComponent = (props = {}) =>
    shallowMount(RequestKanbanView, {
      props: {
        dashboardModuleName: undefined,
        defaultQualifications: null,
        searchTitle: null,
        backLink: undefined,
        ...props,
      },
      global: { plugins: [createPinia()] },
    })

  it('renders without error', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('moduleName computed uses dashboardModuleName if provided', () => {
    const wrapper = mountComponent({ dashboardModuleName: 'incident' })
    expect(wrapper.vm.$.setupState.moduleName).toBe('incident')
  })

  it('moduleName computed falls back to route.params.ticketType', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.moduleName).toBe('request')
  })

  it('accepts searchTitle prop', () => {
    const wrapper = mountComponent({ searchTitle: 'My Requests' })
    expect(wrapper.props('searchTitle')).toBe('My Requests')
  })

  it('accepts backLink prop', () => {
    const backLink = { name: 'request-list' }
    const wrapper = mountComponent({ backLink })
    expect(wrapper.props('backLink')).toEqual(backLink)
  })

  it('accepts defaultQualifications prop', () => {
    const qual = { groups: [{ x: 1 }] }
    const wrapper = mountComponent({ defaultQualifications: qual })
    expect(wrapper.props('defaultQualifications')).toEqual(qual)
  })

  it('getTicketsByStatusId calls getTicketsByStatusIdApi with defaultQualifications when set', async () => {
    const qual = { groups: [{ x: 1 }] }
    const wrapper = mountComponent({ defaultQualifications: qual })
    await wrapper.vm.$.setupState.getTicketsByStatusId(1, {}, 10, 0, 'id')
    expect(getTicketsByStatusIdApi).toHaveBeenCalledWith(1, 'request', qual, 10, 0, 'id')
  })

  it('getTicketsByStatusId uses passed qualifications when defaultQualifications is null', async () => {
    const wrapper = mountComponent({ defaultQualifications: null })
    const qual = { groups: [] }
    await wrapper.vm.$.setupState.getTicketsByStatusId(1, qual, 10, 0, 'id')
    expect(getTicketsByStatusIdApi).toHaveBeenCalledWith(1, 'request', qual, 10, 0, 'id')
  })

  it('handleUpdate returns resolved promise with item', async () => {
    const wrapper = mountComponent()
    const item = { id: 5, subject: 'Test' }
    const result = await wrapper.vm.$.setupState.handleUpdate(item)
    expect(result).toEqual(item)
  })
})
