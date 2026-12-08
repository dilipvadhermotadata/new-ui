/**
 * Test type: Component
 * Covers: components/relation/add-relation-action.vue — two-step menu modes
 */
import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'
import { shallowMount } from '@vue/test-utils'

const relationTypes = vi.hoisted(() => ({ add: null, create: null }))

vi.mock('@/composables/useRelationTypes', () => ({
  useRelationTypes: () => ({
    addRelationOptions: relationTypes.add,
    createRelationOptions: relationTypes.create,
  }),
}))

const stub = vi.hoisted(() => (name) => ({ default: { name, template: '<div />' } }))
vi.mock('@/components/item-selection-list/ticket-list.vue', () => stub('TicketSelectionList'))
vi.mock('@/components/item-selection-list/knowledge-list.vue', () => stub('KnowledgeList'))
vi.mock('@/components/item-selection-list/contract-list.vue', () => stub('ContractList'))
vi.mock('@/components/item-selection-list/purchase-list.vue', () => stub('PurchaseList'))
vi.mock('@/components/item-selection-list/project-list.vue', () => stub('ProjectList'))
vi.mock('@/components/item-selection-list/asset-list.vue', () => stub('AssetList'))
vi.mock('../asset-selection-container.vue', () => stub('AssetSelectionContainer'))
vi.mock('@/modules/ticket/components/ticket-form.vue', () => stub('TicketForm'))
vi.mock('@/modules/service-catalog/views/service-catalog-form.vue', () => stub('ScForm'))
vi.mock('@/modules/asset/components/asset-form.vue', () => stub('AssetForm'))
vi.mock('@/modules/purchase/components/purchase-form.vue', () => stub('PurchaseForm'))
vi.mock('@/modules/knowledge/components/knowledge-form.vue', () => stub('KnowledgeForm'))
vi.mock('@/components/providers/form-rules-provider/form-rules-provider.vue', () =>
  stub('FormRulesProvider')
)
vi.mock('../relation-api', () => ({
  getEligableRelationApi: vi.fn(),
  bulkAddRelationApi: vi.fn(),
  createAndRelateApi: vi.fn(),
}))

import AddRelationAction from '../add-relation-action.vue'

const menu = (add, create) => {
  relationTypes.add = ref(add)
  relationTypes.create = ref(create)
  const wrapper = shallowMount(AddRelationAction, {
    props: { moduleName: 'asset', subModuleName: 'asset_consumable', resourceId: 1 },
  })
  return wrapper.vm.$.setupState.menuOptions.map((o) => o.value)
}

const contract = { text: 'Contract', value: 'contract', key: 'contract' }
const request = { text: 'Request', value: 'request', key: 'request' }

describe('AddRelationAction menu', () => {
  it('asks link-or-create first when both have modules', () => {
    expect(menu([contract, request], [request])).toEqual(['link', 'create'])
  })

  // Consumables: contracts are linked, never authored here, so Create And
  // Relate had nothing behind it and opened a "No Data Found" list.
  it('skips the empty mode and lists the only mode’s modules directly', () => {
    expect(menu([contract], [])).toEqual(['contract'])
  })
})
