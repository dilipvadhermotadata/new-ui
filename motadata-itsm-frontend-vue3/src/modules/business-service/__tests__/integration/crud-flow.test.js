import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../../business-service-api', () => ({
  getBusinessServiceApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteBusinessServiceApi: vi.fn().mockResolvedValue({}),
  createBusinessServiceApi: vi.fn().mockResolvedValue({ id: 1, name: 'New' }),
  updateBusinessServiceApi: vi.fn().mockResolvedValue({ id: 1, name: 'Updated' }),
}))

import List from '../../views/list.vue'
import {
  getBusinessServiceApi,
  deleteBusinessServiceApi,
  createBusinessServiceApi,
  updateBusinessServiceApi,
} from '../../business-service-api'

const AdminPageStub = {
  name: 'AdminPage',
  props: ['removeScroll'],
  template: '<div class="stub-AdminPage"><slot /></div>',
}

const makeFlotoCrudStub = () => ({
  name: 'FlotoCrudContainer',
  props: {
    fetchFn: Function,
    deleteFn: Function,
    updateFn: Function,
    createFn: Function,
    columns: Array,
    asTable: Boolean,
  },
  setup(props) {
    return { props }
  },
  template: `
    <div class="stub-FlotoCrudContainer">
      <slot name="add-controls" :refreshList="() => {}" :create="() => {}" />
    </div>
  `,
})

describe('business-service CRUD integration flow', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(List, {
      global: {
        stubs: {
          AdminPage: AdminPageStub,
          FlotoCrudContainer: makeFlotoCrudStub(),
        },
      },
    })
  })

  it('searchTerm defaults to empty string and is used in the first fetch', async () => {
    const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
    await fetchFn(10, 0)
    expect(getBusinessServiceApi).toHaveBeenCalledWith({ filter: '' }, 10, 0)
  })

  it('updating searchTerm via MInput causes the next fetch to use the new value', async () => {
    const input = wrapper.findComponent({ name: 'MInput' })
    await input.vm.$emit('update:modelValue', 'email')
    const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
    await fetchFn(10, 0)
    expect(getBusinessServiceApi).toHaveBeenCalledWith({ filter: 'email' }, 10, 0)
  })

  it('clearing searchTerm resets filter to empty string on next fetch', async () => {
    const input = wrapper.findComponent({ name: 'MInput' })
    await input.vm.$emit('update:modelValue', 'vpn')
    await input.vm.$emit('update:modelValue', '')
    const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
    await fetchFn(10, 0)
    expect(getBusinessServiceApi).toHaveBeenCalledWith({ filter: '' }, 10, 0)
  })

  it('create flow calls createBusinessServiceApi with form data', async () => {
    const createFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('createFn')
    const payload = { name: 'Email Service', description: 'Handles email' }
    await createFn(payload)
    expect(createBusinessServiceApi).toHaveBeenCalledWith(payload)
  })

  it('update flow calls updateBusinessServiceApi with updated data', async () => {
    const updateFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('updateFn')
    const payload = { id: 5, name: 'VPN Service', description: 'Updated' }
    await updateFn(payload)
    expect(updateBusinessServiceApi).toHaveBeenCalledWith(payload)
  })

  it('delete flow calls deleteBusinessServiceApi with only the id', async () => {
    const deleteFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('deleteFn')
    await deleteFn({ id: 3, name: 'DNS Service' })
    expect(deleteBusinessServiceApi).toHaveBeenCalledWith(3)
    expect(deleteBusinessServiceApi).not.toHaveBeenCalledWith(expect.objectContaining({ name: 'DNS Service' }))
  })

  it('fetch returns the items and total from the API response', async () => {
    const items = [{ id: 1, name: 'Email', description: 'Mail' }]
    getBusinessServiceApi.mockResolvedValueOnce({ items, total: 1 })
    const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
    const result = await fetchFn(10, 0)
    expect(result).toEqual({ items, total: 1 })
  })

  it('create flow returns the created item from the API response', async () => {
    const created = { id: 7, name: 'Network Service' }
    createBusinessServiceApi.mockResolvedValueOnce(created)
    const createFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('createFn')
    const result = await createFn({ name: 'Network Service', description: '' })
    expect(result).toEqual(created)
  })
})
