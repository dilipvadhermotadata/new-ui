import moment from 'moment'
import { FORMAT_PIECE } from './sectioned-input'

const ANY_SEPARATOR = /[/\-.]/g
const MERIDIEM = /(am|pm)\b/i
const NUMERIC_TOKEN = /^(YYYY|YY|MM|M|DD|D|HH|H|hh|h|kk|k|mm|m|ss|s)$/

function strict(text, format) {
  const parsed = moment(text, format, true)
  return parsed.isValid() ? parsed : null
}

// Unambiguous corrections only: configured separator, upper-case meridiem, zero-padded single digits.
function normalize(text, dateFormat) {
  const separator = dateFormat ? (dateFormat.match(/[/\-.]/) || [])[0] : null
  let result = separator ? text.replace(ANY_SEPARATOR, separator) : text
  result = result.replace(/\b(am|pm)\b/i, (meridiem) => meridiem.toUpperCase())
  return result.replace(/\b(\d)\b/g, '0$1')
}

// The field's time format on the other clock: "15:45" in an "hh:mm A" field and "3:45 pm" in an
// "HH:mm" field are both unambiguous, so they are read instead of rejected.
function otherClock(timeFormat) {
  return /A/i.test(timeFormat)
    ? timeFormat.replace(/\s*[Aa]\b/, '').replace(/h{1,2}/, 'HH')
    : `${timeFormat.replace(/H{1,2}/, 'hh')} A`
}

// Null when the format needs words (month or weekday names, stray letters): digits cannot spell those.
function tokenize(format) {
  const parts = []
  let unsupported = false
  format.replace(FORMAT_PIECE, (piece, bracketed) => {
    if (bracketed != null) parts.push({ literal: bracketed })
    else if (NUMERIC_TOKEN.test(piece)) parts.push({ token: piece })
    else if (piece === 'A' || piece === 'a') parts.push({ meridiem: piece })
    else if (/^[A-Za-z]/.test(piece)) unsupported = true
    else parts.push({ literal: piece })
    return piece
  })
  return unsupported ? null : parts
}

const fits = (token, length) =>
  token === 'YYYY' ? length === 4 || length === 2 : length === 1 || length === 2
const pad = (token, digits) => (token.length === 2 ? digits.padStart(2, '0') : digits)

// Separators may be left out but never misplaced: every run of digits has to end on a token boundary,
// and a run that spans several tokens is only split when all of them have a fixed width.
function assign(groups, tokens) {
  const values = []
  let next = 0
  for (const group of groups) {
    if (next >= tokens.length) return null
    if (fits(tokens[next].token, group.length)) {
      values.push(pad(tokens[next].token, group))
      next += 1
      continue
    }
    let end = next
    let width = 0
    while (end < tokens.length && width < group.length) {
      if (tokens[end].token.length === 1) return null
      width += tokens[end].token.length
      end += 1
    }
    if (width !== group.length) return null
    let offset = 0
    for (const { token } of tokens.slice(next, end)) {
      values.push(group.slice(offset, offset + token.length))
      offset += token.length
    }
    next = end
  }
  return next === tokens.length ? values : null
}

// Rebuild bare digits ("15112026", "15 11 2026 930pm") into the format's own text, or null.
function fromDigits(text, format) {
  const parts = tokenize(format)
  if (!parts) return null
  const meridiem = (text.match(MERIDIEM) || [])[1]
  const digits = text.replace(MERIDIEM, '')
  if (/[^\d\s/\-.:,]/.test(digits)) return null
  if (meridiem && !parts.some((part) => part.meridiem)) return null
  const values = assign(
    digits.match(/\d+/g) || [],
    parts.filter((part) => part.token),
  )
  if (!values) return null
  let index = 0
  return parts
    .map((part) => {
      if (part.literal != null) return part.literal
      if (part.token) return values[index++]
      if (!meridiem) return ''
      return part.meridiem === 'A' ? meridiem.toUpperCase() : meridiem.toLowerCase()
    })
    .join('')
    .replace(/\s+/g, ' ')
    .trim()
}

function attempt(text, dateFormat, timeFormat) {
  const full = timeFormat ? `${dateFormat} ${timeFormat}` : dateFormat
  const dateShortYear = dateFormat.replace('YYYY', 'YY')
  const fullShortYear = timeFormat ? `${dateShortYear} ${timeFormat}` : dateShortYear
  let parsed = strict(text, full) || strict(text, fullShortYear)
  if (parsed) return { moment: parsed, dateOnly: false }
  if (!timeFormat) return null

  parsed = strict(text, dateFormat) || strict(text, dateShortYear)
  if (parsed) return { moment: parsed, dateOnly: true }

  const otherTime = otherClock(timeFormat)
  parsed =
    strict(text, `${dateFormat} ${otherTime}`) || strict(text, `${dateShortYear} ${otherTime}`)
  return parsed ? { moment: parsed, dateOnly: false } : null
}

/**
 * Parse text a user typed into a date or date-time field.
 * Strict parse first, then bounded corrections (separator, padding, 2-digit year, 24-hour time,
 * omitted separators), then reject; impossible dates such as 31 Feb never roll over the way the
 * default Date constructor would.
 * @returns {{ moment: import('moment').Moment, dateOnly: boolean } | null}
 */
export function parseTypedDate(text, dateFormat, timeFormat) {
  if (text == null || !dateFormat) return null
  // A custom date format may carry AM/PM ("YYYY=DD=MM A"); typing it after the date is optional.
  const bareDate = dateFormat.replace(/\s*\b[Aa]\b/g, '')
  return (
    parseWithFormats(text, dateFormat, timeFormat) ||
    (bareDate && bareDate !== dateFormat ? parseWithFormats(text, bareDate, timeFormat) : null)
  )
}

// One pass of the parse steps for one date format. With "DD/MM/YYYY" + "hh:mm A":
//   "5-11-26 3:45 pm" / "05/11/2026 15:45" → { moment: 05 Nov 2026 15:45, dateOnly: false }
//   "05/11/2026" → { moment: 05 Nov 2026 00:00, dateOnly: true } · "31/02/2026 03:45 PM" → null
function parseWithFormats(text, dateFormat, timeFormat) {
  const raw = String(text).trim().replace(/\s+/g, ' ')
  if (!raw) return null

  const full = timeFormat ? `${dateFormat} ${timeFormat}` : dateFormat
  const exact = strict(raw, full)
  if (exact) return { moment: exact, dateOnly: false }

  const corrected = attempt(normalize(raw, dateFormat), dateFormat, timeFormat)
  if (corrected) return corrected

  const rebuilt = fromDigits(raw, full) || (timeFormat && fromDigits(raw, dateFormat))
  return rebuilt ? attempt(rebuilt, dateFormat, timeFormat) : null
}

/**
 * Parse text a user typed into a time-only field. Same rules as parseTypedDate.
 * @returns {import('moment').Moment | null}
 */
export function parseTypedTime(text, timeFormat) {
  if (text == null || !timeFormat) return null
  const raw = String(text).trim().replace(/\s+/g, ' ')
  if (!raw) return null

  const attemptTime = (candidate) =>
    strict(candidate, timeFormat) || strict(candidate, otherClock(timeFormat))

  const parsed = strict(raw, timeFormat) || attemptTime(normalize(raw, null))
  if (parsed) return parsed

  const rebuilt = fromDigits(raw, timeFormat)
  return rebuilt ? attemptTime(rebuilt) : null
}
