import { configure, defineRule } from 'vee-validate'
import Moment from 'moment'
// import isURL from 'validator/lib/isURL';
// import isIP from 'validator/lib/isIP';
// import isFQDN from 'validator/lib/isFQDN';
import { ipToLong, MAX_IPS_IN_RANGE } from '@utils/ip'
import { toSafeHref } from '@data/url-field'
import { MAX_REGEX_TESTED_LENGTH, isRegexSafeToRun } from '@data/regex-patterns'
import { getRootTranslator } from '@utils/get-module-translator'
import i18n from './i18n'

const __rootT = getRootTranslator()

function getValidationMessage(key, params = {}) {
  const locale = i18n.global.locale.value
  const messages = i18n.global.messages.value[locale] || {}
  const template = messages[key] || key

  // Simple interpolation to replace {param} with values
  if (typeof template === 'string') {
    return Object.keys(params).reduce(
      (msg, paramKey) =>
        msg.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(params[paramKey])),
      template
    )
  }

  return template
}
// Global helper function to get field name for error messages
// Uses label (original with special characters) if available, otherwise field name
const getFieldName = (ctx) => {
  return ctx.label || ctx.field || 'field'
}

export const emailRegEx =
  /^(?=.{1,255}$)[A-Za-z0-9$&+\-~.`'_%]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*(\.[A-Za-z]{2,})$/
export const urlRegEx =
  /^(https?:\/\/)((([a-zA-Z0-9\-]+\.)+[a-zA-Z]{2,}))(:[0-9]{1,5})?(\/[^\s\/]*)?[^\/\s]$/
export const webhookEndpointUrlRegEx = /^[a-zA-Z0-9_-]*$/

// Configure global validation behavior to match Vue 2 flotoValidationMode
// In Vue 2: if errors exist, validate on ['input', 'blur', 'update', 'change']
// Otherwise, validate on ['change', 'blur']
configure({
  validateOnInput: false, // Will be enabled conditionally
  validateOnChange: true,
  validateOnBlur: true,
  validateOnModelUpdate: false, // Will be enabled conditionally
  // Custom validation mode similar to Vue 2's flotoValidationMode
  generateMessage: ({ field, rule, value }) => {
    // Default message generation
    return `The ${field} field is invalid.`
  },
})

// Basic rules
defineRule('required', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  // Check for null/undefined
  if (value === null || value === undefined) {
    return __rootT('veevalidaion_messages.required', { field: fieldName })
  }
  // Check for empty string
  if (typeof value === 'string' && value.trim() === '') {
    return __rootT('veevalidaion_messages.required', { field: fieldName })
  }
  // Check for empty array
  if (Array.isArray(value) && value.length === 0) {
    return __rootT('veevalidaion_messages.required', { field: fieldName })
  }
  return true
})

// Rich-editor values wrap whitespace in tags/&nbsp;, which plain `required` treats as content.
defineRule('required_html', (value, params, ctx) => {
  const hasMedia = typeof value === 'string' && /<(img|iframe|video)\b/i.test(value)
  const text = typeof value === 'string' ? value.replace(/<[^>]*>|&nbsp;/gi, '').trim() : value
  if (hasMedia || (text !== null && text !== undefined && text !== '')) return true
  return __rootT('veevalidaion_messages.required', { field: getFieldName(ctx) })
})

defineRule('email', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (!value || !value.length) {
    return true
  }

  if (!emailRegEx.test(value)) {
    return __rootT('veevalidaion_messages.email', { field: fieldName })
  }

  return true
})

defineRule('custom_url', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (!value || !value.length) {
    return true
  }

  if (!urlRegEx.test(value)) {
    return __rootT('veevalidaion_messages.url', { field: fieldName })
  }

  return true
})

defineRule('min', (value, [length], ctx) => {
  const fieldName = getFieldName(ctx)
  if (!value || !value.length) {
    return true
  }

  if (value.length < length) {
    return __rootT('veevalidaion_messages.min', { field: fieldName, length })
  }

  return true
})

defineRule('max', (value, [length], ctx) => {
  const fieldName = getFieldName(ctx)
  if (!value || !value.length) {
    return true
  }

  if (value.length > length) {
    return __rootT('veevalidaion_messages.max', { field: fieldName, length })
  }

  return true
})

defineRule('numeric', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (!value || !value.length) {
    return true
  }

  if (!/^[0-9]+$/.test(value)) {
    return __rootT('veevalidaion_messages.numeric', { field: fieldName })
  }

  return true
})

defineRule('confirmed', (value, [target], ctx) => {
  const fieldName = getFieldName(ctx)
  if (!value || !value.length) {
    return true
  }

  // In VeeValidate 4, we need to get the target field value from the form context
  // ctx.form contains all form field values
  const targetValue = ctx.form && target in ctx.form ? ctx.form[target] : target

  if (value !== targetValue) {
    return __rootT('veevalidaion_messages.confirmed', { field: fieldName })
  }

  return true
})

defineRule('regex', (value, [pattern], ctx) => {
  const fieldName = getFieldName(ctx)
  if (!value || !value.length) {
    return true
  }

  if (!new RegExp(pattern).test(value)) {
    return __rootT('veevalidaion_messages.regex', { field: fieldName })
  }

  return true
})

defineRule('valid_regex', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (!value || !value.length) {
    return true
  }

  try {
    new RegExp(value)
  } catch (e) {
    const message = __rootT('veevalidaion_messages.regex', { field: getFieldName(ctx) })
    if (
      message === 'veevalidaion_messages.regex' ||
      message.includes('veevalidaion_messages.regex')
    ) {
      return 'Invalid regex pattern'
    }
    return message
  }

  const regexMetacharacters = /[\\^$.*+?()[\]{}|]/
  if (!regexMetacharacters.test(value)) {
    const message = __rootT('veevalidaion_messages.regex', { field: getFieldName(ctx) })
    if (
      message === 'veevalidaion_messages.regex' ||
      message.includes('veevalidaion_messages.regex')
    ) {
      return 'Pattern must be valid regex'
    }
    return message
  }

  return true
})

// Patterns that have already blown the budget below in this page. Tracked outside the rule
// so one offence is remembered for every field sharing the pattern.
const slowRegexPatterns = new Set()
const CLIENT_REGEX_BUDGET_MS = 50

const regexNowMs = () =>
  typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now()

// ACF_002: admin-configured regex validation on custom fields. An uncompilable pattern
// must never block the end user filling the form — server-side validation is the backstop.
defineRule('custom_regex', (value, [pattern, message], ctx) => {
  if (!pattern) {
    return true
  }
  if (value === null || value === undefined || value === '') {
    return true
  }

  let re
  try {
    re = new RegExp(pattern)
  } catch (e) {
    return true
  }

  // A convenience bound only: a value longer than this is the server's to judge.
  const subject = String(value)
  if (subject.length > MAX_REGEX_TESTED_LENGTH) {
    return true
  }

  // `safe_regex` keeps a catastrophic pattern from being saved, but a field configured
  // before that rule existed, or set through the API, can still carry one. Checking it once
  // is survivable; doing it again on the next keystroke is not.
  if (slowRegexPatterns.has(pattern)) {
    return true
  }

  const startedAt = regexNowMs()
  const matched = re.test(subject)
  // This verdict is still correct — it is a second one that is unaffordable.
  if (regexNowMs() - startedAt > CLIENT_REGEX_BUDGET_MS) {
    slowRegexPatterns.add(pattern)
  }

  if (!matched) {
    if (message) {
      return message
    }
    return __rootT('veevalidaion_messages.custom_regex', { field: getFieldName(ctx) })
  }

  return true
})

// ACF_002: refuses a pattern that can backtrack catastrophically. The admin who saves one
// is not who pays for it — `custom_regex` then runs it against every end user filling the
// form. An advisory warning was not enough: the cost is exponential in the value's length,
// so there is no input size at which such a pattern is merely slow.
defineRule('safe_regex', (value) => {
  if (!value || !value.length) {
    return true
  }

  if (isRegexSafeToRun(value)) {
    return true
  }

  return __rootT('regex_pattern_performance_warning')
})

// Unlike `valid_regex`, this only asserts the pattern compiles — a literal pattern with no
// metacharacters is a legitimate configuration for a custom field.
defineRule('compilable_regex', (value) => {
  if (!value || !value.length) {
    return true
  }

  try {
    new RegExp(value)
  } catch (e) {
    // Same wording the Test Validation panel uses for this condition, so the admin is not
    // shown two different messages for one problem.
    return __rootT('invalid_regex_pattern')
  }

  return true
})

// ACF_001 §2.2. Judged as it will be stored, so a scheme-less `google.com` passes on the
// strength of the `https://` the field adds for it. `toSafeHref` supplies that scheme and
// rejects anything that is not http(s); `new URL` then rejects a scheme with no host.
defineRule('custom_field_url', (value, params, ctx) => {
  if (value === null || value === undefined || value === '') {
    return true
  }

  const href = toSafeHref(value)
  if (href) {
    try {
      new URL(href)
      return true
    } catch (e) {
      // falls through to the message
    }
  }

  return __rootT('veevalidaion_messages.custom_field_url', { field: getFieldName(ctx) })
})

defineRule('alpha', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (!value || !value.length) {
    return true
  }

  if (!/^[a-zA-Z]+$/.test(value)) {
    return __rootT('veevalidaion_messages.alpha', { field: fieldName })
  }

  return true
})

defineRule('alpha_num', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (!value || !value.length) {
    return true
  }

  if (!/^[a-zA-Z0-9]+$/.test(value)) {
    return __rootT('veevalidaion_messages.alpha_num', { field: fieldName })
  }

  return true
})

defineRule('required_if', (value, [target, targetValue], ctx) => {
  const fieldName = getFieldName(ctx)
  const actualTargetValue = ctx.form && target in ctx.form ? ctx.form[target] : target
  if (actualTargetValue === targetValue) {
    if (!value || !value.length) {
      return __rootT('veevalidaion_messages.required', { field: fieldName })
    }
  }
  return true
})

// Additional rules
// defineRule('url', (value) => {
//   if (value === null || value === undefined) {
//     return true;
//   }

//   if (!isURL(value)) {
//     return __rootT('veevalidaion_messages.url', { field: '' });
//   }

//   return true;
// });

// defineRule('ip_or_domain', (value) => {
//   if (value === null || value === undefined) {
//     return true;
//   }

//   if (!isIP(value) && !isFQDN(value, {})) {
//     return __rootT('veevalidaion_messages.ip_or_domain', { field: '' });
//   }

//   return true;
// });

// defineRule('ip', (value) => {
//   if (value === null || value === undefined) {
//     return true;
//   }

//   if (!isIP(value)) {
//     return __rootT('veevalidaion_messages.ip', { field: '' });
//   }

//   return true;
// });

// defineRule('domain', (value) => {
//   if (value === null || value === undefined) {
//     return true;
//   }

//   if (!isFQDN(value)) {
//     return __rootT('veevalidaion_messages.domain', { field: '' });
//   }

//   return true;
// });

defineRule('nonzero', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (value === 0) {
    return __rootT('veevalidaion_messages.required', { field: fieldName })
  }

  return true
})

defineRule('nonzero_string', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (value === 0 || value === '0') {
    return __rootT('veevalidaion_messages.required', { field: fieldName })
  }

  return true
})

defineRule('date_required', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (!value || value === undefined || value === 0) {
    return __rootT('veevalidaion_messages.required', { field: fieldName })
  }

  return true
})

defineRule('short_text', (value, [length = 100], ctx) => {
  const fieldName = getFieldName(ctx)
  if (value === null || value === undefined) {
    return true
  }

  if (value.length > length) {
    return __rootT('veevalidaion_messages.short_text', { field: fieldName, length })
  }

  return true
})

defineRule('subject', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (value === null || value === undefined) {
    return true
  }

  if (value.length > 255) {
    return __rootT('veevalidaion_messages.short_text', {
      field: fieldName,
      length: 255,
    })
  }

  return true
})

defineRule('ticket_subject', (value, params, ctx) => {
  if (value === null || value === undefined) {
    return true
  }

  if (value.length > 490) {
    return __rootT('veevalidaion_messages.short_text', {
      field: getFieldName(ctx),
      length: 490,
    })
  }

  return true
})

defineRule('description', () => {
  return true
})

defineRule('min_date', (value, [date], ctx) => {
  const fieldName = getFieldName(ctx)
  if (value === null || value === undefined || date === null || date === undefined) {
    return true
  }

  if (value < date) {
    return __rootT('veevalidaion_messages.date_greater_than', {
      field: fieldName,
      date: `${Moment.unix(date / 1000).format('DD/MM/YYYY hh:mm A')}`,
    })
  }

  return true
})

defineRule('future_date', (value, [originalValue], ctx) => {
  const fieldName = getFieldName(ctx)
  if (value === null || value === undefined) {
    return true
  }

  // Allow original value even if it's in the past
  if (originalValue && value === Number(originalValue)) {
    return true
  }

  const now = Moment().startOf('minute')
  if (value < now.valueOf()) {
    return __rootT('veevalidaion_messages.date_greater_than', {
      field: fieldName,
      date: now.format('DD/MM/YYYY hh:mm A'),
    })
  }

  return true
})

defineRule('max_date', (value, [date], ctx) => {
  const fieldName = getFieldName(ctx)
  if (value === null || value === undefined || date === null || date === undefined) {
    return true
  }

  if (value > date) {
    return __rootT('veevalidaion_messages.date_less_than', {
      field: fieldName,
      date: `${Moment.unix(date / 1000).format('DD/MM/YYYY hh:mm A')}`,
    })
  }

  return true
})

// Always fails: it is applied only to a condition whose custom field was deleted.
// archived_field_remove_message is served by the backend locale API.
defineRule('archived_field', () => __rootT('archived_field_remove_message'))

defineRule('required_qualification', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (!(value.groups || []).length > 0) {
    return __rootT('veevalidaion_messages.required', { field: fieldName })
  }

  return true
})

// Password validation with policies
export function validatePasswordWithPolicies(value, { policies, getInvalidPolicies = false }) {
  const invalidPolicies = []
  if (policies && Object.keys(policies).length) {
    value = value || ''
    if (policies.minLength) {
      if (value.length < policies.minLength) {
        if (getInvalidPolicies) {
          invalidPolicies.push('minLength')
        } else {
          return false
        }
      }
    }
    if (policies.minUpperCaseLength) {
      const minUpperCaseLength = policies.minUpperCaseLength
      const regex = new RegExp(`^(.*[A-Z]){${minUpperCaseLength},}`)
      if (regex.test(value) === false) {
        if (getInvalidPolicies) {
          invalidPolicies.push('minUpperCaseLength')
        } else {
          return false
        }
      }
    }
    if (policies.minLowerCaseLength) {
      const minLowerCaseLength = policies.minLowerCaseLength
      const regex = new RegExp(`^(.*[a-z]){${minLowerCaseLength},}`)
      if (regex.test(value) === false) {
        if (getInvalidPolicies) {
          invalidPolicies.push('minLowerCaseLength')
        } else {
          return false
        }
      }
    }
    if (policies.minNumericCharacterLength) {
      const minNumericCharacterLength = policies.minNumericCharacterLength
      const regex = new RegExp(`^(.*\\d){${minNumericCharacterLength},}`)
      if (regex.test(value) === false) {
        if (getInvalidPolicies) {
          invalidPolicies.push('minNumericCharacterLength')
        } else {
          return false
        }
      }
    }
    if (policies.minSpecialCharacterLength) {
      const minSpecialCharacterLength = policies.minSpecialCharacterLength
      const regex = new RegExp(`^(.*[~!@#$%^&*_-]){${minSpecialCharacterLength},}`)
      if (regex.test(value) === false) {
        if (getInvalidPolicies) {
          invalidPolicies.push('minSpecialCharacterLength')
        } else {
          return false
        }
      }
    }
  }
  if (getInvalidPolicies) {
    return invalidPolicies
  } else {
    return true
  }
}

defineRule('password', (value, [policies], ctx) => {
  const fieldName = getFieldName(ctx)
  if (!validatePasswordWithPolicies(value, { policies })) {
    return __rootT('veevalidaion_messages.password', { field: fieldName })
  }

  return true
})

defineRule('max_value', (value, [maxLimit], ctx) => {
  const fieldName = getFieldName(ctx)
  const fieldValue = typeof value === 'object' ? value.value : value
  if (fieldValue === null || fieldValue === undefined || fieldValue === 0) {
    return true
  }

  if (Number(fieldValue) > (maxLimit === 0 ? 0 : maxLimit || 2100000000)) {
    return __rootT('veevalidaion_messages.max_value', {
      field: fieldName,
      value: `${maxLimit === 0 ? 0 : maxLimit || 2100000000}`,
    })
  }

  return true
})

defineRule('min_value', (value, [minLimit, minLimitText], ctx) => {
  const fieldName = getFieldName(ctx)
  const fieldValue = typeof value === 'object' ? value.value : value
  if (fieldValue === null || fieldValue === undefined || fieldValue === 0) {
    return true
  }

  if (Number(fieldValue) < (minLimit === 0 ? 0 : minLimit || -2100000000)) {
    return __rootT('veevalidaion_messages.min_value', {
      field: fieldName,
      value: minLimitText ? `${minLimitText}` : `${minLimit === 0 ? 0 : minLimit || -2100000000}`,
    })
  }

  return true
})

defineRule('array_min_length', (value, [length], ctx) => {
  const fieldName = getFieldName(ctx)
  if (value === null || value === undefined || !Array.isArray(value)) {
    return true
  }

  if (value.length < length) {
    return __rootT('veevalidaion_messages.array_min_length', {
      field: fieldName,
      value: `${length}`,
    })
  }

  return true
})

defineRule('array_max_length', (value, [length], ctx) => {
  const fieldName = getFieldName(ctx)
  if (value === null || value === undefined || !Array.isArray(value)) {
    return true
  }

  if (value.length > length) {
    return __rootT('veevalidaion_messages.array_max_length', {
      field: fieldName,
      value: `${length}`,
    })
  }

  return true
})

defineRule('array_qual_length', (value, [length], ctx) => {
  const fieldName = getFieldName(ctx)
  if (value === null || value === undefined || !Array.isArray(value)) {
    return true
  }

  if (value.length !== length) {
    return __rootT('veevalidaion_messages.array_qual_length', {
      field: fieldName,
      value: `${length}`,
    })
  }

  return true
})

defineRule('contact_number', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (value === null || value === undefined || value === '') {
    return true
  }

  if (!/^\+?[0-9\s\-\(\)]{1,20}$/.test(value)) {
    return __rootT('veevalidaion_messages.contact_number', { field: fieldName })
  }

  return true
})

defineRule('alphanumeric', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (value === null || value === undefined || value === '') {
    return true
  }

  if (!/^(\d|\w)+$/.test(value)) {
    return __rootT('veevalidaion_messages.alphanumeric', { field: fieldName })
  }

  return true
})

defineRule('contract_number', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (value === null || value === undefined || value === '') {
    return true
  }

  // Allow alphanumeric characters and specific safe special characters:
  // - (hyphen), _ (underscore), . (period), @ (at), # (hash), & (ampersand),
  // ( (opening parenthesis), ) (closing parenthesis), + (plus), , (comma), : (colon)
  if (!/^[a-zA-Z0-9_\.@#&()\+,:\-]+$/.test(value)) {
    // Use validation-specific translator to avoid Vue I18n @ parsing issues
    return getValidationMessage('veevalidaion_messages.contract_number', { field: fieldName })
  }

  return true
})

defineRule('lower_case_with_numbers', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (value === null || value === undefined || value === '') {
    return true
  }

  if (!/^[a-z0-9]+$/.test(value)) {
    return __rootT('veevalidaion_messages.lower_case', { field: fieldName })
  }

  return true
})

defineRule('company_domain', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (value === null || value === undefined || value === '') {
    return true
  }

  if (!/^[a-z0-9](?!.*\.\.)[a-z0-9.-]*[a-z]$/.test(value)) {
    return __rootT('veevalidaion_messages.domain', { field: fieldName })
  }

  return true
})

defineRule('new_contact_number', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (value === null || value === undefined || value === '') {
    return true
  }

  if (!/^[0-9,+,(,), ,/,-]{0,50}$/.test(value)) {
    return __rootT('veevalidaion_messages.contact_number', { field: fieldName })
  }

  return true
})

defineRule('max_timestamp', (value, [maxLimit, maxLimitText], ctx) => {
  const fieldName = getFieldName(ctx)
  if (value === null || value === undefined || value === 0) {
    return true
  }

  if (value > Moment.duration(maxLimit, 'minutes').asMilliseconds()) {
    return __rootT('veevalidaion_messages.max_hour', {
      field: fieldName,
      value: `${maxLimitText || maxLimit}`,
    })
  }

  return true
})

defineRule('min_timestamp', (value, [minLimit, minLimitText], ctx) => {
  const fieldName = getFieldName(ctx)
  if (value === null || value === undefined || value === 0) {
    return true
  }

  if (value < Moment.duration(minLimit, 'minutes').asMilliseconds()) {
    return __rootT('veevalidaion_messages.min_hour', {
      field: fieldName,
      value: `${minLimitText || minLimit}`,
    })
  }

  return true
})

defineRule('port', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (value === null || value === undefined || value === 0) {
    return true
  }

  if (Number(value) > 65535) {
    return __rootT('veevalidaion_messages.port', { field: fieldName, value: '65535' })
  }

  return true
})

defineRule('mac_address', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (value === null || value === undefined || value === '') {
    return true
  }

  if (!/^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/.test(value)) {
    return __rootT('veevalidaion_messages.mac_address', { field: fieldName })
  }

  return true
})

defineRule('ipV6', (value, params, ctx) => {
  if (value === null || value === undefined || value === '') {
    return true
  }

  if (
    !/^([0-9A-Fa-f]{0,4}:){2,7}([0-9A-Fa-f]{1,4}|((25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)(.|$)){4})$|^(([01]?dd?|2[0-4]d|25[0-5]).){3}([01]?dd?|2[0-4]d|25[0-5])$/.test(
      value
    )
  ) {
    return __rootT('veevalidaion_messages.ipV6', { field: getFieldName(ctx) })
  }

  return true
})

// defineRule('ip_or_host', (value) => {
//   if (value === null || value === undefined) {
//     return true;
//   }

//   if (
//     !isFQDN(value, {
//       require_tld: false,
//       allow_underscores: true,
//       allow_trailing_dot: false
//     }) &&
//     !isURL(value)
//   ) {
//     return __rootT('veevalidaion_messages.ip_or_host', { field: '' });
//   }

//   return true;
// });

defineRule('system_oid', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (value === null || value === undefined || value === '') {
    return true
  }

  if (!/^\.\d+(\.\d+)+$/.test(value)) {
    return __rootT('veevalidaion_messages.system_oid', { field: fieldName })
  }

  return true
})

defineRule('required_list_with_none', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (!value || value === undefined || value.length === 0) {
    return __rootT('veevalidaion_messages.required', { field: fieldName })
  }

  return true
})

// Required collection rule for validating arrays of objects with nested value arrays
// Used in approval workflow nodes where we need to check if at least one item has valid values
// Matches Vue 2 implementation exactly
defineRule('required_collection', (value = [], params, ctx) => {
  const fieldName = getFieldName(ctx)

  const hasValidValue =
    (value || []).filter(
      (item) =>
        (Array.isArray(item.value) && item.value.length > 0) ||
        (!Array.isArray(item.value) && !!(item.value && String(item.value).trim()))
    ).length > 0

  if (!hasValidValue) {
    return __rootT('veevalidaion_messages.required', { field: fieldName })
  }

  return true
})

defineRule('none_value', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (value === '' || value === undefined) {
    return __rootT('veevalidaion_messages.required', { field: fieldName })
  }

  return true
})

defineRule('trim', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (value === null || value === undefined || value === '') {
    return true
  }

  if (!/^\S.*?\S$/.test(value)) {
    return __rootT('veevalidaion_messages.trim', { field: fieldName })
  }

  return true
})

defineRule('string_without_space', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (value === null || value === undefined || value === '') {
    return true
  }

  if (!/^\S+$/.test(value)) {
    return __rootT('veevalidaion_messages.string_without_space', { field: fieldName })
  }

  return true
})

defineRule('webhook_endpoint_url', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (!webhookEndpointUrlRegEx.test(value)) {
    return __rootT('veevalidaion_messages.webhook_endpoint_url', { field: fieldName })
  }

  return true
})

// defineRule('ip_range', (value, [startRange]) => {
//   if (value && isIP(value) && startRange && isIP(startRange)) {
//     if (!checkValidRange(startRange, value)) {
//       return __rootT('veevalidaion_messages.ip_range', { field: '' });
//     }
//   }

//   return true;
// });

defineRule('duration_days', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (value === null || value === undefined || value === '') {
    return true
  }

  if (!/^((\d+\.(00|50|25|75|0|5))|\d+)$/.test(value)) {
    return __rootT('veevalidaion_messages.duration_days', { field: fieldName })
  }

  return true
})

defineRule('minDifferenceTime', (value, [otherValue, minDifference]) => {
  if (!otherValue) {
    return true
  }

  const startTime = Moment(otherValue, 'hh:mm A')
  const endTime = Moment(value, 'hh:mm A')
  const minutes = endTime.diff(startTime, 'minutes')

  if (
    startTime >= endTime ||
    minDifference === null ||
    minDifference === 0 ||
    minDifference < Math.abs(minutes)
  ) {
    return true
  }

  return __rootT('veevalidaion_messages.duration_time')
})

defineRule('latitude', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (value === null || value === undefined || value === '') {
    return true
  }

  if (!/^[-+]?([1-8]?\d(\.\d+)?|90(\.0+)?)$/.test(value)) {
    return __rootT('veevalidaion_messages.invalid_latitude', { field: fieldName })
  }

  return true
})

defineRule('longitude', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (value === null || value === undefined || value === '') {
    return true
  }

  if (!/^[-+]?((1[0-7]\d)|([1-9]?\d))(\.\d+)?|180(\.0+)?$/.test(value)) {
    return __rootT('veevalidaion_messages.invalid_longitude', { field: fieldName })
  }

  return true
})

defineRule('number_negative_value', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (!value) {
    return true
  }

  if (!/^[\-]?([1-9]\d*|0)?$/.test(value)) {
    return __rootT('veevalidaion_messages.valid_input_value', { field: fieldName })
  }

  return true
})

defineRule('min_max_valid_input', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (!value || !value.length) {
    return true
  }

  if (!/^[0-9]+$/.test(value)) {
    return __rootT('veevalidaion_messages.valid_input_value', { field: fieldName })
  }

  return true
})

// Add missing validators from Vue 2
defineRule('url', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (!value || !value.length) {
    return true
  }

  // Simple URL validation
  try {
    new URL(value)
    return true
  } catch {
    return __rootT('veevalidaion_messages.url', { field: fieldName })
  }
})

defineRule('ip_or_domain', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (!value || !value.length) {
    return true
  }

  // Simple IP or domain validation
  const ipRegex =
    /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/
  const domainRegex =
    /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/

  if (!ipRegex.test(value) && !domainRegex.test(value)) {
    return __rootT('veevalidaion_messages.ip_or_domain', { field: fieldName })
  }

  return true
})

defineRule('ip', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (!value || !value.length) {
    return true
  }

  const ipRegex =
    /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/

  if (!ipRegex.test(value)) {
    return __rootT('veevalidaion_messages.ip', { field: fieldName })
  }

  return true
})

defineRule('domain', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (!value || !value.length) {
    return true
  }

  const domainRegex =
    /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/

  if (!domainRegex.test(value)) {
    return __rootT('veevalidaion_messages.domain', { field: fieldName })
  }

  return true
})

defineRule('ip_or_host', (value, params, ctx) => {
  const fieldName = getFieldName(ctx)
  if (!value || !value.length) {
    return true
  }

  // Simple IP, domain, or host validation
  const ipRegex =
    /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/
  const domainRegex =
    /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/
  const urlRegex = /^https?:\/\/.+/

  if (!ipRegex.test(value) && !domainRegex.test(value) && !urlRegex.test(value)) {
    return __rootT('veevalidaion_messages.ip_or_host', { field: fieldName })
  }

  return true
})

defineRule('ip_range', (value, [startRange], ctx) => {
  const fieldName = getFieldName(ctx)
  if (!value || !startRange) {
    return true
  }

  // Simple IP range validation
  const ipRegex =
    /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/

  if (!ipRegex.test(value) || !ipRegex.test(startRange)) {
    return __rootT('veevalidaion_messages.ip_range', { field: fieldName })
  }

  // End of the range must not sort before its start — compared octet-wise, since
  // '192.168.9.1' > '192.168.10.1' as plain strings.
  if (ipToLong(startRange) > ipToLong(value)) {
    return __rootT('veevalidaion_messages.ip_range', { field: fieldName })
  }

  if (ipToLong(value) - ipToLong(startRange) + 1 > MAX_IPS_IN_RANGE) {
    return __rootT('veevalidaion_messages.ip_range_max_size', {
      field: fieldName,
      count: MAX_IPS_IN_RANGE,
    })
  }

  return true
})

// Each interval is a separate choice in the endpoint user's dropdown, so the same one twice says nothing.
defineRule('unique_intervals', (value) => {
  const intervals = (value || []).filter((interval) => interval && interval.time && interval.unit)
  const seen = new Set(intervals.map((interval) => `${interval.time}-${interval.unit}`))
  if (seen.size !== intervals.length) {
    return __rootT('each_postpone_interval_must_be_different')
  }
  return true
})
