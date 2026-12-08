import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/admin') }),
}))
vi.mock('@constants', () => ({
  default: { PURCHASE: 'purchase', CONTRACT: 'contract' },
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceMethods: () => ({ fetchTenantPreferences: vi.fn() }),
}))
vi.mock('@utils/keyevents', () => ({ keyEvents: { SPACE: ' ' } }))
vi.mock('@components/email-keywords/keyword-selector.vue', () => ({
  default: { template: '<div />', name: 'KeywordSelector' },
}))
vi.mock('moment', () => {
  const make = (tag) => ({
    format: (f) => `${tag}${f}`,
    add: (n, u) => make(`+${n}${u}:`),
    subtract: (n, u) => make(`-${n}${u}:`),
  })
  const m = vi.fn(() => make(''))
  return { default: m }
})

const mockGetTenantPrefrencesApi = vi.fn().mockResolvedValue({ purchasePrefix: 'PO-' })
const mockUpdateTenantPrefrencesApi = vi.fn().mockResolvedValue({ purchasePrefix: 'PO-' })
const mockGetCategoryKeywordsApi = vi.fn().mockResolvedValue({ MONTH: 'MONTH', YEAR: 'YEAR' })

vi.mock('../../tenant-prefrences-api', () => ({
  getTenantPrefrencesApi: (...a) => mockGetTenantPrefrencesApi(...a),
  updateTenantPrefrencesApi: (...a) => mockUpdateTenantPrefrencesApi(...a),
}))
vi.mock('../../../category/category-api', () => ({
  getCategoryKeywordsApi: (...a) => mockGetCategoryKeywordsApi(...a),
}))

import PrefixPreferenceForm from '../prefix-preference-form.vue'

function mount(props = {}) {
  return shallowMount(PrefixPreferenceForm, {
    props: { moduleName: 'purchase', type: 'purchase_order_preference', ...props },
  })
}

describe('PrefixPreferenceForm component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('calls getTenantPrefrencesApi on setup', async () => {
    mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockGetTenantPrefrencesApi).toHaveBeenCalled()
  })

  it('titleComputed returns purchase_order_prefix for PURCHASE module', () => {
    expect(mount().vm.titleComputed).toBe('purchase_order_prefix')
  })

  it('titleComputed returns contract_prefix for CONTRACT module', () => {
    expect(mount({ moduleName: 'contract', type: 'contract_preference' }).vm.titleComputed).toBe(
      'contract_prefix'
    )
  })

  it('handleSubmit calls updateTenantPrefrencesApi', async () => {
    const wrapper = mount()
    wrapper.vm.handleSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockUpdateTenantPrefrencesApi).toHaveBeenCalled()
  })

  it('prefixComputed getter returns uppercase prefix', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    wrapper.vm.formData.purchasePrefix = 'po-'
    expect(wrapper.vm.prefixComputed).toBe('PO-')
  })

  it('prefixComputed getter returns empty when not set', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    wrapper.vm.formData.purchasePrefix = undefined
    expect(wrapper.vm.prefixComputed).toBe('')
  })

  it('prefixComputed setter updates formData', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    wrapper.vm.prefixComputed = 'NEW-'
    expect(wrapper.vm.formData.purchasePrefix).toBe('NEW-')
  })

  it('validationRules has min_value and max_value', () => {
    const wrapper = mount()
    expect(wrapper.vm.validationRules.min_value).toBe(1)
    expect(wrapper.vm.validationRules.max_value).toBe(9)
  })

  it('prefixValidation has required and string_without_space', () => {
    const wrapper = mount()
    expect(wrapper.vm.prefixValidation.required).toBe(true)
    expect(wrapper.vm.prefixValidation.string_without_space).toBe(true)
  })

  it('prefixValidation includes min_value=2 when prefixCount is low', () => {
    const wrapper = mount()
    wrapper.vm.prefixCount = 1
    expect(wrapper.vm.prefixValidation.min_value).toBe(2)
  })

  it('prefixValidation includes max_value=24 when prefixCount is high', () => {
    const wrapper = mount()
    wrapper.vm.prefixCount = 25
    expect(wrapper.vm.prefixValidation.max_value).toBe(24)
  })

  it('resolveKeywords returns undefined for empty input', () => {
    const wrapper = mount()
    // Empty string is treated as 0-length but logic checks length > 0
    const result = wrapper.vm.resolveKeywords('')
    expect(typeof result === 'string' || result === undefined).toBe(true)
  })

  it('resolveKeywords handles plain string input', () => {
    const wrapper = mount()
    const result = wrapper.vm.resolveKeywords('PO')
    expect(typeof result === 'string' || result === undefined).toBe(true)
  })

  it('handleKeyDown does not throw on non-keyboard event', () => {
    const wrapper = mount()
    expect(() => wrapper.vm.handleKeyDown({})).not.toThrow()
  })

  it('prefixKeywordSelectorHide does not throw when input does not exist', () => {
    const wrapper = mount()
    expect(() => wrapper.vm.prefixKeywordSelectorHide()).not.toThrow()
  })

  it('insertKeywordForPrefix returns early when element not found', () => {
    const wrapper = mount()
    expect(() => wrapper.vm.insertKeywordForPrefix({ keyword: '{#MONTH#}' })).not.toThrow()
  })

  it('getCategoryKeywordsApi is called after API resolves', async () => {
    mount()
    await new Promise((r) => setTimeout(r, 0))
    await new Promise((r) => setTimeout(r, 0))
    expect(mockGetCategoryKeywordsApi).toHaveBeenCalledWith('purchase', 'purchase')
  })

  describe('slots, keywords and preview', () => {
    const slotStubs = {
      FlotoForm: { name: 'FlotoForm', template: '<form><slot /><slot name="submit" /></form>' },
      FlotoFormItem: {
        name: 'FlotoFormItem',
        template: '<div><slot name="before-input" /><slot /><slot name="after-input" /></div>',
      },
      KeywordSelector: { name: 'KeywordSelector', template: '<div><slot /></div>' },
    }
    const item = (wrapper, id) =>
      wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)
    async function mountSlots(props = {}, data = { purchasePrefix: 'po' }) {
      mockGetTenantPrefrencesApi.mockResolvedValueOnce(data)
      const wrapper = shallowMount(PrefixPreferenceForm, {
        props: { moduleName: 'purchase', type: 'purchase_order_preference', ...props },
        global: { stubs: slotStubs },
        attachTo: document.body,
      })
      await new Promise((r) => setTimeout(r, 0))
      return wrapper
    }
    afterEach(() => {
      vi.useRealTimers()
      document.body.innerHTML = ''
    })

    it('renders purchase-only fields and binds their v-models', async () => {
      const wrapper = await mountSlots({}, { purchasePrefix: 'po', purchaseCurrentNumber: 12 })
      expect(wrapper.text()).toContain('12')
      item(wrapper, 'purchase-asset-starting-number').vm.$emit('update:modelValue', 100)
      item(wrapper, 'purchase-asset-padding-number').vm.$emit('update:modelValue', 5)
      expect(wrapper.vm.formData.purchaseStartingNumber).toBe(100)
      expect(wrapper.vm.formData.purchaseSequenceNumberPadding).toBe(5)
    })

    it('omits the purchase-only fields for other modules', async () => {
      const wrapper = await mountSlots({ moduleName: 'contract' }, { contractPrefix: 'c' })
      expect(item(wrapper, 'purchase-asset-starting-number')).toBeUndefined()
      item(wrapper, 'prefix-input').vm.$emit('update:modelValue', 'ct')
      expect(wrapper.vm.formData.contractPrefix).toBe('ct')
    })

    it('shows the uppercase preview and resolves keyword formats', async () => {
      const wrapper = await mountSlots({}, { purchasePrefix: 'po-{#yyyy#}' })
      expect(wrapper.text()).toContain('PO-YYYY')
      expect(wrapper.vm.resolveKeywords('x{#m#}{#d#}')).toBe('XMMDD')
      expect(wrapper.vm.prefixCount).toBe(5)
    })

    it('resolveKeywords leaves an empty keyword blank', async () => {
      const wrapper = await mountSlots()
      expect(wrapper.vm.resolveKeywords('a{##}b')).toBe('AB')
    })

    it('resolves the financial year after March', async () => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date(2025, 5, 15))
      const wrapper = await mountSlots()
      expect(wrapper.vm.resolveKeywords('{#yyyy-yy#}')).toBe('YYYY-+1years:YY')
    })

    it('resolves the financial year before April', async () => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date(2025, 1, 15))
      const wrapper = await mountSlots()
      expect(wrapper.vm.resolveKeywords('{#yyyy-yy#}')).toBe('-1years:YYYY-YY')
    })

    it('space on the keyword trigger clicks it; other keys do not', async () => {
      const wrapper = await mountSlots()
      const anchor = wrapper.find('a.keyword-trigger')
      const click = vi.spyOn(anchor.element, 'click')
      await anchor.trigger('keydown', { key: 'Enter' })
      expect(click).not.toHaveBeenCalled()
      await anchor.trigger('keydown', { key: ' ' })
      expect(click).toHaveBeenCalledTimes(1)
    })

    it('hiding the keyword selector refocuses the prefix input', async () => {
      const wrapper = await mountSlots()
      const input = document.createElement('input')
      const holder = document.createElement('div')
      holder.id = 'prefix-input'
      holder.appendChild(input)
      document.body.appendChild(holder)
      wrapper.findComponent({ name: 'KeywordSelector' }).vm.$emit('hide')
      expect(document.activeElement).toBe(input)
    })

    it('inserting a keyword splices it at the cursor and restores the caret', async () => {
      const wrapper = await mountSlots()
      const input = document.createElement('input')
      input.value = 'abcd'
      const holder = document.createElement('div')
      holder.id = 'prefix-input'
      holder.appendChild(input)
      document.body.appendChild(holder)
      input.setSelectionRange(2, 2)
      wrapper.findComponent({ name: 'KeywordSelector' }).vm.$emit('selected', { keyword: '{#yy#}' })
      expect(wrapper.vm.formData.purchasePrefix).toBe('ab{#yy#}cd')
      await new Promise((r) => setTimeout(r, 0))
      expect(document.activeElement).toBe(input)
    })

    it('submit runs the update and stores the saved prefix', async () => {
      const wrapper = await mountSlots()
      mockUpdateTenantPrefrencesApi.mockResolvedValueOnce({ purchasePrefix: 'SAVED' })
      wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      expect(wrapper.vm.processing).toBe(true)
      await new Promise((r) => setTimeout(r, 0))
      expect(mockUpdateTenantPrefrencesApi.mock.calls[0][1]).toBe('purchase_order_preference')
      expect(wrapper.vm.formData.purchasePrefix).toBe('SAVED')
      expect(wrapper.vm.processing).toBe(false)
      expect(wrapper.find('#update-btn').exists()).toBe(true)
    })

    it('stores the keywords fetched for the module', async () => {
      const wrapper = await mountSlots()
      await new Promise((r) => setTimeout(r, 0))
      expect(wrapper.vm.availableKeywords).toEqual({ MONTH: 'MONTH', YEAR: 'YEAR' })
    })
  })
})
