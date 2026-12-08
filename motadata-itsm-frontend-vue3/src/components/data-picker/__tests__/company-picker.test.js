import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ref } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import CompanyPicker from '../company-picker.vue'
import { getCompaniesApi } from '@/modules/organization/company-api'

const mockCompaniesOptions = vi.fn(() => [
  { key: 1, text: 'Company A', id: 1 },
  { key: 2, text: 'Company B', id: 2, archived: true },
  { key: 3, text: 'Company C', id: 3 },
])
const mockIsCompaniesLoaded = vi.fn(() => false)
const mockFetchCompany = vi.fn()

vi.mock('@/state/company', () => ({
  useCompanyComputed: () => ({
    companiesOptions: {
      get value() {
        return mockCompaniesOptions()
      },
    },
    isCompaniesLoaded: {
      get value() {
        return mockIsCompaniesLoaded()
      },
    },
  }),
  useCompanyMethods: () => ({
    fetchCompany: mockFetchCompany,
  }),
}))

// Renders the real en `name_archived` template so assertions also cover the interpolated name.
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key, params) => (key === 'name_archived' ? `${params.name} (Archived)` : key),
    tc: (key) => key,
  }),
}))

vi.mock('@/modules/organization/company-api', () => ({
  getCompaniesApi: vi.fn(() => Promise.resolve({ items: [] })),
}))

describe('CompanyPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockCompaniesOptions.mockReturnValue([
      { key: 1, text: 'Company A', id: 1 },
      { key: 2, text: 'Company B', id: 2, archived: true },
      { key: 3, text: 'Company C', id: 3 },
    ])
    mockIsCompaniesLoaded.mockReturnValue(false)
  })

  const wrap = (props = {}) => mount(CompanyPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('filters out archived options', () => {
    const wrapper = wrap()
    const optionsResult = wrapper.vm.$.setupState.options
    const nonArchived = optionsResult.filter((o) => !o.archived)
    expect(nonArchived.length).toBeGreaterThanOrEqual(2)
  })

  it('calls fetchCompany on mount when not loaded', () => {
    wrap()
    expect(mockFetchCompany).toHaveBeenCalled()
  })

  it('does not call fetchCompany when already loaded', () => {
    mockIsCompaniesLoaded.mockReturnValue(true)
    wrap()
    expect(mockFetchCompany).not.toHaveBeenCalled()
  })

  it('options computed includes selected archived items as disabled', () => {
    const wrapper = wrap({ modelValue: 2 })
    const opts = wrapper.vm.$.setupState.options
    const item2 = opts.find((o) => o.key === 2)
    expect(item2).toBeTruthy()
    expect(item2.disabled).toBe(true)
  })

  // Regression: a sentinel value (e.g. the trigger's "any" = -1) supplied via
  // additional-options must be recognized as a known option, NOT resolved against the
  // archived API. The options watcher re-fires ASYNC (after companies load), where a
  // getCurrentInstance()-based read returned null → -1 looked "missing" → an endless
  // /api/company/search loop. useAttrs() reads additional-options reliably in that
  // async callback, so nothing is fetched.
  it('does NOT fetch for a sentinel value provided via additional-options', async () => {
    mockIsCompaniesLoaded.mockReturnValue(true)
    const wrapper = mount(CompanyPicker, {
      props: { modelValue: -1 },
      attrs: { 'additional-options': [{ text: 'any', key: -1 }] },
    })
    await flushPromises()
    await flushPromises()
    expect(getCompaniesApi).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  // Bug 48702: deleting a company only soft-removes it server-side, and
  // /company/search/byqual returns removed companies only when `archived=true` is sent.
  describe('deleted company on an existing record (Bug 48702)', () => {
    const DELETED_COMPANY_ID = 99
    const LIVE_COMPANY_BEYOND_STORE_PAGE_ID = 1500
    const UNKNOWN_COMPANY_ID = 404
    const serverCompanies = [
      { id: DELETED_COMPANY_ID, displayName: 'Deleted Company A', archived: true },
      { id: LIVE_COMPANY_BEYOND_STORE_PAGE_ID, displayName: 'Live Company', archived: false },
    ]
    const searchCompaniesLikeServer = (filters, _limit, _offset, params = {}) =>
      Promise.resolve({
        items: serverCompanies.filter(
          (c) => filters.ids.includes(c.id) && (params.archived || !c.archived)
        ),
      })
    const findOption = (wrapper, key) => wrapper.vm.$.setupState.options.find((o) => o.key === key)

    beforeEach(() => {
      mockIsCompaniesLoaded.mockReturnValue(true)
      getCompaniesApi.mockImplementation(searchCompaniesLikeServer)
    })

    afterEach(() => {
      getCompaniesApi.mockImplementation(() => Promise.resolve({ items: [] }))
    })

    // Bounded microtask ticks, not flushPromises: the old loop never yields to a macrotask.
    // Unmount before asserting so a failure can't leave the loop running.
    it('looks up an unresolvable company once instead of looping', async () => {
      const wrapper = wrap({ modelValue: UNKNOWN_COMPANY_ID })
      for (let tick = 0; tick < 50; tick++) await Promise.resolve()
      wrapper.unmount()

      expect(getCompaniesApi).toHaveBeenCalledTimes(1)
    })

    it('shows a deleted company as a disabled "(archived)" option', async () => {
      const wrapper = wrap({ modelValue: DELETED_COMPANY_ID })
      await flushPromises()

      expect(getCompaniesApi).toHaveBeenCalledWith(
        { ids: [DELETED_COMPANY_ID] },
        undefined,
        undefined,
        { archived: true }
      )
      expect(findOption(wrapper, DELETED_COMPANY_ID)).toMatchObject({
        text: 'Deleted Company A (Archived)',
        disabled: true,
      })
      wrapper.unmount()
    })

    it('resolves the deleted company once the store loads empty, and keeps it after a new company is created', async () => {
      const storeCompanies = ref([])
      mockIsCompaniesLoaded.mockReturnValue(false)
      mockCompaniesOptions.mockImplementation(() => storeCompanies.value)
      const wrapper = wrap({ modelValue: DELETED_COMPANY_ID })
      await flushPromises()
      expect(getCompaniesApi).not.toHaveBeenCalled()

      // The deleted company was the only one, so the store loads an empty list.
      mockIsCompaniesLoaded.mockReturnValue(true)
      storeCompanies.value = []
      await flushPromises()
      expect(findOption(wrapper, DELETED_COMPANY_ID)?.text).toBe('Deleted Company A (Archived)')

      storeCompanies.value = [{ key: 5, text: 'Company B', id: 5 }]
      await flushPromises()
      expect(findOption(wrapper, 5)).toBeTruthy()
      expect(findOption(wrapper, DELETED_COMPANY_ID)?.text).toBe('Deleted Company A (Archived)')
      wrapper.unmount()
    })

    it('shows a live company missing from the loaded store page without the archived suffix', async () => {
      const wrapper = wrap({ modelValue: LIVE_COMPANY_BEYOND_STORE_PAGE_ID })
      await flushPromises()

      expect(findOption(wrapper, LIVE_COMPANY_BEYOND_STORE_PAGE_ID)?.text).toBe('Live Company')
      wrapper.unmount()
    })
  })
})
