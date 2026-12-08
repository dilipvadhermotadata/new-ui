import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockGetPiiFieldsApi = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('../../../privacy-setting-api', () => ({
  getPiiFieldsApi: (...a) => mockGetPiiFieldsApi(...a),
}))

import PiiFieldList from '../../privacy-setting/pii-field-list.vue'

function mount() {
  return shallowMount(PiiFieldList)
}

describe('PiiFieldList component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('tableColumns has name and moduleName', () => {
    const keys = mount().vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('moduleName')
  })

  it('getPiiFields calls getPiiFieldsApi with searchTerm', async () => {
    const wrapper = mount()
    wrapper.vm.searchTerm = 'email'
    await wrapper.vm.getPiiFields(10, 0)
    expect(mockGetPiiFieldsApi).toHaveBeenCalledWith({ name: 'email' }, 10, 0)
  })

  it('getPiiFields with empty searchTerm sends empty name filter', async () => {
    const wrapper = mount()
    await wrapper.vm.getPiiFields(20, 5)
    expect(mockGetPiiFieldsApi).toHaveBeenCalledWith({ name: '' }, 20, 5)
  })

  it('getPiiFields returns the API response', async () => {
    mockGetPiiFieldsApi.mockResolvedValueOnce({
      items: [{ id: 1, name: 'email' }],
      total: 1,
    })
    const wrapper = mount()
    const result = await wrapper.vm.getPiiFields(10, 0)
    expect(result.items).toHaveLength(1)
    expect(result.total).toBe(1)
  })

  it('searchTerm is initially empty', () => {
    expect(mount().vm.$.setupState.searchTerm).toBe('')
  })

  it('tableColumns has exactly two columns in the expected order', () => {
    const cols = mount().vm.tableColumns
    expect(cols).toHaveLength(2)
    expect(cols[0]).toEqual({ name: 'field_name', key: 'name' })
    expect(cols[1]).toEqual({ name: 'module', key: 'moduleName' })
  })

  describe('full mount: moduleName slot template', () => {
    it('renders the slot with i18n-translated module name', async () => {
      const { mount: vtuMount } = await import('@vue/test-utils')
      const Crud = {
        name: 'FlotoCrudContainer',
        template: `<div><slot name="moduleName" :item="{ moduleName: 'request' }" /></div>`,
      }
      const w = vtuMount(PiiFieldList, {
        global: {
          stubs: {
            FlotoCrudContainer: Crud,
            MRow: { template: '<div><slot /></div>' },
            MCol: { template: '<div><slot /></div>' },
            MInput: { template: '<input />', props: ['modelValue'] },
            MIcon: { template: '<i />' },
          },
        },
      })
      expect(w.html()).toContain('request')
    })
  })
})
