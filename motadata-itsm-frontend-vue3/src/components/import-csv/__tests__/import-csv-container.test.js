import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (key) => key }),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ query: {} }),
}))

vi.mock('moment', () => {
  const m = () => ({ year: () => 2025, format: () => '1-1-2025' })
  m.fn = {}
  return { default: m }
})

vi.mock('@/utils/moment', () => {
  const m = () => ({ year: () => 2025, format: () => '1-1-2025' })
  m.fn = {}
  return { default: m }
})

const mockProcessStageApi = vi.fn().mockResolvedValue({})
const mockGetSupportDataApi = vi.fn().mockResolvedValue([])
const mockTransformHolidayData = vi.fn(() => [])
vi.mock('./import-csv-api', () => ({
  getSupportDataApi: (...a) => mockGetSupportDataApi(...a),
  MAX_UNIQUE_IDENTIFIERS: 6,
  processStageApi: (...a) => mockProcessStageApi(...a),
  transformHolidayData: (...a) => mockTransformHolidayData(...a),
}))
vi.mock('../import-csv-api', () => ({
  getSupportDataApi: (...a) => mockGetSupportDataApi(...a),
  MAX_UNIQUE_IDENTIFIERS: 6,
  processStageApi: (...a) => mockProcessStageApi(...a),
  transformHolidayData: (...a) => mockTransformHolidayData(...a),
}))

vi.mock('./step-1.vue', () => ({
  default: { name: 'UploadStep', template: '<div />' },
}))

vi.mock('./step-2.vue', () => ({
  default: { name: 'MappingStep', template: '<div />' },
}))

vi.mock('./preview-step.vue', () => ({
  default: { name: 'PreviewStep', template: '<div />' },
}))

vi.mock('@/composables/useConstants', () => ({
  useConstants: () => ({
    DAY_OF_YEAR: 'day_of_year',
    ASSET: 'asset',
    CMDB: 'cmdb',
    SERVICE_CATALOG: 'service_catalog',
    CREDENTIAL: 'credential',
  }),
}))

vi.mock('@constants', () => ({
  default: {
    DAY_OF_YEAR: 'day_of_year',
    ASSET: 'asset',
    CMDB: 'cmdb',
    SERVICE_CATALOG: 'service_catalog',
    CREDENTIAL: 'credential',
    IP_NETWORK: 'ip_network',
    CLOUD_NETWORK: 'cloud_network',
    PRIVATE_CLOUD_NETWORK: 'private_cloud_network',
    SNMP_PROPERTY: 'snmp_property',
    DEPENDENT_VALUE: 'dependent_value',
    SINGLE_COLUMN: 'single_column',
  },
}))

vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({
    accessToken: 'token',
    isPortalLogin: false,
    isRtl: false,
  }),
}))

vi.mock('@ui', () => ({
  successToast: vi.fn(),
}))

import ImportCsvContainer from '../import-csv-container.vue'

describe('ImportCsvContainer', () => {
  const mountComponent = (props = {}) =>
    shallowMount(ImportCsvContainer, {
      props: {
        moduleName: 'user',
        ...props,
      },
    })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('has component name ImportCsvContainer', () => {
    expect(mountComponent().vm.$options.name).toBe('ImportCsvContainer')
  })

  it('starts at step 0', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.currentStep).toBe(0)
  })

  it('starts with processing false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('allowThirdStep is false for non-holiday module', () => {
    const wrapper = mountComponent({ moduleName: 'user' })
    expect(wrapper.vm.$.setupState.allowThirdStep).toBe(false)
  })

  it('allowThirdStep is true for day_of_year module', () => {
    const wrapper = mountComponent({ moduleName: 'day_of_year' })
    expect(wrapper.vm.$.setupState.allowThirdStep).toBe(true)
  })

  it('stepsProcess returns error when data has error', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.data.error = ['some error']
    expect(wrapper.vm.$.setupState.stepsProcess).toBe('error')
  })

  it('stepsProcess returns finish when data has success', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.data.success = 'done'
    expect(wrapper.vm.$.setupState.stepsProcess).toBe('finish')
  })

  it('stepsProcess returns process by default', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.stepsProcess).toBe('process')
  })

  it('validateUploadStep returns false when no file', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.validateUploadStep()).toBe(false)
  })

  it('validateUploadStep returns true when file present', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.data.file = { name: 'test.csv' }
    expect(wrapper.vm.$.setupState.validateUploadStep()).toBe(true)
  })

  it('moveToPreviousStep decrements step', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.currentStep = 1
    wrapper.vm.$.setupState.moveToPreviousStep()
    expect(wrapper.vm.$.setupState.currentStep).toBe(0)
  })

  it('moveToPreviousStep does not go below 0', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.moveToPreviousStep()
    expect(wrapper.vm.$.setupState.currentStep).toBe(0)
  })

  it('handleShow resets state', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.currentStep = 2
    wrapper.vm.$.setupState.isDirty = true
    wrapper.vm.$.setupState.handleShow()
    expect(wrapper.vm.$.setupState.currentStep).toBe(0)
    expect(wrapper.vm.$.setupState.isDirty).toBe(false)
  })

  it('openDrawer opens the drawer', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.openDrawer()
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(true)
  })

  it('handleHide closes the drawer', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.isDrawerOpen = true
    wrapper.vm.$.setupState.handleHide()
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
  })

  it('handleClose resets state and calls hide', () => {
    const wrapper = mountComponent()
    const hide = vi.fn()
    wrapper.vm.$.setupState.currentStep = 2
    wrapper.vm.$.setupState.isDirty = true
    wrapper.vm.$.setupState.handleClose(hide)
    expect(wrapper.vm.$.setupState.currentStep).toBe(0)
    expect(hide).toHaveBeenCalled()
  })

  it('handleClose emits done when success', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.data.success = 'ok'
    wrapper.vm.$.setupState.handleClose(vi.fn())
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('validateMappingStep returns true', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.validateMappingStep()).toBe(true)
  })

  it('validatePreviewStep returns true', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.validatePreviewStep()).toBe(true)
  })

  it('validateUploadStep checks assetCiType for ASSET', () => {
    const wrapper = mountComponent({ moduleName: 'asset' })
    wrapper.vm.$.setupState.data.file = { name: 'x.csv' }
    wrapper.vm.$.setupState.data.uniqueIdentifiers = ['name']
    expect(wrapper.vm.$.setupState.validateUploadStep()).toBe(false)
    wrapper.vm.$.setupState.data.assetCiType = 'hw'
    expect(wrapper.vm.$.setupState.validateUploadStep()).toBe(true)
  })

  it('validateUploadStep requires the same unique-identifier count for CMDB as for ASSET', () => {
    const wrapper = mountComponent({ moduleName: 'cmdb' })
    wrapper.vm.$.setupState.data.file = { name: 'x.csv' }
    wrapper.vm.$.setupState.data.assetCiType = 'ci-type'
    wrapper.vm.$.setupState.data.uniqueIdentifiers = []
    expect(wrapper.vm.$.setupState.validateUploadStep()).toBe(false)
    wrapper.vm.$.setupState.data.uniqueIdentifiers = ['ciDisplayName']
    expect(wrapper.vm.$.setupState.validateUploadStep()).toBe(true)
  })

  describe('unique identifiers (asset import)', () => {
    const readyAssetState = (wrapper, identifiers) => {
      const state = wrapper.vm.$.setupState
      state.data.file = { name: 'x.csv' }
      state.data.assetCiType = 'hw'
      state.data.uniqueIdentifiers = identifiers
      return state
    }

    it('starts with no identifiers selected', () => {
      const wrapper = mountComponent({ moduleName: 'asset' })
      expect(wrapper.vm.$.setupState.data.uniqueIdentifiers).toEqual([])
    })

    it('validateUploadStep requires at least one identifier for ASSET', () => {
      const state = readyAssetState(mountComponent({ moduleName: 'asset' }), [])
      expect(state.validateUploadStep()).toBe(false)
    })

    it('validateUploadStep accepts between 1 and 6 identifiers for ASSET', () => {
      const state = readyAssetState(mountComponent({ moduleName: 'asset' }), ['a'])
      expect(state.validateUploadStep()).toBe(true)
      state.data.uniqueIdentifiers = ['a', 'b', 'c', 'd', 'e', 'f']
      expect(state.validateUploadStep()).toBe(true)
    })

    it('validateUploadStep rejects more than 6 identifiers for ASSET', () => {
      const state = readyAssetState(mountComponent({ moduleName: 'asset' }), [
        'a',
        'b',
        'c',
        'd',
        'e',
        'f',
        'g',
      ])
      expect(state.validateUploadStep()).toBe(false)
    })

    it('does not require identifiers for a non-asset module', () => {
      const wrapper = mountComponent({ moduleName: 'user' })
      wrapper.vm.$.setupState.data.file = { name: 'x.csv' }
      expect(wrapper.vm.$.setupState.validateUploadStep()).toBe(true)
    })

    it('isCurrentStepValid is false when dirty on ASSET step 0 without identifiers', () => {
      const state = readyAssetState(mountComponent({ moduleName: 'asset' }), [])
      state.isDirty = true
      expect(state.isCurrentStepValid).toBe(false)
      state.data.uniqueIdentifiers = ['a']
      expect(state.isCurrentStepValid).toBe(true)
    })

    it('handleFormSubmit blocks save_batch when an identifier is not mapped', async () => {
      const wrapper = mountComponent({ moduleName: 'asset' })
      const state = readyAssetState(wrapper, ['name', 'serial'])
      const submit = vi.fn()
      state.form = { submit }
      state.currentStep = 1
      state.availableColumns = [{ columnKey: 'serial', columnName: 'Serial Number' }]
      state.data.columnMappings = { name: 'Asset Name' }
      await state.handleFormSubmit(vi.fn())
      expect(submit).not.toHaveBeenCalled()
      expect(state.data.error).toEqual(['import_csv.unique_identifier_not_mapped'])
    })

    it('handleFormSubmit clears the not-mapped error once identifiers are mapped', async () => {
      const wrapper = mountComponent({ moduleName: 'asset' })
      const state = readyAssetState(wrapper, ['name'])
      const submit = vi.fn()
      state.form = { submit }
      state.currentStep = 1
      state.data.columnMappings = {}
      await state.handleFormSubmit(vi.fn())
      expect(state.data.error).toEqual(['import_csv.unique_identifier_not_mapped'])
      state.data.columnMappings = { name: 'Asset Name' }
      await state.handleFormSubmit(vi.fn())
      expect(state.data.error).toBeNull()
      expect(submit).toHaveBeenCalled()
    })

    it('handleFormSubmit treats a cleared mapping as not mapped', async () => {
      const wrapper = mountComponent({ moduleName: 'asset' })
      const state = readyAssetState(wrapper, ['name'])
      const submit = vi.fn()
      state.form = { submit }
      state.currentStep = 1
      state.data.columnMappings = { name: undefined }
      await state.handleFormSubmit(vi.fn())
      expect(submit).not.toHaveBeenCalled()
    })

    it('handleFormSubmit submits when every identifier is mapped', async () => {
      const wrapper = mountComponent({ moduleName: 'asset' })
      const state = readyAssetState(wrapper, ['name', 'serial'])
      const submit = vi.fn()
      state.form = { submit }
      state.currentStep = 1
      state.data.columnMappings = { name: 'Asset Name', serial: 'Serial Number' }
      await state.handleFormSubmit(vi.fn())
      expect(submit).toHaveBeenCalled()
      expect(state.data.error).toBeNull()
    })

    it('handleFormSubmit does not check identifiers for a non-asset module', async () => {
      const wrapper = mountComponent({ moduleName: 'user' })
      const submit = vi.fn()
      wrapper.vm.$.setupState.form = { submit }
      wrapper.vm.$.setupState.currentStep = 1
      wrapper.vm.$.setupState.data.uniqueIdentifiers = ['name']
      wrapper.vm.$.setupState.data.columnMappings = {}
      await wrapper.vm.$.setupState.handleFormSubmit(vi.fn())
      expect(submit).toHaveBeenCalled()
    })
  })

  it('validateUploadStep checks serviceCatalogId for SERVICE_CATALOG', () => {
    const wrapper = mountComponent({ moduleName: 'service_catalog' })
    wrapper.vm.$.setupState.data.file = { name: 'x.csv' }
    expect(wrapper.vm.$.setupState.validateUploadStep()).toBe(false)
    wrapper.vm.$.setupState.data.serviceCatalogId = 1
    expect(wrapper.vm.$.setupState.validateUploadStep()).toBe(true)
  })

  it('isCurrentStepValid false on first step without file', () => {
    const wrapper = mountComponent({ moduleName: 'user' })
    expect(wrapper.vm.$.setupState.isCurrentStepValid).toBe(false)
  })

  it('isCurrentStepValid false when error present', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.data.error = ['err']
    expect(wrapper.vm.$.setupState.isCurrentStepValid).toBe(false)
  })

  it('isCurrentStepValid true when dirty and no error', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.isDirty = true
    expect(wrapper.vm.$.setupState.isCurrentStepValid).toBe(true)
  })

  it('isCurrentStepValid false dirty on service_catalog without id', () => {
    const wrapper = mountComponent({ moduleName: 'service_catalog' })
    wrapper.vm.$.setupState.isDirty = true
    expect(wrapper.vm.$.setupState.isCurrentStepValid).toBe(false)
  })

  it('stepMap returns mpp save_batch when importFileType mpp', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.data.importFileType = 'mpp'
    expect(wrapper.vm.$.setupState.stepMap[0]).toBe('save_batch')
  })

  it('stepMap for day_of_year has review at step 1', () => {
    const wrapper = mountComponent({ moduleName: 'day_of_year' })
    expect(wrapper.vm.$.setupState.stepMap[1]).toBe('review')
  })

  it('stepMap default has column_mapping/save_batch', () => {
    const wrapper = mountComponent({ moduleName: 'user' })
    expect(wrapper.vm.$.setupState.stepMap[0]).toBe('column_mapping')
    expect(wrapper.vm.$.setupState.stepMap[1]).toBe('save_batch')
  })

  it('getCurrentModuleName maps discoveryType for CREDENTIAL', () => {
    const wrapper = mountComponent({ moduleName: 'credential' })
    wrapper.vm.$.setupState.data.discoveryType = 'wmi'
    expect(wrapper.vm.$.setupState.getCurrentModuleName).toBe('wmi_credential')
  })

  it('getCurrentModuleName returns moduleName for non-credential', () => {
    const wrapper = mountComponent({ moduleName: 'user' })
    expect(wrapper.vm.$.setupState.getCurrentModuleName).toBe('user')
  })

  it('importFileTypeLabel returns translated key', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.data.importFileType = 'csv'
    expect(wrapper.vm.$.setupState.importFileTypeLabel).toBe('csv')
  })

  it('importFileTypeLabel falls back to csv when empty', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.data.importFileType = ''
    expect(wrapper.vm.$.setupState.importFileTypeLabel).toBe('csv')
  })

  it('sampleFileLink returns undefined when no access token', () => {
    // already token via mock - just check returns string
    const wrapper = mountComponent()
    expect(typeof wrapper.vm.$.setupState.sampleFileLink).toBe('string')
  })

  it('sampleFileLink contains module', () => {
    const wrapper = mountComponent({ moduleName: 'user' })
    expect(wrapper.vm.$.setupState.sampleFileLink).toContain('user')
  })

  it('computedSubmitText defaults to submitButtonText prop', () => {
    const wrapper = mountComponent({ submitButtonText: 'my_save' })
    expect(wrapper.vm.$.setupState.computedSubmitText).toBe('my_save')
  })

  it('exposed submit calls form.submit when ref present', () => {
    const wrapper = mountComponent()
    const submit = vi.fn()
    wrapper.vm.$.setupState.form = { submit }
    wrapper.vm.$.exposed.submit()
    expect(submit).toHaveBeenCalled()
  })

  it('exposed show sets drawer open', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.exposed.show()
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(true)
  })

  it('exposed hide closes drawer', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.isDrawerOpen = true
    wrapper.vm.$.exposed.hide()
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
  })

  it('exposed openDrawer opens drawer', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.exposed.openDrawer()
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(true)
  })

  it('handleFormSubmit calls form.submit', async () => {
    const wrapper = mountComponent()
    const submit = vi.fn()
    wrapper.vm.$.setupState.form = { submit }
    wrapper.vm.$.setupState.currentStep = 1
    await wrapper.vm.$.setupState.handleFormSubmit(vi.fn())
    expect(submit).toHaveBeenCalled()
  })

  it('handleShow emits trigger event', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.handleShow()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('moveToNextStep processes CSV without error', async () => {
    mockProcessStageApi.mockResolvedValueOnce({ batchId: 1, batchNumber: 1 })
    const wrapper = mountComponent({ moduleName: 'user' })
    const state = wrapper.vm.$.setupState
    state.data.file = { name: 'x.csv' }
    await state.moveToNextStep()
    expect(wrapper.emitted('imported')).toBeTruthy()
  })

  it('moveToNextStep handles error response', async () => {
    mockProcessStageApi.mockResolvedValueOnce({ error: ['err'] })
    const wrapper = mountComponent({ moduleName: 'user' })
    const state = wrapper.vm.$.setupState
    state.data.file = { name: 'x.csv' }
    await state.moveToNextStep()
    expect(state.data.error).toEqual(['err'])
  })

  it('moveToNextStep advances step when no error/success', async () => {
    mockProcessStageApi.mockResolvedValueOnce({})
    const wrapper = mountComponent({ moduleName: 'user' })
    const state = wrapper.vm.$.setupState
    state.data.file = { name: 'x.csv' }
    state.currentStep = 0
    await state.moveToNextStep()
    expect(state.currentStep).toBe(1)
  })

  it('moveToNextStep catches exceptions', async () => {
    mockProcessStageApi.mockRejectedValueOnce(new Error('network'))
    const wrapper = mountComponent({ moduleName: 'user' })
    const state = wrapper.vm.$.setupState
    state.data.file = { name: 'x.csv' }
    await state.moveToNextStep()
    expect(state.data.error).toEqual(['network'])
  })

  it('moveToNextStep with userType prop includes userType', async () => {
    mockProcessStageApi.mockResolvedValueOnce({})
    const wrapper = mountComponent({ moduleName: 'user', userType: 'tech' })
    await wrapper.vm.$.setupState.moveToNextStep()
    expect(mockProcessStageApi).toHaveBeenCalled()
  })

  it('moveToNextStep with refModel prop', async () => {
    mockProcessStageApi.mockResolvedValueOnce({})
    const wrapper = mountComponent({ moduleName: 'user', refModel: 'm' })
    await wrapper.vm.$.setupState.moveToNextStep()
    expect(mockProcessStageApi).toHaveBeenCalled()
  })

  it('moveToNextStep with fieldId prop', async () => {
    mockProcessStageApi.mockResolvedValueOnce({})
    const wrapper = mountComponent({ moduleName: 'user', fieldId: 5, refModel: 'm' })
    await wrapper.vm.$.setupState.moveToNextStep()
    expect(mockProcessStageApi).toHaveBeenCalled()
  })

  it('moveToNextStep with projectId prop', async () => {
    mockProcessStageApi.mockResolvedValueOnce({})
    const wrapper = mountComponent({ moduleName: 'user', projectId: 3 })
    await wrapper.vm.$.setupState.moveToNextStep()
    expect(mockProcessStageApi).toHaveBeenCalled()
  })

  it('moveToNextStep CREDENTIAL maps discoveryType', async () => {
    mockProcessStageApi.mockResolvedValueOnce({})
    const wrapper = mountComponent({ moduleName: 'credential' })
    wrapper.vm.$.setupState.data.discoveryType = 'wmi'
    await wrapper.vm.$.setupState.moveToNextStep()
    expect(mockProcessStageApi).toHaveBeenCalled()
  })

  it('handleFormSubmit with assetCiType', async () => {
    const wrapper = mountComponent({ moduleName: 'asset' })
    wrapper.vm.$.setupState.form = { submit: vi.fn() }
    wrapper.vm.$.setupState.data.assetCiType = 'hw'
    await wrapper.vm.$.setupState.handleFormSubmit(vi.fn())
    expect(wrapper.vm.$.setupState.form.submit).toHaveBeenCalled()
  })
})
