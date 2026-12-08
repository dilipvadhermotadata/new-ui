import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'request', id: '1' }, query: {}, meta: {} }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n) => ({ name: n ? `${m}.${n}` : m })),
  }),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    SERVICE_CATALOG: 'service_catalog',
  },
}))

const mockConversionApi = vi.fn().mockResolvedValue({})
vi.mock('../../../ticket-api.js', () => ({
  conversionApi: (...args) => mockConversionApi(...args),
}))

vi.mock('@/data/form', () => ({
  flattenFields: vi.fn((fields) => fields || []),
  getFieldIds: vi.fn(() => ['subject', 'description']),
}))

vi.mock('@/state/form', () => ({
  useFormComputed: () => ({
    requestForm: { value: { fields: [{ inputType: 'text' }, { inputType: 'status' }] } },
  }),
}))

vi.mock('@/modules/user-survey-response/views/confirm-submit-modal.vue', () => ({
  default: {
    name: 'ConfirmSubmitModal',
    template:
      '<div class="stub-ConfirmSubmitModal"><slot /><slot name="icon" /><slot name="message" /></div>',
    props: ['moduleName'],
  },
}))

vi.mock('lodash/cloneDeep', () => ({ default: (v) => JSON.parse(JSON.stringify(v)) }))
vi.mock('lodash/pick', () => ({
  default: (obj, keys) => {
    const r = {}
    keys.forEach((k) => {
      if (k in obj) r[k] = obj[k]
    })
    return r
  },
}))

import Conversion from '../../../components/action-menu-items/conversion/conversion.vue'

describe('Conversion', () => {
  const defaultProps = {
    resource: {
      id: 1,
      name: 'REQ-001',
      subject: 'Test',
      requesterData: { name: 'John' },
      requester: 'john@test.com',
    },
    moduleName: 'request',
    show: false,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (props = {}) => {
    return shallowMount(Conversion, {
      props: { ...defaultProps, ...props },
      global: {
        stubs: {
          FlotoDrawerForm: {
            template:
              '<div class="stub-FlotoDrawerForm"><slot /><slot name="header" /><slot name="actions" :submit="() => {}" :hide="() => {}" /></div>',
          },
          ConfirmSubmitModal: {
            template:
              '<div class="stub-ConfirmSubmitModal"><slot /><slot name="icon" /><slot name="message" /></div>',
            props: ['moduleName'],
          },
        },
      },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('computes conversionType as inc_to_sr when no serviceCatalogId', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.conversionType).toBe('inc_to_sr')
  })

  it('computes conversionType as sr_to_inc when serviceCatalogId present', () => {
    const wrapper = mountComponent({
      resource: { ...defaultProps.resource, serviceCatalogId: 100 },
    })
    expect(wrapper.vm.conversionType).toBe('sr_to_inc')
  })

  it('initializes processing as false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('initializes showConfirmModal as false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.showConfirmModal).toBe(false)
  })

  it('handleSubmit sets showConfirmModal to true', () => {
    const wrapper = mountComponent()
    wrapper.vm.handleSubmit()
    expect(wrapper.vm.showConfirmModal).toBe(true)
  })

  it('handleSubmit blocks confirm modal when active form link asset/ci validation fails', () => {
    const wrapper = mountComponent()
    wrapper.vm.overwriteFormRef = { validateLinkAssetCi: () => false }
    wrapper.vm.handleSubmit()
    expect(wrapper.vm.showConfirmModal).toBe(false)
  })

  it('handleSubmit opens confirm modal when active form link asset/ci validation passes', () => {
    const wrapper = mountComponent()
    wrapper.vm.overwriteFormRef = { validateLinkAssetCi: () => true }
    wrapper.vm.handleSubmit()
    expect(wrapper.vm.showConfirmModal).toBe(true)
  })

  it('cancelAction emits update:show false and resets showConfirmModal', () => {
    const wrapper = mountComponent()
    wrapper.vm.showConfirmModal = true
    wrapper.vm.cancelAction()
    expect(wrapper.emitted('update:show')).toBeTruthy()
    expect(wrapper.emitted('update:show')[0]).toEqual([false])
    expect(wrapper.vm.showConfirmModal).toBe(false)
  })

  it('computes conversionType as sr_to_sr when isChangeService is true', () => {
    const wrapper = mountComponent({
      resource: { ...defaultProps.resource, serviceCatalogId: 100 },
      isChangeService: true,
    })
    expect(wrapper.vm.conversionType).toBe('sr_to_sr')
  })

  it('update calls conversionApi with sr_to_sr when isChangeService', async () => {
    const wrapper = mountComponent({
      resource: { ...defaultProps.resource, serviceCatalogId: 100 },
      show: true,
      isChangeService: true,
    })
    wrapper.vm.formData = { conversionType: 'sr_to_sr', serviceCatalogId: 200 }
    await wrapper.vm.update()
    expect(mockConversionApi).toHaveBeenCalledWith(
      'request',
      1,
      expect.objectContaining({ conversionType: 'sr_to_sr' }),
      'service_request',
      'service_request'
    )
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('update calls conversionApi and emits refresh on success', async () => {
    const wrapper = mountComponent({ show: true })
    wrapper.vm.formData = { conversionType: 'inc_to_sr' }
    await wrapper.vm.update()
    expect(mockConversionApi).toHaveBeenCalledWith(
      'request',
      1,
      expect.objectContaining({ conversionType: 'inc_to_sr' }),
      'incident',
      'service_request'
    )
    expect(wrapper.emitted('refresh')).toBeTruthy()
    expect(wrapper.emitted('update:show')).toBeTruthy()
  })

  it('unchecking overwriteExistingData restores the target module template defaults instead of clearing to {}', async () => {
    const wrapper = mountComponent()
    wrapper.vm.handleConfigUpdate({ ...wrapper.vm.formData, overwriteExistingData: true })
    await nextTick()
    // Re-assign after the true-branch render settles, since the template ref
    // rebinds to the mounted (stubbed) ConversionOverwriteForm on every render.
    wrapper.vm.overwriteFormRef = {
      buildTemplateDefaults: () => ({ subject: 'SR Default Subject', priority: 'low' }),
    }
    wrapper.vm.handleConfigUpdate({ ...wrapper.vm.formData, overwriteExistingData: false })
    await nextTick()
    expect(wrapper.vm.formData.requestRest).toEqual({
      subject: 'SR Default Subject',
      priority: 'low',
    })
  })

  it('unchecking overwriteExistingData falls back to {} when the overwrite form ref is not mounted', async () => {
    const wrapper = mountComponent()
    wrapper.vm.overwriteFormRef = null
    wrapper.vm.handleConfigUpdate({ ...wrapper.vm.formData, overwriteExistingData: true })
    await nextTick()
    wrapper.vm.handleConfigUpdate({ ...wrapper.vm.formData, overwriteExistingData: false })
    await nextTick()
    expect(wrapper.vm.formData.requestRest).toEqual({})
  })

  it('checking overwriteExistingData populates requestRest.subject from the incident resource (Bug 46195)', () => {
    const wrapper = mountComponent()
    wrapper.vm.handleConfigUpdate({ ...wrapper.vm.formData, overwriteExistingData: true })
    expect(wrapper.vm.formData.requestRest.subject).toBe('Test')
  })

  it('a later partial update from ConversionOverwriteForm merges into requestRest instead of replacing it, preserving subject (Bug 46195)', () => {
    const wrapper = mountComponent()
    wrapper.vm.handleConfigUpdate({ ...wrapper.vm.formData, overwriteExistingData: true })
    expect(wrapper.vm.formData.requestRest.subject).toBe('Test')
    // Simulate ConversionOverwriteForm's incident FormConsumer re-emitting an
    // in-progress, partial form-rules "load" update that doesn't carry subject yet.
    wrapper.vm.handleOverwriteFormUpdate({ description: '', priorityId: 2 })
    expect(wrapper.vm.formData.requestRest.subject).toBe('Test')
    expect(wrapper.vm.formData.requestRest.priorityId).toBe(2)
  })

  it('sr_to_inc: a partial update from ConversionOverwriteForm merges into requestRest without a checkbox toggle, since Incident Fields renders unconditionally for this direction (Bug 46195)', () => {
    const wrapper = mountComponent({
      resource: { ...defaultProps.resource, serviceCatalogId: 100 },
    })
    expect(wrapper.vm.conversionType).toBe('sr_to_inc')
    wrapper.vm.handleConfigUpdate({ ...wrapper.vm.formData, overwriteExistingData: true })
    expect(wrapper.vm.formData.requestRest.subject).toBe('Test')
    wrapper.vm.handleOverwriteFormUpdate({ description: '' })
    expect(wrapper.vm.formData.requestRest.subject).toBe('Test')
  })
})
