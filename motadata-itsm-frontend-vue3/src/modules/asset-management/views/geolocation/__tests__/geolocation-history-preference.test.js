import { describe, it, expect, vi } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/components/custom-icon/asset-type-icon.vue', () => ({
  default: { name: 'AssetTypeIcon', template: '<div />' },
}))

const getGeolocationHistoryPreferencesApi = vi.fn(() => Promise.resolve([]))
const updateGeolocationHistoryPreferencesApi = vi.fn(() => Promise.resolve({}))
const createGeolocationHistoryPreferencesApi = vi.fn(() => Promise.resolve({}))
const deleteGeolocationHistoryPreferencesApi = vi.fn(() => Promise.resolve())

vi.mock('../../../api/geolocation-api.js', () => ({
  getGeolocationHistoryPreferencesApi: (...a) => getGeolocationHistoryPreferencesApi(...a),
  updateGeolocationHistoryPreferencesApi: (...a) => updateGeolocationHistoryPreferencesApi(...a),
  createGeolocationHistoryPreferencesApi: (...a) => createGeolocationHistoryPreferencesApi(...a),
  deleteGeolocationHistoryPreferencesApi: (...a) => deleteGeolocationHistoryPreferencesApi(...a),
}))

vi.mock('../geolocation-history-preference-form.vue', () => ({
  default: { name: 'GeolocationHistoryPreferenceForm', template: '<div />' },
}))

import GeolocationHistoryPreference from '../geolocation-history-preference.vue'

describe('GeolocationHistoryPreference', () => {
  it('mounts', () => {
    const w = shallowMount(GeolocationHistoryPreference)
    expect(w.exists()).toBe(true)
  })

  it('tableColumns has expected keys', () => {
    const w = shallowMount(GeolocationHistoryPreference)
    const keys = w.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toEqual(['assetTypeId', 'loggingPref', 'intervalTime', 'loggingRange', 'actions'])
  })

  it('defaultItem has time/range units', () => {
    const w = shallowMount(GeolocationHistoryPreference)
    expect(w.vm.$.setupState.defaultItem.intervalTimeUnit).toBe('hours')
    expect(w.vm.$.setupState.defaultItem.loggingRangeUnit).toBe('km')
  })

  it('getGeoLocationHistoryPreference calls api', async () => {
    const w = shallowMount(GeolocationHistoryPreference)
    await w.vm.$.setupState.getGeoLocationHistoryPreference(10, 0)
    expect(getGeolocationHistoryPreferencesApi).toHaveBeenCalledWith(10, 0)
  })

  it('deleteGeoLocationHistoryPreference calls api', async () => {
    const w = shallowMount(GeolocationHistoryPreference)
    await w.vm.$.setupState.deleteGeoLocationHistoryPreference({ id: 1 })
    expect(deleteGeolocationHistoryPreferencesApi).toHaveBeenCalledWith(1)
  })

  it('createGeoLocationHistoryPreference calls api', async () => {
    const w = shallowMount(GeolocationHistoryPreference)
    await w.vm.$.setupState.createGeoLocationHistoryPreference({ x: 1 })
    expect(createGeolocationHistoryPreferencesApi).toHaveBeenCalledWith({ x: 1 })
  })

  it('updateGeoLocationHistoryPreference zeroes intervalTime when not in loggingPref', async () => {
    updateGeolocationHistoryPreferencesApi.mockClear()
    const w = shallowMount(GeolocationHistoryPreference)
    await w.vm.$.setupState.updateGeoLocationHistoryPreference({
      id: 1,
      loggingPref: [],
      intervalTime: 5,
      loggingRange: 10,
    })
    const arg = updateGeolocationHistoryPreferencesApi.mock.calls[0][0]
    expect(arg.intervalTime).toBe(0)
    expect(arg.loggingRange).toBe(0)
  })

  it('updateGeoLocationHistoryPreference keeps values when in loggingPref', async () => {
    updateGeolocationHistoryPreferencesApi.mockClear()
    const w = shallowMount(GeolocationHistoryPreference)
    await w.vm.$.setupState.updateGeoLocationHistoryPreference({
      id: 1,
      loggingPref: ['time_based_logging', 'distance_based_logging'],
      intervalTime: 5,
      loggingRange: 10,
    })
    const arg = updateGeolocationHistoryPreferencesApi.mock.calls[0][0]
    expect(arg.intervalTime).toBe(5)
    expect(arg.loggingRange).toBe(10)
  })

  it('renders all slot templates', () => {
    const slotProps = {
      create: vi.fn(),
      refreshList: vi.fn(),
      item: {
        id: 5,
        name: 'a',
        assetTypeId: 1,
        loggingPref: ['time_based_logging'],
        intervalTime: 5,
        intervalTimeUnit: 'hours',
        loggingRange: 10,
        loggingRangeUnit: 'km',
        updatebleOob: true,
        deleteableOob: true,
      },
      submit: vi.fn(),
      cancel: vi.fn(),
      edit: vi.fn(),
      remove: vi.fn(),
      processing: false,
    }
    const stubs = {
      FlotoCrudContainer: {
        template: `
          <div>
            <slot name="add-controls" v-bind="slotProps" />
            <slot name="form-header" v-bind="slotProps" />
            <slot name="form-items" v-bind="slotProps" />
            <slot name="form-actions" v-bind="slotProps" />
            <slot name="name" v-bind="slotProps" />
            <slot name="assetTypeId" v-bind="slotProps" />
            <slot name="loggingPref" v-bind="slotProps" />
            <slot name="intervalTime" v-bind="slotProps" />
            <slot name="loggingRange" v-bind="slotProps" />
            <slot name="actions" v-bind="slotProps" />
          </div>
        `,
        setup() {
          return { slotProps }
        },
      },
    }
    const w = mount(GeolocationHistoryPreference, { global: { stubs } })
    expect(w.html()).toBeTruthy()
  })
})
