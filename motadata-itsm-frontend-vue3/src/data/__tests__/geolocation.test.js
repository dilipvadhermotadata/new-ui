import { describe, it, expect } from 'vitest'
import {
  transformGeolocationPreferences,
  transformGeolocationPreferencesForServer,
  transformGeolocationHistoryPreferences,
  transformGeolocationHistoryPreferencesForServer,
} from '../geolocation'

describe('geolocation', () => {
  describe('transformGeolocationPreferences', () => {
    it('transforms id and enableGeoLocation', () => {
      const input = { id: 1, enableGeoLocation: true }
      const result = transformGeolocationPreferences(input)
      expect(result).toEqual({ id: 1, enableGeoLocation: true })
    })
  })

  describe('transformGeolocationPreferencesForServer', () => {
    it('transforms for server', () => {
      const input = { id: 1, enableGeoLocation: false }
      const result = transformGeolocationPreferencesForServer(input)
      expect(result).toEqual({ id: 1, enableGeoLocation: false })
    })
  })

  describe('transformGeolocationHistoryPreferences', () => {
    it('transforms all fields', () => {
      const input = {
        id: 1,
        assetTypeId: 10,
        loggingPref: 'always',
        intervalTime: 30,
        intervalTimeUnit: 'minutes',
        loggingRange: 7,
        loggingRangeUnit: 'days',
        updatebleOob: true,
        deleteableOob: false,
      }
      const result = transformGeolocationHistoryPreferences(input)
      expect(result).toEqual({
        id: 1,
        assetTypeId: 10,
        loggingPref: 'always',
        intervalTime: 30,
        intervalTimeUnit: 'minutes',
        loggingRange: 7,
        loggingRangeUnit: 'days',
        updatebleOob: true,
        deleteableOob: false,
      })
    })
  })

  describe('transformGeolocationHistoryPreferencesForServer', () => {
    it('transforms for server', () => {
      const input = {
        id: 1,
        assetTypeId: 10,
        loggingPref: 'always',
        intervalTime: 30,
        intervalTimeUnit: 'minutes',
        loggingRange: 7,
        loggingRangeUnit: 'days',
        updatebleOob: true,
        deleteableOob: false,
      }
      const result = transformGeolocationHistoryPreferencesForServer(input)
      expect(result).toEqual(input)
    })
  })
})
