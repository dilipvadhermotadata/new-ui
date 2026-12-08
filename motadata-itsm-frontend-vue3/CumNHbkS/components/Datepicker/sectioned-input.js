import moment from 'moment'

// MUI-style field: the format is shown as a mask and each date part is edited on its own.
// Splits a moment format into tokens, [escaped] text and separators; shared with parse-typed-date.js.
export const FORMAT_PIECE =
  /\[([^\]]*)\]|YYYY|YY|MMMM|MMM|MM|M|dddd|ddd|DD|D|HH|H|hh|h|kk|k|mm|m|ss|s|A|a|[^[\]A-Za-z]+|[A-Za-z]+/g
const NUMERIC = {
  YYYY: { width: 4, min: 1, max: 9999, unit: 'year' },
  YY: { width: 2, min: 0, max: 99, unit: 'year' },
  MM: { width: 2, min: 1, max: 12, unit: 'month' },
  DD: { width: 2, min: 1, max: 31, unit: 'date' },
  HH: { width: 2, min: 0, max: 23, unit: 'hour' },
  hh: { width: 2, min: 1, max: 12, unit: 'hour' },
  mm: { width: 2, min: 0, max: 59, unit: 'minute' },
  ss: { width: 2, min: 0, max: 59, unit: 'second' },
}
const TIME_UNITS = new Set(['hour', 'minute', 'second', 'meridiem'])

/**
 * Splits a format into fixed-width sections and literals.
 * Null when the format has a part whose width varies (month names, D, h), which keeps free typing.
 */
export function buildLayout(format) {
  if (!format) return null
  const parts = []
  let position = 0
  for (const match of format.matchAll(FORMAT_PIECE)) {
    const [piece, bracketed] = match
    let part
    if (bracketed != null) part = { literal: bracketed }
    else if (NUMERIC[piece]) part = { token: piece, ...NUMERIC[piece], placeholder: piece }
    else if (piece === 'A' || piece === 'a') {
      part = { token: piece, width: 2, unit: 'meridiem', placeholder: 'aa' }
    } else if (/^[A-Za-z]/.test(piece)) return null
    else part = { literal: piece }
    const width = part.literal != null ? part.literal.length : part.width
    parts.push({ ...part, start: position, end: position + width })
    position += width
  }
  const sections = parts.filter((part) => part.token)
  return sections.length ? { parts, sections } : null
}

export const emptyValues = (layout) => layout.sections.map(() => '')

export function render(layout, values) {
  let index = 0
  return layout.parts
    .map((part) => (part.token ? values[index++] || part.placeholder : part.literal))
    .join('')
}

// Values from text already in the exact format, such as the committed value; null otherwise.
export function valuesFromText(layout, text) {
  if (!text || text.length !== layout.parts[layout.parts.length - 1].end) return null
  const values = []
  for (const part of layout.parts) {
    const slice = text.slice(part.start, part.end)
    if (part.literal != null) {
      if (slice !== part.literal) return null
    } else if (part.unit === 'meridiem' ? !/^(am|pm)$/i.test(slice) : !/^\d+$/.test(slice)) {
      return null
    } else values.push(slice)
  }
  return values
}

export function sectionAt(layout, caret) {
  const index = layout.sections.findIndex((section) => caret <= section.end)
  return index === -1 ? layout.sections.length - 1 : index
}

const pad = (number, width) => String(number).padStart(width, '0')

/**
 * Applies one typed character to the selected section.
 * Digits fill the section and move on as soon as no further digit could fit ("4" in a day is 04);
 * a separator moves on; a or p sets the meridiem.
 * @returns {{ values: string[], index: number, pending: string } | null} null when the key is ignored
 */
export function typeKey(layout, values, index, pending, key) {
  if (/^[ap]$/i.test(key) && !layout.sections.some((s) => s.unit === 'meridiem')) {
    return twentyFourHourMeridiem(layout, values, index, pending, key)
  }
  // null pending: the last part is complete, so extra keys wait until the user moves or selects.
  if (pending === null) return null
  const section = layout.sections[index]
  const next = values.slice()
  const last = index === layout.sections.length - 1
  const advance = Math.min(index + 1, layout.sections.length - 1)
  const done = last ? null : ''

  if (section.unit === 'meridiem') {
    if (!/^[ap]$/i.test(key)) {
      if (!/^[^\w]$/.test(key) || (last && !values[index])) return null
      return { values, index: advance, pending: done }
    }
    const meridiem = key.toLowerCase() === 'a' ? 'am' : 'pm'
    next[index] = section.token === 'A' ? meridiem.toUpperCase() : meridiem
    return { values: next, index: advance, pending: done }
  }

  if (!/^\d$/.test(key)) {
    if (!/^[^\w]$/.test(key) || !values[index]) return null
    next[index] = expandYear(section, values[index])
    return { values: next, index: advance, pending: done }
  }

  // A 12-hour part also takes 13-23, read as a 24-hour time: "17" becomes 05 PM.
  const ceiling = section.token === 'hh' ? 23 : section.max
  let buffer = pending + key
  if (buffer.length > section.width || Number(buffer) > ceiling) buffer = key
  if (section.token === 'hh' && Number(buffer) > 12) {
    next[index] = pad(Number(buffer) - 12, 2)
    const meridiem = layout.sections.findIndex((s) => s.unit === 'meridiem')
    if (meridiem !== -1) next[meridiem] = layout.sections[meridiem].token === 'A' ? 'PM' : 'pm'
    return { values: next, index: advance, pending: done }
  }
  next[index] = pad(buffer, section.width)
  const full = buffer.length === section.width
  const noRoomLeft = Number(buffer) * 10 > ceiling
  if (full || noRoomLeft) {
    if (Number(buffer) < section.min) return { values: next, index, pending: buffer }
    return { values: next, index: advance, pending: done }
  }
  return { values: next, index, pending: buffer }
}

// "5:30 pm" in a 24-hour format: a or p after the hour shifts it, since there is no AM/PM part to fill.
function twentyFourHourMeridiem(layout, values, index, pending, key) {
  const hour = layout.sections.findIndex((s) => s.token === 'HH')
  if (hour === -1 || hour > index || !values[hour]) return null
  const value = Number(values[hour])
  const shifted = /p/i.test(key) ? (value < 12 ? value + 12 : value) : value === 12 ? 0 : value
  const next = values.slice()
  next[hour] = pad(shifted, 2)
  return { values: next, index, pending }
}

// "26" typed into a 4-digit year means 2026, using moment's 2-digit cut-off (69 and up is 19xx).
function expandYear(section, value) {
  if (section.token !== 'YYYY' || !value || Number(value) >= 100) return value
  const year = Number(value)
  return String(year + (year > 68 ? 1900 : 2000))
}

// Arrow up and down: steps the section, wrapping like a clock; an empty section starts from now.
export function stepSection(layout, values, index, delta) {
  const section = layout.sections[index]
  const next = values.slice()
  if (section.unit === 'meridiem') {
    const current = values[index] || (moment().hours() < 12 ? 'AM' : 'PM')
    const flipped = /am/i.test(current) ? 'pm' : 'am'
    next[index] = section.token === 'A' ? flipped.toUpperCase() : flipped
    return next
  }
  if (!values[index]) {
    const now = moment()
    let start = section.unit === 'month' ? now.month() + 1 : now.get(section.unit)
    if (section.token === 'hh') start = start % 12 || 12
    if (section.token === 'YY') start %= 100
    next[index] = pad(start, section.width)
    return next
  }
  const span = section.max - section.min + 1
  const value = Number(values[index]) + delta
  const wrapped =
    section.unit === 'year' && section.width === 4
      ? Math.min(Math.max(value, section.min), section.max)
      : ((((value - section.min) % span) + span) % span) + section.min
  next[index] = pad(wrapped, section.width)
  return next
}

/**
 * Text handed to the parser on commit. All sections empty clears the field; a filled date with an
 * untouched time is sent as the date alone so the picker can keep the time already chosen; a time
 * without a meridiem is sent without it, which the parser reads as a 24-hour clock.
 */
export function commitText(layout, values) {
  if (values.every((value) => !value)) return ''
  // A year under 1000 is a missing digit, not a date anyone means: leave the part unfilled.
  const settled = values.map((value, i) => {
    const year = expandYear(layout.sections[i], value)
    return layout.sections[i].token === 'YYYY' && year && Number(year) < 1000 ? '' : year
  })
  const isTime = (section) => TIME_UNITS.has(section.unit)
  const dateFilled = layout.sections.every((section, i) => isTime(section) || settled[i])
  const timeEmpty = layout.sections.every((section, i) => !isTime(section) || !settled[i])
  const firstTime = layout.sections.find(isTime)
  if (firstTime && dateFilled && timeEmpty && layout.sections.some((s) => !isTime(s))) {
    return render(layout, settled).slice(0, firstTime.start).trim()
  }
  const meridiem = layout.sections.findIndex((section) => section.unit === 'meridiem')
  const othersFilled = settled.every((value, i) => i === meridiem || value)
  if (meridiem !== -1 && !settled[meridiem] && othersFilled) {
    return render(layout, settled).slice(0, layout.sections[meridiem].start).trim()
  }
  return render(layout, settled)
}
