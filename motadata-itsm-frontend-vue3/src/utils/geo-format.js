const DECIMALS = 4

/**
 * A coordinate as a finite number, or NaN when it is missing.
 * Number(null) and Number('') are both 0, which would read a missing
 * coordinate as a real position off the coast of Africa.
 */
export function toCoordinate(value) {
  if (value === null || value === undefined || value === '') {
    return NaN
  }
  const number = Number(value)
  return Number.isFinite(number) ? number : NaN
}

/** True only for a pair of real coordinates — 0 is one, so `!lat` is not. */
export const hasLatLng = (lat, lng) =>
  !Number.isNaN(toCoordinate(lat)) && !Number.isNaN(toCoordinate(lng))

/**
 * Coordinates as the design writes them: `23.0225° N, 72.5714° E`.
 * Returns '' for a missing or non-numeric pair so callers can drop the line.
 */
export function formatLatLng(lat, lng) {
  if (!hasLatLng(lat, lng)) {
    return ''
  }
  const latitude = toCoordinate(lat)
  const longitude = toCoordinate(lng)
  const latLabel = `${Math.abs(latitude).toFixed(DECIMALS)}° ${latitude < 0 ? 'S' : 'N'}`
  const lngLabel = `${Math.abs(longitude).toFixed(DECIMALS)}° ${longitude < 0 ? 'W' : 'E'}`
  return `${latLabel}, ${lngLabel}`
}
