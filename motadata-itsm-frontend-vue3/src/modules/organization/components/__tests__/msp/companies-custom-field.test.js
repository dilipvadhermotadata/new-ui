import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@constants', () => ({
  default: { MSP_COMPANY: 'msp_company' },
}))
vi.mock('@/state/form/helpers', () => ({
  useFormMethods: () => ({ fetchCompanyForm: vi.fn() }),
}))
vi.mock('@modules/form/components/controls.vue', () => ({
  default: { template: '<div />', name: 'Controls', props: ['excluded'] },
}))
vi.mock('@modules/form/components/preview.vue', () => ({
  default: { template: '<div />', name: 'Preview', props: ['allowSplitField', 'moduleName'] },
}))
vi.mock('@modules/form/state', () => ({
  methods: {
    reset: vi.fn(),
    setCurrentModule: vi.fn(),
    init: vi.fn(() => Promise.resolve()),
    setParentResourceId: vi.fn(),
    setFormElements: vi.fn(),
    setLoading: vi.fn(),
    setInitialized: vi.fn(),
    setUsedSystemControls: vi.fn(),
  },
}))
vi.mock('@modules/form/form-api', () => ({
  getFormApi: vi.fn().mockResolvedValue({ id: 1, fields: [], systemFields: [] }),
}))

import CompaniesCustomField from '../../msp/companies-custom-field.vue'

describe('CompaniesCustomField component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(shallowMount(CompaniesCustomField).exists()).toBe(true)
  })
})
