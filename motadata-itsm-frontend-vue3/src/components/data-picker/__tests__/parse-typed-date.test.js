import { describe, it, expect } from 'vitest'
import Moment from 'moment'
import { parseTypedDate, parseTypedTime } from '@ui/components/Datepicker/parse-typed-date'

const DATE_FORMATS = [
  'DD/MM/YYYY',
  'MM/DD/YYYY',
  'YYYY/MM/DD',
  'DD-MM-YYYY',
  'MM-DD-YYYY',
  'YYYY-MM-DD',
]
const TIME_FORMATS = ['hh:mm A', 'HH:mm']
const COMBOS = DATE_FORMATS.flatMap((d) => TIME_FORMATS.map((t) => [d, t]))

const TARGET = '2026-11-02 15:45'
const target = Moment(TARGET, 'YYYY-MM-DD HH:mm')
const out = (result) => result.moment.format('YYYY-MM-DD HH:mm')

// Render a format with literal parts so impossible dates can be spelled out.
const render = (format, parts) =>
  format.replace(/YYYY|DD|MM|hh|HH|mm|\bA\b/g, (token) => parts[token])
const GOOD_PARTS = { YYYY: '2026', DD: '02', MM: '11', hh: '03', HH: '15', mm: '45', A: 'PM' }

describe.each(COMBOS)('parseTypedDate %s %s', (dateFormat, timeFormat) => {
  const full = `${dateFormat} ${timeFormat}`
  const exact = target.format(full)
  const twelveHour = /A/.test(timeFormat)

  it('accepts the exact configured format', () => {
    expect(out(parseTypedDate(exact, dateFormat, timeFormat))).toBe(TARGET)
  })

  it('corrects missing leading zeros', () => {
    const sloppy = target.format(
      full.replace('DD', 'D').replace('MM', 'M').replace('hh', 'h').replace('HH', 'H')
    )
    expect(out(parseTypedDate(sloppy, dateFormat, timeFormat))).toBe(TARGET)
  })

  it('corrects a wrong separator', () => {
    const swapped = exact.replace(/[/-]/g, (c) => (c === '/' ? '-' : '/'))
    expect(out(parseTypedDate(swapped, dateFormat, timeFormat))).toBe(TARGET)
  })

  it('corrects a 2-digit year', () => {
    expect(out(parseTypedDate(exact.replace('2026', '26'), dateFormat, timeFormat))).toBe(TARGET)
  })

  it('tolerates extra whitespace', () => {
    expect(out(parseTypedDate(`  ${exact.replace(' ', '   ')} `, dateFormat, timeFormat))).toBe(
      TARGET
    )
  })

  it('accepts a date without time and flags it as dateOnly', () => {
    const result = parseTypedDate(target.format(dateFormat), dateFormat, timeFormat)
    expect(result.dateOnly).toBe(true)
    expect(out(result)).toBe('2026-11-02 00:00')
  })

  it('rejects 31 February instead of rolling over', () => {
    const text = render(full, { ...GOOD_PARTS, DD: '31', MM: '02' })
    expect(parseTypedDate(text, dateFormat, timeFormat)).toBeNull()
  })

  it('rejects month 13', () => {
    const text = render(full, { ...GOOD_PARTS, MM: '13' })
    expect(parseTypedDate(text, dateFormat, timeFormat)).toBeNull()
  })

  it('rejects free text', () => {
    expect(parseTypedDate('tomorrow 3pm', dateFormat, timeFormat)).toBeNull()
  })

  it('rejects empty text', () => {
    expect(parseTypedDate('   ', dateFormat, timeFormat)).toBeNull()
  })

  if (twelveHour) {
    it('accepts lowercase meridiem', () => {
      expect(out(parseTypedDate(exact.replace('PM', 'pm'), dateFormat, timeFormat))).toBe(TARGET)
    })

    it('reads a 24-hour time typed into a 12-hour format', () => {
      const text = exact.replace('03:45 PM', '15:45')
      expect(out(parseTypedDate(text, dateFormat, timeFormat))).toBe(TARGET)
    })

    it('treats a missing meridiem as a 24-hour clock', () => {
      const text = exact.replace('03:45 PM', '03:45')
      expect(out(parseTypedDate(text, dateFormat, timeFormat))).toBe('2026-11-02 03:45')
    })

    it('rejects an hour above 12 with a meridiem', () => {
      expect(
        parseTypedDate(exact.replace('03:45 PM', '13:45 PM'), dateFormat, timeFormat)
      ).toBeNull()
    })
  } else {
    it('rejects an impossible time instead of rolling over', () => {
      expect(parseTypedDate(exact.replace('15:45', '25:70'), dateFormat, timeFormat)).toBeNull()
    })
  }
})

describe('parseTypedDate without a time format', () => {
  it('accepts and corrects a date-only field', () => {
    expect(parseTypedDate('2/11/2026', 'DD/MM/YYYY', null).moment.format('YYYY-MM-DD')).toBe(
      '2026-11-02'
    )
  })

  it('rejects a time appended to a date-only field', () => {
    expect(parseTypedDate('02/11/2026 15:45', 'DD/MM/YYYY', null)).toBeNull()
  })
})

describe('parseTypedDate with AM/PM in a custom date format', () => {
  const dateFormat = 'YYYY=DD=MM A'

  it('accepts the text as the field displays it', () => {
    expect(out(parseTypedDate('2026=02=11 PM 03:45 PM', dateFormat, 'hh:mm A'))).toBe(TARGET)
  })

  it('does not require AM/PM after the date', () => {
    expect(out(parseTypedDate('2026=02=11 03:45 PM', dateFormat, 'hh:mm A'))).toBe(TARGET)
    expect(out(parseTypedDate('2026=02=11 15:45', dateFormat, 'HH:mm'))).toBe(TARGET)
  })

  it('accepts the date alone', () => {
    const result = parseTypedDate('2026=02=11', dateFormat, 'hh:mm A')
    expect(result.dateOnly).toBe(true)
    expect(result.moment.format('YYYY-MM-DD')).toBe('2026-11-02')
    expect(parseTypedDate('2026=02=11', dateFormat, null).moment.format('YYYY-MM-DD')).toBe(
      '2026-11-02'
    )
  })
})

describe('parseTypedTime', () => {
  it('accepts the exact format', () => {
    expect(parseTypedTime('03:45 PM', 'hh:mm A').format('HH:mm')).toBe('15:45')
  })

  it('corrects padding and meridiem case', () => {
    expect(parseTypedTime('3:45 pm', 'hh:mm A').format('HH:mm')).toBe('15:45')
  })

  it('reads 24-hour text typed into a 12-hour format', () => {
    expect(parseTypedTime('15:45', 'hh:mm A').format('HH:mm')).toBe('15:45')
  })

  it('rejects an impossible time', () => {
    expect(parseTypedTime('25:70', 'HH:mm')).toBeNull()
    expect(parseTypedTime('13:45 PM', 'hh:mm A')).toBeNull()
  })

  it('rejects free text and empty input', () => {
    expect(parseTypedTime('noon', 'HH:mm')).toBeNull()
    expect(parseTypedTime('', 'HH:mm')).toBeNull()
  })
})
