import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const { mockGetModuleRoute, mockResolve } = vi.hoisted(() => ({
  mockGetModuleRoute: vi.fn((moduleName, routeName, args) => ({
    name: `${moduleName}.${routeName}`,
    ...args,
  })),
  mockResolve: vi.fn((route) => ({
    href: `/${route.name}/${route.params.id}/${route.params.ticketType || route.params.assetType || route.params.ciType || ''}`,
  })),
}))

vi.mock('vue-router', () => ({ useRouter: () => ({ resolve: mockResolve }) }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: mockGetModuleRoute }),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({
    requestStatus: { value: [] },
    problemStatus: { value: [] },
    changeStatus: { value: [] },
    releaseStatus: { value: [] },
    assetStatus: { value: [] },
    cmdbStatus: { value: [] },
    purchaseStatus: { value: [] },
  }),
}))
vi.mock('@/state/priority/helpers', () => ({
  usePriorityComputed: () => ({ priorities: { value: [] } }),
}))
vi.mock('@/components/detail-card/detail-card.vue', () => ({
  default: {
    name: 'DetailCard',
    template: '<div class="detail-card"><slot name="header" /><slot name="meta" /></div>',
  },
}))
vi.mock('@/components/detail-empty-state/detail-empty-state.vue', () => ({
  default: { name: 'DetailEmptyState', template: '<div class="empty" />' },
}))

import RelationCardsV2 from '../relation-cards-v2.vue'

const mountComp = (moduleName, items) =>
  mount(RelationCardsV2, {
    props: {
      moduleName,
      fetchFn: () => Promise.resolve({ items }),
      disabled: true,
    },
    global: {
      stubs: { FlotoContentLoader: { template: '<div><slot /></div>' } },
    },
  })

describe('RelationCardsV2 navigation', () => {
  it('links a ticket relation to its ticket detail route', async () => {
    const wrapper = mountComp('request', [{ id: 7, name: 'SR-7', subject: 'Printer down' }])
    await flushPromises()

    expect(mockGetModuleRoute).toHaveBeenCalledWith('ticket', 'view', {
      params: { id: 7, ticketType: 'request' },
    })
    const a = wrapper.get('a')
    expect(a.attributes('href')).toBe('/ticket.view/7/request')
    expect(a.attributes('target')).toBe('_blank')
  })

  it('splits a compound asset id into id and asset type', async () => {
    mountComp('asset', [{ id: '12:computer', name: 'Laptop-1' }])
    await flushPromises()

    expect(mockGetModuleRoute).toHaveBeenCalledWith('asset', 'view', {
      params: { id: '12', assetType: 'computer' },
    })
  })

  it('renders plain text when the route cannot be resolved', async () => {
    mockResolve.mockImplementationOnce(() => {
      throw new Error('no route')
    })
    const wrapper = mountComp('cmdb', [{ id: 3, name: 'CI-3' }])
    await flushPromises()

    expect(wrapper.find('a').exists()).toBe(false)
    expect(wrapper.text()).toContain('CI-3')
  })
})

describe('RelationCardsV2 fields per module', () => {
  const metaText = async (moduleName, item) => {
    const wrapper = mountComp(moduleName, [item])
    await flushPromises()
    return wrapper.text()
  }

  it('titles a CI from its ci* pair', async () => {
    const text = await metaText('cmdb', { id: 3, ciName: 'CI-3', ciDisplayName: 'Core switch' })
    expect(text).toContain('CI-3')
    expect(text).toContain('Core switch')
  })

  // Contracts carry the id in `name` and the title in `displayName`.
  it('shows a contract id, title and its table columns', async () => {
    const text = await metaText('contract', {
      id: 4,
      name: 'CNT-4',
      displayName: 'Printer AMC',
      contractNumber: 'AMC-99',
      contractStatus: 'active',
    })
    expect(text).toContain('CNT-4')
    expect(text).toContain('Printer AMC')
    expect(text).toContain('contract_number:AMC-99')
    expect(text).toContain('status:active')
    expect(text).toContain('contract_start_date:---')
  })

  it('labels a knowledge status instead of printing its key', async () => {
    const text = await metaText('knowledge', {
      id: 5,
      name: 'KB-5',
      subject: 'VPN',
      status: 'draft',
    })
    expect(text).toContain('author:unassigned')
    expect(text).toMatch(/status:\s*\S/)
    expect(text).not.toContain('status:---')
  })

  it('always lists a ticket assignee, unassigned when nobody holds it', async () => {
    const text = await metaText('problem', { id: 1, name: 'PBM-1', subject: 'j' })
    expect(text).toContain('assignee:unassigned')
  })

  it('shows purchase order number and required-by date', async () => {
    const text = await metaText('purchase', {
      id: 6,
      name: 'PUR-6',
      displayName: 'Laptops',
      orderNumber: 'PO-6',
    })
    expect(text).toContain('PUR-6')
    expect(text).toContain('order_number:PO-6')
    expect(text).toContain('required_by:---')
  })
})
