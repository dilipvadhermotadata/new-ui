// <MTimePicker> → <DsDatePicker mode="time">. The product passes and emits a string in
// `format` (default 'hh:mm A'); the suggested picker shows 24-hour HH:mm.
import { h } from 'vue'
import DsDatePicker from '../../DsDatePicker.vue'
import { emitAll, SIZE } from '../forms-util'

const pad = (n) => String(n).padStart(2, '0')
/** '02:30 PM' | '14:30' | timestamp → '14:30' */
function to24(v) {
  if (v == null || v === '') return undefined
  if (typeof v === 'number' || v instanceof Date) { const d = new Date(v); return `${pad(d.getHours())}:${pad(d.getMinutes())}` }
  const m = String(v).match(/(\d{1,2}):(\d{2})\s*([AaPp][Mm])?/)
  if (!m) return undefined
  let hh = Number(m[1])
  if (m[3]) { const pm = /p/i.test(m[3]); if (hh === 12) hh = pm ? 12 : 0; else if (pm) hh += 12 }
  return `${pad(hh)}:${m[2]}`
}
/** '14:30' → the product's format (hh:mm A unless HH is used) */
function toFormat(t, format = 'hh:mm A') {
  if (!t) return undefined
  const [H, M] = t.split(':').map(Number)
  if (/H/.test(format)) return `${pad(H)}:${pad(M)}`
  const h12 = H % 12 || 12
  return `${pad(h12)}:${pad(M)} ${H < 12 ? 'AM' : 'PM'}`
}

export default (p, slots, { bool }) =>
  h(DsDatePicker, {
    mode: 'time',
    modelValue: to24(p.value !== undefined ? p.value : p.modelValue ?? p.defaultValue),
    valueType: 'string',
    placeholder: p.placeholder && p.placeholder !== 'Select...' ? p.placeholder : undefined,
    clearable: p.allowClear === undefined ? true : bool(p.allowClear),
    disabled: bool(p.disabled),
    invalid: p.status === 'error',
    size: SIZE(p.size),
    class: p.class,
    style: p.style,
    'onUpdate:modelValue': (t) => {
      const out = toFormat(t, p.format)
      emitAll(p, ['onChange', 'onUpdate:value', 'onUpdate:modelValue'], out)
    },
  })
