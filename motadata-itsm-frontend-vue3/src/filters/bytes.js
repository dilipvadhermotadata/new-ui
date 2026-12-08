import { getRootPluaralTranslator } from '@utils/get-module-translator'

const __tc = getRootPluaralTranslator()

export default function bytes(value, unit = 'gb', autoUnit = false, addSuffix = true) {
  const v = parseInt(value)
  if (v && !isNaN(v)) {
    const suffix = addSuffix ? __tc(unit) : ''
    if (autoUnit === true) {
      const k = v / 1000
      const m = v / (1000 * 1000)
      const g = v / (1000 * 1000 * 1000)
      if (g > 1) {
        return `${g.toFixed(2)} ${__tc('gb')}`
      }
      if (m > 1) {
        return `${m.toFixed(2)} ${__tc('mb')}`
      }
      if (k > 1) {
        return `${k.toFixed(2)} ${__tc('kb')}`
      }
    }
    if (unit === 'gb') {
      return `${(v / (1024 * 1024 * 1024)).toFixed(2)} ${suffix}`
    }
    if (unit === 'mb') {
      return `${(v / (1024 * 1024)).toFixed(2)} ${suffix}`
    }
  }
  return '---'
}

export function bytesToSize(value, unit = undefined) {
  if (!value || isNaN(value)) return '---'
  const v = parseInt(value)
  if (v === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(v) / Math.log(k))
  if (unit) {
    const unitIndex = sizes.indexOf(unit.toUpperCase())
    if (unitIndex !== -1) {
      return `${(v / Math.pow(k, unitIndex)).toFixed(2)} ${sizes[unitIndex]}`
    }
  }
  return `${(v / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`
}

export function bytesPerSecToSize(value, unit = undefined) {
  if (!value || isNaN(value)) return '---'
  const v = parseInt(value)
  if (v === 0) return '0 B/s'
  const k = 1024
  const sizes = ['B/s', 'KB/s', 'MB/s', 'GB/s', 'TB/s']
  const i = Math.floor(Math.log(v) / Math.log(k))
  if (unit) {
    const unitIndex = sizes.indexOf(unit.toUpperCase())
    if (unitIndex !== -1) {
      return `${(v / Math.pow(k, unitIndex)).toFixed(2)} ${sizes[unitIndex]}`
    }
  }
  return `${(v / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`
}
