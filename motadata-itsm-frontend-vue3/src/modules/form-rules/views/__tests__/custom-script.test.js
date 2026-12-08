import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => String(v)),
}))

vi.mock('../../../form/custom-script-api', () => ({
  deleteCustomScriptApi: vi.fn().mockResolvedValue({}),
  searchCustomScriptApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  createCustomScriptApi: vi.fn().mockResolvedValue({ id: 1 }),
  updateCustomScriptApi: vi.fn().mockResolvedValue({ id: 1 }),
}))

vi.mock('../../components/custom-script-from.vue', () => ({
  default: { name: 'CustomScriptForm', template: '<div />', props: ['formData', 'resetForm'] },
}))

import { searchCustomScriptApi, deleteCustomScriptApi, createCustomScriptApi, updateCustomScriptApi } from '../../../form/custom-script-api'
import CustomScriptView from '../custom-script.vue'

describe('CustomScriptView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(searchCustomScriptApi).mockResolvedValue({ items: [], total: 0 })
    vi.mocked(deleteCustomScriptApi).mockResolvedValue({})
    vi.mocked(createCustomScriptApi).mockResolvedValue({ id: 1 })
    vi.mocked(updateCustomScriptApi).mockResolvedValue({ id: 1 })
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(CustomScriptView)
    expect(wrapper.exists()).toBe(true)
  })

  it('starts with empty searchTerm', () => {
    const wrapper = shallowMountWithPlugins(CustomScriptView)
    expect(wrapper.vm.searchTerm).toBe('')
  })

  it('tableColumns has 4 columns', () => {
    const wrapper = shallowMountWithPlugins(CustomScriptView)
    expect(wrapper.vm.tableColumns).toHaveLength(4)
  })

  it('tableColumns includes name, description, createdAt, actions', () => {
    const wrapper = shallowMountWithPlugins(CustomScriptView)
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('description')
    expect(keys).toContain('createdAt')
    expect(keys).toContain('actions')
  })

  it('getFormRules calls searchCustomScriptApi with searchTerm', async () => {
    const wrapper = shallowMountWithPlugins(CustomScriptView)
    wrapper.vm.searchTerm = 'test'
    await wrapper.vm.getFormRules(10, 0)
    expect(searchCustomScriptApi).toHaveBeenCalledWith({ name: 'test' }, 10, 0)
  })

  it('deleteFormRule calls deleteCustomScriptApi with item id', async () => {
    const wrapper = shallowMountWithPlugins(CustomScriptView)
    await wrapper.vm.deleteFormRule({ id: 5 })
    expect(deleteCustomScriptApi).toHaveBeenCalledWith(5)
  })

  it('createFormRule calls createCustomScriptApi', async () => {
    const wrapper = shallowMountWithPlugins(CustomScriptView)
    await wrapper.vm.createFormRule({ name: 'Script 1' })
    expect(createCustomScriptApi).toHaveBeenCalledWith({ name: 'Script 1' })
  })

  it('updateFormRule calls updateCustomScriptApi', async () => {
    const wrapper = shallowMountWithPlugins(CustomScriptView)
    await wrapper.vm.updateFormRule({ id: 1, name: 'Updated' })
    expect(updateCustomScriptApi).toHaveBeenCalledWith({ id: 1, name: 'Updated' })
  })
})
