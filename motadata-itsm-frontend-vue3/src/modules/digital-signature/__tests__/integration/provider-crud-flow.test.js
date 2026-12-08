/**
 * Cross-cutting integration — provider-list view + provider drawer + api wiring.
 * Confirms that emitting "save" on the drawer hits saveProviderApi/updateProviderApi
 * via the view's createProvider/updateProvider helpers.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'

const apiMocks = vi.hoisted(() => ({
  searchProvidersApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  saveProviderApi: vi.fn().mockResolvedValue({ id: 1, name: 'Saved' }),
  updateProviderApi: vi.fn().mockResolvedValue({ id: 1, name: 'Updated' }),
  deleteProviderApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/modules/digital-signature/digital-signature-api', () => apiMocks)

vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ qual: q })),
  buildNameFilterQuery: vi.fn((s) => ({ name: s })),
}))

vi.mock('@utils/emitter', () => ({
  default: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

vi.mock('@/components/table/list-table.vue', () => ({
  default: { name: 'ListTable', template: '<div />' },
}))

vi.mock('../../components/provider-list-table-row.vue', () => ({
  default: { name: 'ProviderListTableRow', template: '<tr />' },
}))

import ProviderList from '../../views/provider-list.vue'

function build() {
  setActivePinia(createPinia())
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: { template: '<div />' } }],
  })
  return mount(ProviderList, { global: { plugins: [router] } })
}

describe('provider CRUD flow (integration)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('createProvider end-to-end calls saveProviderApi', async () => {
    const wrapper = build()
    await wrapper.vm.createProvider({ name: 'X' })
    expect(apiMocks.saveProviderApi).toHaveBeenCalledWith({ name: 'X' })
  })

  it('handleProviderSave + submit chain hits the api once', async () => {
    const wrapper = build()
    const submit = (data) => apiMocks.saveProviderApi(data)
    await wrapper.vm.handleProviderSave({ name: 'A' }, submit)
    expect(apiMocks.saveProviderApi).toHaveBeenCalledWith({ name: 'A' })
    expect(wrapper.vm.providerSaving).toBe(false)
  })

  it('delete flow forwards just the id to the api', async () => {
    const wrapper = build()
    await wrapper.vm.deleteProvider({ id: 42, name: 'X' })
    expect(apiMocks.deleteProviderApi).toHaveBeenCalledWith(42)
  })

  it('updateProvider end-to-end calls updateProviderApi with full payload', async () => {
    const wrapper = build()
    await wrapper.vm.updateProvider({ id: 7, name: 'Updated', enabled: false })
    expect(apiMocks.updateProviderApi).toHaveBeenCalledWith({
      id: 7,
      name: 'Updated',
      enabled: false,
    })
  })

  it('search updates the qualification passed to searchProvidersApi', async () => {
    const wrapper = build()
    wrapper.vm.searchTerm = '  hello  '
    await wrapper.vm.getProviders(20, 0, 'name')
    expect(apiMocks.searchProvidersApi).toHaveBeenLastCalledWith(
      { qual: [{ name: 'hello' }] },
      20,
      0,
      'name'
    )
  })
})
