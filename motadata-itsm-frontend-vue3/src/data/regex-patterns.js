// Predefined regex patterns offered in the Custom Field → Validation panel (ACF_002 §3).
// `pattern` is stored verbatim on the field; the admin may edit it after selecting.
// `nameKey`/`exampleKey` are translated at render time; the wording lives in the locale.
export const commonRegexPatterns = [
  {
    key: 'phone_number',
    nameKey: 'regex_pattern_phone_number',
    exampleKey: 'regex_pattern_phone_number_example',
    pattern: '^\\+?[0-9][0-9\\s\\-()]{7,14}$',
  },
  {
    key: 'email_address',
    nameKey: 'regex_pattern_email_address',
    exampleKey: 'regex_pattern_email_address_example',
    pattern: '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$',
  },
  {
    key: 'numeric_only',
    nameKey: 'regex_pattern_numeric_only',
    exampleKey: 'regex_pattern_numeric_only_example',
    pattern: '^[0-9]+$',
  },
  {
    key: 'alphabetic_only',
    nameKey: 'regex_pattern_alphabetic_only',
    exampleKey: 'regex_pattern_alphabetic_only_example',
    pattern: '^[A-Za-z]+$',
  },
  {
    key: 'alphanumeric',
    nameKey: 'regex_pattern_alphanumeric',
    exampleKey: 'regex_pattern_alphanumeric_example',
    pattern: '^[A-Za-z0-9]+$',
  },
  {
    key: 'alphanumeric_with_spaces',
    nameKey: 'regex_pattern_alphanumeric_with_spaces',
    exampleKey: 'regex_pattern_alphanumeric_with_spaces_example',
    pattern: '^[A-Za-z0-9 ]+$',
  },
  {
    key: 'ipv4_address',
    nameKey: 'regex_pattern_ipv4_address',
    exampleKey: 'regex_pattern_ipv4_address_example',
    pattern: '^(?:(?:25[0-5]|2[0-4][0-9]|1?[0-9]{1,2})\\.){3}(?:25[0-5]|2[0-4][0-9]|1?[0-9]{1,2})$',
  },
  {
    key: 'ipv6_address',
    nameKey: 'regex_pattern_ipv6_address',
    exampleKey: 'regex_pattern_ipv6_address_example',
    pattern: '^([0-9A-Fa-f]{1,4}:){7}[0-9A-Fa-f]{1,4}$',
  },
  {
    key: 'date_dd_mm_yyyy',
    nameKey: 'regex_pattern_date_dd_mm_yyyy',
    exampleKey: 'regex_pattern_date_dd_mm_yyyy_example',
    pattern: '^(0[1-9]|[12][0-9]|3[01])-(0[1-9]|1[0-2])-[0-9]{4}$',
  },
  {
    key: 'postal_code',
    nameKey: 'regex_pattern_postal_code',
    exampleKey: 'regex_pattern_postal_code_example',
    pattern: '^[A-Za-z0-9][A-Za-z0-9 -]{2,9}$',
  },
  {
    key: 'mac_address',
    nameKey: 'regex_pattern_mac_address',
    exampleKey: 'regex_pattern_mac_address_example',
    pattern: '^([0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}$',
  },
  {
    key: 'version_number',
    nameKey: 'regex_pattern_version_number',
    exampleKey: 'regex_pattern_version_number_example',
    pattern: '^\\d+(?:\\.\\d+){1,3}$',
  },
  {
    key: 'hexadecimal_value',
    nameKey: 'regex_pattern_hexadecimal_value',
    exampleKey: 'regex_pattern_hexadecimal_value_example',
    pattern: '^#?[A-Fa-f0-9]{6}$',
  },
  {
    key: 'percentage',
    nameKey: 'regex_pattern_percentage',
    exampleKey: 'regex_pattern_percentage_example',
    pattern: '^(100|[0-9]{1,2})(\\.[0-9]+)?$',
  },
]

export function findRegexPatternByValue(pattern) {
  return commonRegexPatterns.find((p) => p.pattern === pattern)
}

// Catastrophic backtracking is a property of how groups nest and repeat, so the source is
// walked into groups rather than scanned with another regex: `((a+))+` and `(a|a)*` both
// blow up, and neither has a shape a flat scan can match.

// `*`, `+`, `{n,}` — no upper bound. `{1,3}` and `?` cannot blow up, and a bounded outer
// repeat is what several of the shipped presets use.
const UNBOUNDED_QUANTIFIER_RE = /^(?:[*+]|\{\d+,\})\??$/
const QUANTIFIER_RE = /^(?:[*+?]|\{\d+(?:,\d*)?\})\??/
const GROUP_OPEN_RE = /^\((?:\?(?:<[A-Za-z_$][A-Za-z0-9_$]*>|<=|<!|[:=!]))?/
const NULLABLE_QUANTIFIER_RE = /^(?:\?|\*|\{0)/

function isUnboundedQuantifier(quantifier) {
  return Boolean(quantifier) && UNBOUNDED_QUANTIFIER_RE.test(quantifier)
}

// `?` is a choice, not a repeat — it cannot multiply the ways a body matches.
function isRepeatQuantifier(quantifier) {
  if (!quantifier || quantifier.startsWith('?')) {
    return false
  }
  const bounded = /^\{(\d+)(?:,(\d*))?\}/.exec(quantifier)
  if (!bounded) {
    return true
  }
  if (bounded[2] === undefined) {
    return Number(bounded[1]) >= 2
  }
  return bounded[2] === '' || Number(bounded[2]) >= 2
}

// A `(` inside a character class is a literal, so the class has to be consumed whole —
// the phone-number preset would otherwise parse as an unbalanced group.
function findClassEnd(source, start) {
  let i = start + 1
  if (source[i] === '^') {
    i += 1
  }
  if (source[i] === ']') {
    i += 1
  }
  while (i < source.length) {
    if (source[i] === '\\') {
      i += 2
      continue
    }
    if (source[i] === ']') {
      return i
    }
    i += 1
  }
  return -1
}

// Returns null for anything malformed; an uncompilable pattern is `compilable_regex`'s to report.
function parseAlternatives(source, start, depth) {
  const alternatives = []
  let current = []
  let i = start
  while (i < source.length) {
    const char = source[i]
    if (char === ')') {
      if (depth === 0) {
        return null
      }
      break
    }
    if (char === '|') {
      alternatives.push(current)
      current = []
      i += 1
      continue
    }
    const nodeStart = i
    let node
    if (char === '\\') {
      if (i + 1 >= source.length) {
        return null
      }
      node = { kind: 'atom' }
      i += 2
    } else if (char === '[') {
      const end = findClassEnd(source, i)
      if (end === -1) {
        return null
      }
      node = { kind: 'atom' }
      i = end + 1
    } else if (char === '(') {
      const prefix = GROUP_OPEN_RE.exec(source.slice(i))[0]
      const group = parseAlternatives(source, i + prefix.length, depth + 1)
      if (!group || source[group.endIndex] !== ')') {
        return null
      }
      node = { kind: 'group', group, lookaround: /\?(?:<=|<!|=|!)/.test(prefix) }
      i = group.endIndex + 1
    } else {
      node = { kind: 'atom', zeroWidth: char === '^' || char === '$' }
      i += 1
    }
    const quantifier = QUANTIFIER_RE.exec(source.slice(i))
    if (quantifier) {
      node.quantifier = quantifier[0]
      i += quantifier[0].length
    }
    node.raw = source.slice(nodeStart, i)
    current.push(node)
  }
  alternatives.push(current)
  return { alternatives, endIndex: i }
}

function isNullableNode(node) {
  if (node.quantifier && NULLABLE_QUANTIFIER_RE.test(node.quantifier)) {
    return true
  }
  if (node.kind === 'group') {
    return node.lookaround || isNullableGroup(node.group)
  }
  return node.zeroWidth === true
}

function isNullableGroup(group) {
  return group.alternatives.some((alternative) => alternative.every(isNullableNode))
}

function containsUnboundedRepeat(group) {
  return group.alternatives.some((alternative) =>
    alternative.some(
      (node) =>
        isUnboundedQuantifier(node.quantifier) ||
        (node.kind === 'group' && containsUnboundedRepeat(node.group))
    )
  )
}

// Only proven overlap counts. Two alternatives that merely might intersect are left alone:
// `safe_regex` refuses a save, so a false positive costs an admin a legitimate pattern.
function hasOverlappingAlternatives(group) {
  if (group.alternatives.length < 2) {
    return false
  }
  const sources = group.alternatives.map((alternative) =>
    alternative.map((node) => node.raw).join('')
  )
  if (new Set(sources).size < sources.length) {
    return true
  }
  const firstChars = group.alternatives
    .map((alternative) => {
      const node = alternative.find((n) => !(n.kind === 'atom' && n.zeroWidth))
      if (!node || node.kind !== 'atom' || isNullableNode(node)) {
        return null
      }
      return /^[A-Za-z0-9_]$/.test(node.raw[0]) ? node.raw[0] : null
    })
    .filter((char) => char !== null)
  return new Set(firstChars).size < firstChars.length
}

function collectGroups(group, found) {
  group.alternatives.forEach((alternative) =>
    alternative.forEach((node) => {
      if (node.kind === 'group') {
        found.push(node)
        collectGroups(node.group, found)
      }
    })
  )
  return found
}

/**
 * Whether the pattern can be run against untrusted input without risking exponential
 * backtracking. Read by the `safe_regex` rule and by the Test Validation panel, which both
 * treat anything it clears as runnable on the main thread.
 *
 * Conservative by design — it proves danger rather than safety, so a pattern it clears may
 * still be slow, but one it refuses is genuinely exponential.
 */
export function isRegexSafeToRun(pattern) {
  if (typeof pattern !== 'string' || !pattern) {
    return true
  }
  try {
    new RegExp(pattern)
  } catch (e) {
    return true
  }
  const parsed = parseAlternatives(pattern, 0, 0)
  if (!parsed || parsed.endIndex !== pattern.length) {
    return true
  }
  return !collectGroups(parsed, []).some((node) => {
    // A lookaround is not a repeat of its body however it is quantified.
    if (node.lookaround || !isRepeatQuantifier(node.quantifier)) {
      return false
    }
    // `(a?){25}` — a body that can match empty is matched in 2^n ways by n repeats.
    if (isNullableGroup(node.group)) {
      return true
    }
    if (!isUnboundedQuantifier(node.quantifier)) {
      return false
    }
    // `(a+)+`, `((a+))+` — one unbounded repeat inside another.
    // `(a|a)*` — alternatives that match the same text under an unbounded repeat.
    return containsUnboundedRepeat(node.group) || hasOverlappingAlternatives(node.group)
  })
}

/**
 * Best-effort warning, never a verdict — see {@link isRegexSafeToRun}, of which this is the
 * inverse. A pattern it clears can still be slow.
 */
export function hasCatastrophicBacktrackingRisk(pattern) {
  return !isRegexSafeToRun(pattern)
}

// Regex runs on the main thread, so a pathological pattern scales with input length.
// Long values are the backend's to validate.
export const MAX_REGEX_TESTED_LENGTH = 1000

// Field types whose configuration panel exposes regex validation (ACF_002 §8).
export const regexValidationSupportedFieldTypes = ['text']

export function supportsRegexValidation(fieldType) {
  return regexValidationSupportedFieldTypes.indexOf(fieldType) >= 0
}
