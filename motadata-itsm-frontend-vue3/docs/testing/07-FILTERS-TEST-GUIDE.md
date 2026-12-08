# Filters Test Guide

## Coverage Status
**Tested: 10/10 — 100% coverage | 73 tests | 0 failures**

---

## How to Run Filter Tests

```bash
# All filter tests (73 tests, ~3s)
npx vitest run src/filters/

# Single filter
npx vitest run src/filters/__tests__/bytes.test.js

# Watch mode
npx vitest --watch src/filters/
```

---

## What Are Filters?

Filters are **pure formatting functions** that transform raw data into human-readable strings for display in the UI. They are the simplest type of code to test because:

1. **No side effects** — They take input and return output, nothing else
2. **No state** — They don't read/write to stores or APIs
3. **Predictable** — Same input always produces same output
4. **Small** — Each function is typically 10-30 lines

### Example: How a Filter Is Used
```vue
<!-- In a component template -->
<span>{{ bytes(1073741824) }}</span>        <!-- Output: "1 GB" -->
<span>{{ timeago(1677654321000) }}</span>    <!-- Output: "3 days ago" -->
<span>{{ kFormatter(15000) }}</span>          <!-- Output: "15k" -->
```

---

## Benefits of Testing Filters

| Benefit | Explanation |
|---------|------------|
| **Correctness** | Verify math is right (1073741824 bytes = 1 GB, not 1.07 GB) |
| **Edge cases** | Null, undefined, 0, negative numbers, NaN — all handled gracefully |
| **Unit formatting** | Correct suffixes (GB vs MB), correct decimal places |
| **Regression prevention** | If someone changes the rounding logic, tests catch it immediately |
| **Fast feedback** | 73 tests run in under 3 seconds |

---

## How Filter Tests Are Written

### Pattern: Input → Output Testing

Every filter test follows the same simple pattern:

```javascript
import { describe, it, expect } from 'vitest'
import myFilter from '../my-filter.js'

describe('myFilter', () => {
  // Test 1: Standard valid input
  it('formats standard input correctly', () => {
    expect(myFilter(1000)).toBe('expected output')
  })

  // Test 2: Edge cases
  it('handles null/undefined', () => {
    expect(myFilter(null)).toBe('---')    // or '' or 0
    expect(myFilter(undefined)).toBe('---')
  })

  // Test 3: Boundary values
  it('handles zero', () => {
    expect(myFilter(0)).toBe('0')
  })

  // Test 4: Parameters/options
  it('respects optional format parameter', () => {
    expect(myFilter(1000, 'custom')).toBe('custom output')
  })
})
```

### When Mocks Are Needed

Some filters depend on external modules. These need mocks:

| Filter | Dependencies | Mocks Required |
|--------|-------------|---------------|
| `bytes.js` | `@utils/get-module-translator` | Translator (for unit labels) |
| `datetime.js` | `@utils/auth`, organization store | User timezone, date format |
| `duration.js` | `@utils/get-module-translator` | Translator (for "hours", "minutes") |
| `daytime.js` | `@utils/get-module-translator` | Translator (for unit names) |
| `hertz.js` | `@utils/get-module-translator` | Translator (for "GHz", "MHz") |
| `timeago.js` | None | No mocks needed |
| `number-format.js` | None | No mocks needed |
| `month-name.js` | None | No mocks needed |
| `day-name.js` | None | No mocks needed |
| `index.js` | `@utils/auth`, organization store | User timezone, date format |

---

## All Filter Files — Detailed Test Reference

### 1. `bytes.test.js` — 17 tests

**Source:** `src/filters/bytes.js`
**Exports:** `bytes` (default), `bytesToSize`, `bytesPerSecToSize`

**What the filter does:** Converts raw byte values into human-readable storage sizes (KB, MB, GB, TB).

**Mocks required:**
```javascript
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
```

**Test cases:**

| Test | Input | Expected Output | Why It Matters |
|------|-------|----------------|---------------|
| Converts bytes to GB | `1073741824` | `'1 GB'` | Standard conversion |
| Converts bytes to MB | `1048576, 'MB'` | `'1 MB'` | Explicit unit parameter |
| Returns "---" for zero | `0` | `'---'` | Zero bytes = no data |
| Returns "---" for null | `null` | `'---'` | Graceful null handling |
| Returns "---" for NaN | `NaN` | `'---'` | Invalid input protection |
| Auto-detects KB | `1024, null, true` | `'1 KB'` | Auto unit detection |
| Auto-detects GB | `1073741824, null, true` | `'1 GB'` | Large value auto-scale |
| Suppresses suffix | `1073741824, 'GB', false, false` | `'1'` | Number only, no unit |
| bytesToSize auto-scales | `1048576` | `'1 MB'` | Always auto-detects |
| bytesToSize for TB | `1099511627776` | `'1 TB'` | Terabyte range |
| bytesPerSecToSize | `1048576` | `'1 MB/s'` | Speed formatting |

**Example test code:**
```javascript
describe('bytes (default export)', () => {
  it('converts bytes to GB by default', () => {
    expect(bytes(1073741824)).toBe('1 GB')
  })

  it('converts to specified unit', () => {
    expect(bytes(1048576, 'MB')).toBe('1 MB')
  })

  it('returns "---" for zero', () => {
    expect(bytes(0)).toBe('---')
  })

  it('auto-detects unit when autoUnit is true', () => {
    expect(bytes(1024, null, true)).toContain('KB')
  })
})
```

---

### 2. `datetime.test.js` — 5 tests

**Source:** `src/filters/datetime.js`
**Exports:** `datetime` (default)

**What the filter does:** Formats timestamps into date/datetime strings using the organization's configured format and user's timezone.

**Mocks required:**
```javascript
vi.mock('@utils/auth', () => ({
  getCurrentUser: vi.fn(() => ({ timezone: 'UTC' })),
}))

vi.mock('@/state/organization/organizationStore', () => ({
  useOrganizationStore: vi.fn(() => ({
    organization: { dateFormat: 'DD/MM/YYYY', dateTimeFormat: 'DD/MM/YYYY HH:mm' },
  })),
}))
```

**Test cases:**

| Test | Input | Expected Output | Why It Matters |
|------|-------|----------------|---------------|
| Returns empty for null | `null` | `''` | No crash on missing data |
| Returns empty for undefined | `undefined` | `''` | Safe undefined handling |
| Returns empty for 0 | `0` | `''` | Zero timestamp = no date |
| Formats numeric timestamp | `1677654321000` | Formatted string | Core functionality |
| Uses custom format | `1677654321000, 'YYYY-MM-DD'` | `'2023-03-01'` | Format parameter |
| Returns non-numeric as-is | `'N/A'` | `'N/A'` | Passthrough for strings |

---

### 3. `duration.test.js` — 6 tests

**Source:** `src/filters/duration.js`
**Exports:** `duration` (default)

**What the filter does:** Converts milliseconds into human-readable duration strings (e.g., "2 hours 30 minutes").

**Test cases:**

| Test | Input | Expected Output | Why It Matters |
|------|-------|----------------|---------------|
| Returns "---" for null | `null` | `'---'` | Graceful null handling |
| Returns "---" for 0 | `0` | `'---'` | Zero duration = no value |
| Humanized format | `3600000, null, true` | `'an hour'` | Moment.js humanize |
| Formats hours + minutes | `5400000` | Contains "hour", "minute" | Multi-unit display |
| Formats days | `86400000` | Contains "day" | Day-level durations |
| Limits to 3 units | Very large ms | Max 3 parts | Prevents overly long strings |

---

### 4. `month-name.test.js` — 4 tests

**Source:** `src/filters/month-name.js`
**Exports:** `monthName` (default)

**What the filter does:** Converts a month number (1-12) to a month name.

**Test cases:**

| Test | Input | Expected Output | Why It Matters |
|------|-------|----------------|---------------|
| Short name for January | `1` | `'Jan'` | Default short format |
| Short name for June | `6` | `'Jun'` | Mid-year month |
| Full name with format | `7, 'MMMM'` | `'July'` | Custom format parameter |
| Returns null for null | `null` | `null` | Passthrough for falsy |

**Example test code:**
```javascript
describe('monthName', () => {
  it('returns short month name by default', () => {
    expect(monthName(1)).toBe('Jan')
    expect(monthName(6)).toBe('Jun')
    expect(monthName(12)).toBe('Dec')
  })

  it('returns full month name with custom format', () => {
    expect(monthName(7, 'MMMM')).toBe('July')
  })

  it('returns falsy values as-is', () => {
    expect(monthName(null)).toBeFalsy()
    expect(monthName(undefined)).toBeFalsy()
  })
})
```

---

### 5. `day-name.test.js` — 4 tests

**Source:** `src/filters/day-name.js`
**Exports:** `dayName` (default)

**What the filter does:** Converts a day number (1=Monday, 7=Sunday) to a day name.

**Test cases:**

| Test | Input | Expected Output | Why It Matters |
|------|-------|----------------|---------------|
| Short name for Monday | `1` | `'Mon'` | Default short format |
| Short name for Friday | `5` | `'Fri'` | Weekday |
| Full name with format | `1, 'dddd'` | `'Monday'` | Custom format parameter |
| Returns null for null | `null` | `null` | Passthrough for falsy |

---

### 6. `daytime.test.js` — 6 tests

**Source:** `src/filters/daytime.js`
**Exports:** `daytime` (default)

**What the filter does:** Converts milliseconds into the **largest appropriate** time unit for display (minutes, hours, days, or months).

**Test cases:**

| Test | Input | Expected Output | Why It Matters |
|------|-------|----------------|---------------|
| Returns "0 minutes" for 0 | `0` | `'0 minutes'` | Zero duration |
| Returns "0 minutes" for null | `null` | `'0 minutes'` | Null handling |
| Shows minutes | `300000` (5 min) | `'5 minutes'` | Small durations |
| Shows hours | `7200000` (2 hrs) | `'2 hours'` | Hour-level |
| Shows days | `172800000` (2 days) | `'2 days'` | Day-level |
| Shows months | `5184000000` (60 days) | `'2 months'` | Month-level |

---

### 7. `number-format.test.js` — 9 tests

**Source:** `src/filters/number-format.js`
**Exports:** `kFormatter` (default)

**What the filter does:** Abbreviates large numbers with SI suffixes (k, M, G, T).

**Test cases:**

| Test | Input | Expected Output | Why It Matters |
|------|-------|----------------|---------------|
| Returns as-is below 1000 | `999` | `999` | No formatting needed |
| Formats thousands | `1000` | `'1k'` | Basic abbreviation |
| Formats millions | `1000000` | `'1M'` | Millions |
| Formats billions | `1000000000` | `'1G'` | Billions |
| Formats trillions | `1000000000000` | `'1T'` | Trillions |
| Custom decimal places | `1500, 1` | `'1.5k'` | Precision control |
| Strips trailing zeros | `2000, 2` | `'2k'` (not `'2.00k'`) | Clean output |
| Handles zero | `0` | `0` | Edge case |
| Handles small numbers | `5` | `5` | No suffix needed |

**Example test code:**
```javascript
describe('kFormatter', () => {
  it('returns number as-is below 1000', () => {
    expect(kFormatter(999)).toBe(999)
    expect(kFormatter(5)).toBe(5)
  })

  it('formats thousands with k', () => {
    expect(kFormatter(1000)).toBe('1k')
    expect(kFormatter(15000)).toBe('15k')
  })

  it('respects digits parameter', () => {
    expect(kFormatter(1500, 1)).toBe('1.5k')
  })

  it('strips trailing zeros', () => {
    expect(kFormatter(2000, 2)).toBe('2k')  // not '2.00k'
  })
})
```

---

### 8. `timeago.test.js` — 6 tests

**Source:** `src/filters/timeago.js`
**Exports:** `timeago` (default)

**What the filter does:** Converts timestamps to relative time strings ("5 minutes ago", "2 hours ago").

**No mocks needed** — uses Moment.js directly.

**Test cases:**

| Test | Input | Expected Output | Why It Matters |
|------|-------|----------------|---------------|
| Returns empty for null | `null` | `''` | Null safety |
| Returns empty for 0 | `0` | `''` | Zero timestamp |
| Returns empty for negative | `-1` | `''` | Invalid timestamp |
| Formats recent timestamp | `Date.now() - 60000` | `'a minute ago'` | Relative time |
| Formats older timestamp | `Date.now() - 3600000` | `'an hour ago'` | Hour-level relative |
| Returns strings as-is | `'already formatted'` | `'already formatted'` | Passthrough |

---

### 9. `hertz.test.js` — 8 tests

**Source:** `src/filters/hertz.js`
**Exports:** `hertz` (default)

**What the filter does:** Converts frequency values between Hz, MHz, and GHz units.

**Test cases:**

| Test | Input | Expected Output | Why It Matters |
|------|-------|----------------|---------------|
| Converts to GHz by default | `2400` | `'2.4 GHz'` | Default GHz conversion |
| Converts MHz to GHz | `3200, 'MHz'` | `'3.2 GHz'` | Unit conversion |
| Returns "---" for zero | `0` | `'---'` | Zero = no data |
| Returns "---" for null | `null` | `'---'` | Null handling |
| Returns "---" for NaN | `NaN` | `'---'` | Invalid input |
| Returns "---" for undefined | `undefined` | `'---'` | Undefined handling |
| Handles string numbers | `'2400'` | `'2.4 GHz'` | String coercion |
| Handles 1 GHz | `1000` | `'1 GHz'` | Exact unit boundary |

---

### 10. `index.test.js` — 2 tests

**Source:** `src/filters/index.js`
**Exports:** `useFilters` (composable)

**What the filter does:** Provides a composable that exposes all filters as a single object for use in components.

**Test cases:**

| Test | What It Validates |
|------|-------------------|
| `useFilters` is a function | Export exists and is callable |
| Returns object with `datetime` filter | The composable bundles filters together |

---

## Common Mock Setup for Filters

### Filters that need translator mock
```javascript
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
```
**Used by:** bytes, daytime, duration, hertz

### Filters that need auth + organization mock
```javascript
vi.mock('@utils/auth', () => ({
  getCurrentUser: vi.fn(() => ({ timezone: 'UTC' })),
}))

vi.mock('@/state/organization/organizationStore', () => ({
  useOrganizationStore: vi.fn(() => ({
    organization: {
      dateFormat: 'DD/MM/YYYY',
      dateTimeFormat: 'DD/MM/YYYY HH:mm',
    },
  })),
}))
```
**Used by:** datetime, index

### Filters with NO mocks needed
**month-name, day-name, number-format, timeago** — Pure functions with zero external dependencies.

---

## How to Add a New Filter Test

When a new filter file is added to `src/filters/`:

1. **Create test file:** `src/filters/__tests__/<name>.test.js`

2. **Use this template:**
```javascript
import { describe, it, expect, vi } from 'vitest'

// Add mocks if the filter imports external modules
// vi.mock('@utils/get-module-translator', () => ({ ... }))

import myFilter from '../my-filter.js'

describe('myFilter', () => {
  it('formats standard input', () => {
    expect(myFilter(validInput)).toBe('expected')
  })

  it('handles null', () => {
    expect(myFilter(null)).toBe('---')  // or '' or the default
  })

  it('handles undefined', () => {
    expect(myFilter(undefined)).toBe('---')
  })

  it('handles zero', () => {
    expect(myFilter(0)).toBe('expected for zero')
  })

  it('handles edge case input', () => {
    expect(myFilter(edgeCaseValue)).toBe('expected')
  })
})
```

3. **Test checklist:**
   - [ ] Standard valid input → correct output
   - [ ] Null → graceful default (not a crash)
   - [ ] Undefined → graceful default
   - [ ] Zero → appropriate output
   - [ ] Negative numbers (if applicable)
   - [ ] String coercion (if applicable)
   - [ ] Optional parameters/format strings
   - [ ] Boundary values (e.g., exactly 1024 bytes)

4. **Update `index.test.js`** if the filter is exposed via `useFilters()`

5. **Run:**
```bash
npx vitest run src/filters/__tests__/<name>.test.js
```

---

## Quick Summary Table

| Filter | Tests | Input Type | Output Type | Mocks | Key Assertion Pattern |
|--------|-------|-----------|------------|-------|----------------------|
| bytes | 17 | number | `"1 GB"` | translator | `toBe('1 GB')` |
| datetime | 5 | number/string | `"01/03/2023"` | auth, org | `toBeTruthy()` |
| duration | 6 | number (ms) | `"2 hours"` | translator | `toContain('hour')` |
| month-name | 4 | number (1-12) | `"Jan"` | none | `toBe('Jan')` |
| day-name | 4 | number (1-7) | `"Mon"` | none | `toBe('Mon')` |
| daytime | 6 | number (ms) | `"5 minutes"` | translator | `toBe('5 minutes')` |
| number-format | 9 | number | `"15k"` | none | `toBe('15k')` |
| timeago | 6 | number (ms) | `"5 min ago"` | none | `toContain('ago')` |
| hertz | 8 | number | `"2.4 GHz"` | translator | `toBe('2.4 GHz')` |
| index | 2 | — | object | auth, org | `toHaveProperty('datetime')` |
