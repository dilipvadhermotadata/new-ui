/**
 * Test type: Component
 * Covers: organization/components/search-preferences-form.vue
 *   - renders, fetches tenant preferences, submits
 *   - MSP-gated 'Company' requester search keyword option (TFS-47413)
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { ref } from 'vue'

const mockEnableMsp = ref(false)
vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: () => ({ enableMsp: mockEnableMsp }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/admin') }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceMethods: () => ({ fetchTenantPreferences: vi.fn() }),
}))
vi.mock('lodash/uniq', () => ({ default: (arr) => [...new Set(arr)] }))

const mockGetTenantPrefrencesApi = vi.fn().mockResolvedValue({ searchEngineType: 'elastic' })
const mockUpdateTenantPrefrencesApi = vi.fn().mockResolvedValue({ searchEngineType: 'elastic' })

vi.mock('../../tenant-prefrences-api', () => ({
  getTenantPrefrencesApi: (...a) => mockGetTenantPrefrencesApi(...a),
  updateTenantPrefrencesApi: (...a) => mockUpdateTenantPrefrencesApi(...a),
}))

import SearchPrefrencesForm from '../search-preferences-form.vue'

const LEGACY_KEYS = [
  'name',
  'email',
  'userLogOnName',
  'contactNo',
  'altContactNo1',
  'altContactNo2',
]

function mount() {
  return shallowMount(SearchPrefrencesForm, {
    props: { type: 'search_preference' },
  })
}

// `<script setup>` bindings are not proxied onto `vm` in this build; read them off setupState.
const setup = (wrapper) => wrapper.vm.$.setupState

function optionKeys(wrapper) {
  return setup(wrapper).requesterPickerSupportedSearchFieldOptions.map((o) => o.key)
}

const flush = () => new Promise((r) => setTimeout(r, 0))

describe('SearchPrefrencesForm component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockEnableMsp.value = false
    mockGetTenantPrefrencesApi.mockResolvedValue({ searchEngineType: 'elastic' })
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('calls getTenantPrefrencesApi on setup', async () => {
    mount()
    await flush()
    expect(mockGetTenantPrefrencesApi).toHaveBeenCalled()
  })

  it('handleSubmit calls updateTenantPrefrencesApi', async () => {
    const wrapper = mount()
    setup(wrapper).handleSubmit()
    await flush()
    expect(mockUpdateTenantPrefrencesApi).toHaveBeenCalled()
  })

  describe('requester search keyword options', () => {
    it('offers the company option when MSP is enabled', () => {
      mockEnableMsp.value = true
      expect(optionKeys(mount())).toContain('companyIds')
    })

    it('leaves the option list byte-identical to the legacy six when MSP is disabled', () => {
      mockEnableMsp.value = false
      expect(optionKeys(mount())).toEqual(LEGACY_KEYS)
    })

    it('uses exactly the "companyIds" wire key with the "company" label', () => {
      mockEnableMsp.value = true
      const options = setup(mount()).requesterPickerSupportedSearchFieldOptions
      const company = options.find((o) => o.text === 'company')
      expect(company.key).toBe('companyIds')
      expect(options.some((o) => o.key === 'company')).toBe(false)
    })

    it('keeps name present and disabled in both MSP states', () => {
      for (const enabled of [false, true]) {
        mockEnableMsp.value = enabled
        const name = setup(mount()).requesterPickerSupportedSearchFieldOptions.find(
          (o) => o.key === 'name'
        )
        expect(name).toMatchObject({ key: 'name', disabled: true })
      }
    })

    it('re-evaluates the gate rather than freezing it at setup', () => {
      mockEnableMsp.value = false
      expect(optionKeys(mount())).not.toContain('companyIds')
      mockEnableMsp.value = true
      expect(optionKeys(mount())).toContain('companyIds')
    })
  })

  describe('opt-in behaviour', () => {
    it('does not pre-select company when the server list omits it', async () => {
      mockEnableMsp.value = true
      mockGetTenantPrefrencesApi.mockResolvedValue({
        requesterPickerSupportedSearchField: ['name', 'email'],
      })
      const wrapper = mount()
      await flush()
      expect(setup(wrapper).formData.requesterPickerSupportedSearchField).toEqual(['name', 'email'])
    })

    it('submits companyIds once the admin selects it', async () => {
      mockEnableMsp.value = true
      const wrapper = mount()
      await flush()
      setup(wrapper).handleRequesterPickerSupportedSearchFieldChange([
        'name',
        'email',
        'companyIds',
      ])
      setup(wrapper).handleSubmit()
      await flush()
      expect(
        mockUpdateTenantPrefrencesApi.mock.calls[0][0].requesterPickerSupportedSearchField
      ).toEqual(['name', 'email', 'companyIds'])
    })

    it('re-injects the mandatory name keyword', () => {
      const wrapper = mount()
      setup(wrapper).handleRequesterPickerSupportedSearchFieldChange(['name', 'companyIds'])
      expect(setup(wrapper).formData.requesterPickerSupportedSearchField[0]).toBe('name')
    })

    it('drops a stored companyIds field when MSP is disabled', async () => {
      mockGetTenantPrefrencesApi.mockResolvedValueOnce({
        requesterPickerSupportedSearchField: ['name', 'companyIds'],
      })
      const wrapper = mount()
      await flush()
      expect(setup(wrapper).formData.requesterPickerSupportedSearchField).toEqual(['name'])
    })

    it('keeps a stored companyIds field when MSP is enabled', async () => {
      mockEnableMsp.value = true
      mockGetTenantPrefrencesApi.mockResolvedValueOnce({
        requesterPickerSupportedSearchField: ['name', 'companyIds'],
      })
      const wrapper = mount()
      await flush()
      expect(setup(wrapper).formData.requesterPickerSupportedSearchField).toEqual([
        'name',
        'companyIds',
      ])
    })
  })
})
