/**
 * Test type: Component
 * Covers: modules/contracts/components/detail.vue — the split-view tab hover card
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: 1 }, query: {} }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: ref(false), user: ref({ id: 1 }) }),
}))
vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: () => ({ technicianOptions: ref([]) }),
}))
vi.mock('@/state/contract-type/helpers', () => ({
  useContractTypeComputed: () => ({ contractTypeOptions: ref([{ key: 4, text: 'AMC' }]) }),
}))
vi.mock('@/state/form/helpers', () => ({
  useFormMethods: () => ({ fetchForm: vi.fn().mockResolvedValue(undefined) }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: vi.fn(() => ({ name: 'contract' })) }),
}))
vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: ref([]) }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/components/relation/relation-api', () => ({
  getRelationCountApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@/modules/digital-signature/digital-signature-api', () => ({
  searchResourceDigitalSignaturesApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('../../contracts-api', () => ({
  getApi: vi.fn().mockResolvedValue({ id: 1, name: 'CON-1', contractTypeId: 4 }),
  updateApi: vi.fn().mockResolvedValue({}),
  deleteApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@/components/audit/audit-container.vue', () => ({
  default: { name: 'AuditContainer', template: '<div />' },
}))
vi.mock('@/components/relation/relation-container.vue', () => ({
  default: { name: 'RelationContainer', template: '<div />' },
}))
vi.mock('@/components/signature/signature-container.vue', () => ({
  default: { name: 'SignatureContainer', template: '<div />' },
}))
vi.mock('../action-menu.vue', () => ({ default: { name: 'ActionMenu', template: '<div />' } }))
vi.mock('../detail/detail-v2.vue', () => ({
  default: { name: 'ContractDetailV2', template: '<div />' },
}))
vi.mock('../overview/contract-overview.vue', () => ({
  default: { name: 'ContractOverview', template: '<div />' },
}))
vi.mock('../renewal-contracts-tab.vue', () => ({
  default: { name: 'RenewalContractsTab', template: '<div />' },
}))
vi.mock('../child-contracts-tab.vue', () => ({
  default: { name: 'ChildContractsTab', template: '<div />' },
}))
vi.mock('../renew-contract-btn.vue', () => ({
  default: { name: 'RenewContractBtn', template: '<div />' },
}))

// Captures the hover-card map the detail registers, so it can be driven with a
// record directly instead of through the open-panels store.
vi.mock('@/composables/usePanelTabInfo', () => ({ usePanelTabInfo: vi.fn() }))
import { usePanelTabInfo } from '@/composables/usePanelTabInfo'
const panelMeta = (record) => usePanelTabInfo.mock.calls.at(-1)[2](record).meta

import Detail from '../detail.vue'

const mountDetail = () => shallowMount(Detail, { props: { moduleName: 'contract', resourceId: 1 } })

describe('ContractDetail — split-view tab meta', () => {
  beforeEach(() => vi.clearAllMocks())

  it('publishes status, type and end date', async () => {
    // The type is read off the loaded contract, not the record handed to the map.
    mountDetail()
    await flushPromises()
    expect(
      panelMeta({ id: 1, contractStatus: 'active', activationEndTime: 1700000000000 }).entries
    ).toEqual([
      { key: 'status', label: 'active', color: 'var(--secondary-green)' },
      { key: 'type', prefix: 'type', label: 'AMC' },
      { key: 'end_date', prefix: 'end_date', label: 'dt:1700000000000' },
    ])
  })

  it('skips an unknown type, a missing status and a missing end date', async () => {
    const { getApi } = await import('../../contracts-api')
    getApi.mockResolvedValueOnce({ id: 1, contractTypeId: 99 })
    mountDetail()
    await flushPromises()
    expect(panelMeta({ id: 1 }).entries).toEqual([])
  })

  it('colours every contract status from the shared map', () => {
    mountDetail()
    const colour = (status) => panelMeta({ id: 1, contractStatus: status }).entries[0].color
    expect(colour('not_started')).toBe('var(--secondary-orange)')
    expect(colour('expired')).toBe('var(--neutral-regular)')
    expect(colour('cancelled')).toBe('var(--secondary-red)')
  })
})
