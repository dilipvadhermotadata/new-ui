// Reverse-geocoding helper. Resolution happens server-side; the UI never calls
// third-party geocode APIs directly.
import { getGeolocationNameApi } from '@/modules/asset/asset-api.js'

export function isUnknown(name) {
  return !name || name.trim().toLowerCase() === 'unknown'
}

export async function reverseGeocode(lat, lon) {
  try {
    return (await getGeolocationNameApi(lat, lon)) || ''
  } catch (e) {
    return ''
  }
}
