import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockReplace = vi.fn()
const mockPush = vi.fn()
const mockBack = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
    back: mockBack,
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

vi.mock('@modules/import-csv-batch/views/list.vue', () => ({
  default: { template: '<div class="csv-batch-list" />', props: ['viewRouteName'] },
}))

import ImportCsvList from '../../views/import-csv-list.vue'

describe('CportalCsvBatchList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  const mountComponent = (options = {}) => {
    return shallowMount(ImportCsvList, {
      global: {
        plugins: [createPinia()],
        stubs: {
          CsvBatchList: { template: '<div class="csv-batch-list" />', props: ['viewRouteName'] },
        },
      },
      ...options,
    })
  }

  it('renders component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(ImportCsvList.name || ImportCsvList.__name).toBe('CportalCsvBatchList')
  })
})
