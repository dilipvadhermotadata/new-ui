import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

// geolocation-history.vue uses $t/$tc via Options API global injection
// so we provide them as global mocks
const globalPlugins = {
  config: {
    globalProperties: {
      $t: (k) => k,
      $tc: (k) => k,
    },
  },
}

vi.mock('../../asset-api', () => ({
  getGeolocationHistory: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  downloadApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@src/modules/reports/reports-api', () => ({
  downloadApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((v) => `enc_${v}`),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({
    attachmentPassword: { value: 'test-password' },
  })),
}))

vi.mock('@/constants', () => ({
  default: {
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET: 'asset',
    CMDB: 'cmdb',
  },
}))

vi.mock('@components/audit/audit.vue', () => ({
  default: { name: 'Audit', props: ['parentId', 'icon', 'moduleName'], template: '<div />' },
}))

vi.mock('@modules/reports/components/export-button.vue', () => ({
  default: {
    name: 'ExportButton',
    props: ['buttonText', 'header', 'fileName', 'options', 'defaultData', 'downloadFn'],
    template: '<div class="export-button"><slot name="trigger" /></div>',
  },
}))

import GeolocationHistory from '../../components/geolocation-history.vue'

describe('GeolocationHistory', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(GeolocationHistory, {
      props: {
        moduleName: 'asset_hardware',
        resourceId: 1,
        disabled: false,
        ...overrides,
      },
      global: {
        renderStubDefaultSlot: true,
        mocks: {
          $t: (k) => k,
          $tc: (k) => k,
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoCrudContainer', () => {
    const wrapper = wrap()
    const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    expect(crud.exists()).toBe(true)
  })

  it('starts with searchLoading as false', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.searchLoading).toBe(false)
  })

  it('has startDate and endDate initialized', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.startDate).toBeTruthy()
    expect(state.endDate).toBeTruthy()
    expect(state.startDate).toBeLessThan(state.endDate)
  })

  it('accepts moduleName as required prop', () => {
    const wrapper = wrap({ moduleName: 'asset_hardware' })
    expect(wrapper.props('moduleName')).toBe('asset_hardware')
  })

  it('accepts resourceId as prop', () => {
    const wrapper = wrap({ resourceId: 42 })
    expect(wrapper.props('resourceId')).toBe(42)
  })

  it('getAuditItems calls getGeolocationHistory with correct params', async () => {
    const { getGeolocationHistory } = await import('../../asset-api')
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    await state.getAuditItems(10, 0)
    expect(getGeolocationHistory).toHaveBeenCalledWith(
      1,
      { startDate: state.startDate, endDate: state.endDate },
      10,
      0
    )
  })

  it('submitForm does nothing if searchLoading is true', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.searchLoading = true
    // Should not throw
    state.submitForm()
    expect(state.searchLoading).toBe(true)
  })

  it('exposes refresh method', () => {
    const wrapper = wrap()
    expect(typeof wrapper.vm.refresh).toBe('function')
  })

  it('handleDownload builds correct requestData', async () => {
    const { downloadApi } = await import('@src/modules/reports/reports-api')
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    await state.handleDownload({ exportFormat: 'pdf', enabled: false })
    expect(downloadApi).toHaveBeenCalled()
    const callArgs = downloadApi.mock.calls[0]
    expect(callArgs[1].model).toBe('asset_geo_location_history')
    expect(callArgs[1].exportFormat).toBe('pdf')
  })
})
