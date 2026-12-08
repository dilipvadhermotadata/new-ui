export function transformGeolocationPreferences(geoLocation) {
  return {
    id: geoLocation.id,
    enableGeoLocation: geoLocation.enableGeoLocation,
  }
}

export function transformGeolocationPreferencesForServer(geoLocation) {
  return {
    id: geoLocation.id,
    enableGeoLocation: geoLocation.enableGeoLocation,
  }
}

export function transformGeolocationHistoryPreferences(geoLocationHistory) {
  return {
    id: geoLocationHistory.id,
    assetTypeId: geoLocationHistory.assetTypeId,
    loggingPref: geoLocationHistory.loggingPref,
    intervalTime: geoLocationHistory.intervalTime,
    intervalTimeUnit: geoLocationHistory.intervalTimeUnit,
    loggingRange: geoLocationHistory.loggingRange,
    loggingRangeUnit: geoLocationHistory.loggingRangeUnit,
    updatebleOob: geoLocationHistory.updatebleOob,
    deleteableOob: geoLocationHistory.deleteableOob,
  }
}

export function transformGeolocationHistoryPreferencesForServer(geoLocationHistory) {
  return {
    id: geoLocationHistory.id,
    assetTypeId: geoLocationHistory.assetTypeId,
    loggingPref: geoLocationHistory.loggingPref,
    intervalTime: geoLocationHistory.intervalTime,
    intervalTimeUnit: geoLocationHistory.intervalTimeUnit,
    loggingRange: geoLocationHistory.loggingRange,
    loggingRangeUnit: geoLocationHistory.loggingRangeUnit,
    updatebleOob: geoLocationHistory.updatebleOob,
    deleteableOob: geoLocationHistory.deleteableOob,
  }
}
