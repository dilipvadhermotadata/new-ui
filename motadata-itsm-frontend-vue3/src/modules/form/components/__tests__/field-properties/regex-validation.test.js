/**
 * Test type: Component
 * Covers: regex-validation.vue — ACF_002 regex validation section of the custom field
 * configuration panel (toggle, pattern picker, error message, test validation).
 */
import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => {
  // Only the keys these assertions read carry their shipped wording — the locale is served
  // by the backend, so a key left out here echoes itself, exactly as vue-i18n would.
  const MESSAGES = {
    validation_regex_description: 'Validate the entered value against a regex pattern.',
    validation_disabled_description: 'Turned off. No regex validation is applied to this field.',
    regex_pattern: 'Regex Pattern',
    regex_pattern_ipv4_address: 'IPv4 Address',
    regex_pattern_mac_address: 'MAC Address',
    regex_pattern_mac_address_example: 'e.g., 00:1A:2B:3C:4D:5E',
    regex_pattern_mac_address_purpose: 'Validates MAC addresses such as 00:1A:2B:3C:4D:5E',
    // Unescaped `@` — vue-i18n reads it as the linked-message operator and throws.
    regex_pattern_email_address_example: 'e.g., john@company.com',
  }
  const t = (k, params) => {
    const raw = MESSAGES[k] || k
    if (/@(?!:)/.test(raw)) {
      throw new Error('Message compilation error: Invalid linked format')
    }
    return raw.replace(/\{(\w+)\}/g, (match, name) =>
      params && name in params ? params[name] : match
    )
  }
  return { useI18n: () => ({ t, tc: (k) => k }) }
})

import { shallowMount } from '@vue/test-utils'
import RegexValidation from '../../field-properties/regex-validation.vue'
import { commonRegexPatterns, MAX_REGEX_TESTED_LENGTH } from '@data/regex-patterns'

const EMPLOYEE_PATTERN = '^[A-Za-z]{2,5}-?[0-9]{3,8}$'

const makeField = (overrides = {}) => ({
  type: 'text',
  inputType: 'text',
  title: 'Employee ID',
  attributes: {},
  ...overrides,
})

const mount = (overrides = {}) =>
  shallowMount(RegexValidation, { props: { modelValue: makeField(overrides) } })

const state = (wrapper) => wrapper.vm.$.setupState

describe('RegexValidation', () => {
  describe('toggle', () => {
    it('is off for a newly created field', () => {
      const wrapper = mount()
      expect(state(wrapper).isEnabled).toBe(false)
    })

    it('hides the configuration until it is turned on', () => {
      expect(mount().find('.test-validation-box').exists()).toBe(false)
      expect(mount().html()).not.toContain('regex_pattern')
    })

    it('shows the configuration when enabled', () => {
      const wrapper = mount({ regexValidationEnabled: true })
      expect(state(wrapper).isEnabled).toBe(true)
      expect(wrapper.html()).toContain('Regex Pattern')
    })

    it('emits update:modelValue with the new flag when toggled on', () => {
      const wrapper = mount()
      state(wrapper).handleToggle(true)
      expect(wrapper.emitted('update:modelValue')[0][0].regexValidationEnabled).toBe(true)
    })

    it('clears the configured pattern and message when toggled off', () => {
      const wrapper = mount({
        regexValidationEnabled: true,
        regexPattern: EMPLOYEE_PATTERN,
        regexErrorMessage: 'Enter an employee ID.',
      })
      state(wrapper).handleToggle(false)
      const emitted = wrapper.emitted('update:modelValue')[0][0]
      expect(emitted.regexValidationEnabled).toBe(false)
      expect(emitted.regexPattern).toBeNull()
      expect(emitted.regexErrorMessage).toBeNull()
    })

    it('starts empty when turned back on after being turned off', async () => {
      const wrapper = mount({
        regexValidationEnabled: true,
        regexPattern: EMPLOYEE_PATTERN,
        regexErrorMessage: 'Enter an employee ID.',
      })
      state(wrapper).handleToggle(false)
      await wrapper.setProps({ modelValue: wrapper.emitted('update:modelValue')[0][0] })
      state(wrapper).handleToggle(true)
      await wrapper.setProps({ modelValue: wrapper.emitted('update:modelValue')[1][0] })
      expect(state(wrapper).isEnabled).toBe(true)
      expect(state(wrapper).regexPattern).toBe('')
      expect(state(wrapper).regexErrorMessage).toBe('')
    })

    it('switches the description text with the toggle state', () => {
      expect(state(mount()).description).toBe(
        'Turned off. No regex validation is applied to this field.'
      )
      expect(state(mount({ regexValidationEnabled: true })).description).toBe(
        'Validate the entered value against a regex pattern.'
      )
    })
  })

  describe('pattern picker', () => {
    const presetFor = (key) => commonRegexPatterns.find((p) => p.key === key)

    it('offers every predefined pattern from the acceptance criteria', () => {
      const list = state(mount({ regexValidationEnabled: true })).filteredPatterns
      expect(list).toHaveLength(commonRegexPatterns.length)
      expect(list).toHaveLength(14)
      expect(list[0].key).toBe('phone_number')
    })

    it('populates the regex pattern when a predefined pattern is selected', () => {
      const wrapper = mount({ regexValidationEnabled: true })
      state(wrapper).selectPattern(presetFor('ipv4_address'))
      const emitted = wrapper.emitted('update:modelValue')[0][0]
      expect(emitted.regexPattern).toBe(presetFor('ipv4_address').pattern)
    })

    it('closes the popover and clears the search after selecting', () => {
      const wrapper = mount({ regexValidationEnabled: true })
      const s = state(wrapper)
      const hide = vi.fn()
      s.patternSearch = 'ipv'
      s.selectPattern(presetFor('ipv4_address'), hide)
      expect(hide).toHaveBeenCalled()
      expect(s.patternSearch).toBe('')
    })

    // The mocked email example carries a bare `@`, so its translation throws exactly as
    // vue-i18n does. One such example must not empty the picker or break the search.
    it('survives an example whose translation throws', () => {
      const s = state(mount({ regexValidationEnabled: true }))
      expect(s.filteredPatterns).toHaveLength(commonRegexPatterns.length)
      s.patternSearch = 'ipv4'
      expect(s.filteredPatterns.map((p) => p.key)).toEqual(['ipv4_address'])
    })

    // Closing the picker with a term still typed would leave the list filtered the next
    // time it opens. `@hide` covers a click-outside; the trigger link resets separately
    // because its own `toggle` is programmatic and MPopover emits nothing for those.
    it('clears the search when the picker closes', () => {
      const s = state(mount({ regexValidationEnabled: true }))
      s.patternSearch = 'ipv4'
      expect(s.filteredPatterns).toHaveLength(1)
      s.resetSearch()
      expect(s.patternSearch).toBe('')
      expect(s.filteredPatterns).toHaveLength(commonRegexPatterns.length)
    })

    it('filters the list by name, example or raw pattern', () => {
      const wrapper = mount({ regexValidationEnabled: true })
      const s = state(wrapper)

      s.patternSearch = 'ipv4'
      expect(s.filteredPatterns.map((p) => p.key)).toEqual(['ipv4_address'])

      // translated example text
      s.patternSearch = '00:1A:2B'
      expect(s.filteredPatterns.map((p) => p.key)).toEqual(['mac_address'])

      // raw pattern fragment
      s.patternSearch = '[A-Fa-f0-9]{6}'
      expect(s.filteredPatterns.map((p) => p.key)).toEqual(['hexadecimal_value'])
    })

    it('ignores surrounding whitespace and case when filtering', () => {
      const s = state(mount({ regexValidationEnabled: true }))
      s.patternSearch = '   IPV4   '
      expect(s.filteredPatterns.map((p) => p.key)).toEqual(['ipv4_address'])
    })

    it('returns an empty list when nothing matches, so the custom-regex hint shows', () => {
      const s = state(mount({ regexValidationEnabled: true }))
      s.patternSearch = 'zzzz-no-such-pattern'
      expect(s.filteredPatterns).toEqual([])
    })

    // The list highlights the active preset with `p.pattern === regexPattern`, so that
    // equality is the contract worth asserting.
    it('reflects the matching preset for an already-configured pattern', () => {
      const numericOnly = commonRegexPatterns.find((p) => p.key === 'numeric_only')
      const s = state(mount({ regexValidationEnabled: true, regexPattern: numericOnly.pattern }))
      expect(s.regexPattern).toBe(numericOnly.pattern)
    })

    it('shows no preset selected for a hand-written pattern', () => {
      const s = state(mount({ regexValidationEnabled: true, regexPattern: EMPLOYEE_PATTERN }))
      expect(commonRegexPatterns.some((p) => p.pattern === s.regexPattern)).toBe(false)
    })

    it('emits the edited pattern so the admin can modify a preset', () => {
      const wrapper = mount({ regexValidationEnabled: true, regexPattern: '^[0-9]+$' })
      state(wrapper).regexPattern = '^[0-9]{4}$'
      expect(wrapper.emitted('update:modelValue')[0][0].regexPattern).toBe('^[0-9]{4}$')
    })

    it('requires a compilable, safe pattern once validation is enabled', () => {
      expect(state(mount({ regexValidationEnabled: true })).patternValidationRules).toEqual({
        required: true,
        compilable_regex: true,
        safe_regex: true,
      })
    })
  })

  describe('error message', () => {
    it('emits the configured message', () => {
      const wrapper = mount({ regexValidationEnabled: true })
      state(wrapper).regexErrorMessage = 'Use EMP-12345.'
      expect(wrapper.emitted('update:modelValue')[0][0].regexErrorMessage).toBe('Use EMP-12345.')
    })

    it('reads back as an empty string when unset', () => {
      expect(state(mount({ regexValidationEnabled: true })).regexErrorMessage).toBe('')
    })
  })

  describe('test validation', () => {
    it('reports a pass for a matching sample value', () => {
      const wrapper = mount({ regexValidationEnabled: true, regexPattern: EMPLOYEE_PATTERN })
      const s = state(wrapper)
      s.sampleValue = 'EMP-12345'
      s.runTest()
      expect(s.testResult).toEqual({ passed: true, message: 'validation_passed' })
    })

    // The verdict never repeats the configured error message: that text belongs against the
    // field the end user is filling, not against the admin's own test run.
    it('reports a plain failure rather than the configured error message', () => {
      const wrapper = mount({
        regexValidationEnabled: true,
        regexPattern: EMPLOYEE_PATTERN,
        regexErrorMessage: 'Enter an employee ID.',
      })
      const s = state(wrapper)
      s.sampleValue = 'nope'
      s.runTest()
      expect(s.testResult).toEqual({ passed: false, message: 'validation_failed' })
    })

    it('reports an uncompilable pattern instead of throwing', () => {
      const wrapper = mount({ regexValidationEnabled: true, regexPattern: '[invalid' })
      const s = state(wrapper)
      s.sampleValue = 'anything'
      expect(() => s.runTest()).not.toThrow()
      expect(s.testResult).toEqual({ passed: false, message: 'validation_failed' })
    })

    it('reports a missing pattern', () => {
      const wrapper = mount({ regexValidationEnabled: true })
      state(wrapper).runTest()
      expect(state(wrapper).testResult).toEqual({
        passed: false,
        message: 'validation_failed',
      })
    })

    it('refuses to test a sample longer than the cap instead of running the regex', () => {
      const wrapper = mount({ regexValidationEnabled: true, regexPattern: '^[0-9]+$' })
      const s = state(wrapper)
      s.sampleValue = '1'.repeat(MAX_REGEX_TESTED_LENGTH + 1)
      s.runTest()
      expect(s.testResult).toEqual({
        passed: false,
        message: 'validation_failed',
      })
    })

    it('still tests a sample exactly at the cap', () => {
      const wrapper = mount({ regexValidationEnabled: true, regexPattern: '^[0-9]+$' })
      const s = state(wrapper)
      s.sampleValue = '1'.repeat(MAX_REGEX_TESTED_LENGTH)
      s.runTest()
      expect(s.testResult.passed).toBe(true)
    })
    it('never modifies the field configuration (ACF_002 §5)', () => {
      const wrapper = mount({ regexValidationEnabled: true, regexPattern: '^[0-9]+$' })
      const s = state(wrapper)
      s.sampleValue = '123'
      s.runTest()
      s.sampleValue = 'abc'
      s.runTest()
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    })

    it('clears the verdict and sample value when the panel is closed', () => {
      const wrapper = mount({ regexValidationEnabled: true, regexPattern: '^[0-9]+$' })
      const s = state(wrapper)
      s.showTestPanel = true
      s.sampleValue = '123'
      s.runTest()
      s.closeTest()
      expect(s.showTestPanel).toBe(false)
      expect(s.sampleValue).toBe('')
      expect(s.testResult).toBeNull()
    })

    it('clears a stale verdict when the pattern is edited', () => {
      const wrapper = mount({ regexValidationEnabled: true, regexPattern: '^[0-9]+$' })
      const s = state(wrapper)
      s.sampleValue = '123'
      s.runTest()
      expect(s.testResult.passed).toBe(true)
      s.regexPattern = '^[a-z]+$'
      expect(s.testResult).toBeNull()
    })
  })

  // A catastrophic pattern is refused rather than warned about: the admin who saves one is
  // not who pays for it, and there is no value length at which it is merely slow.
  describe('backtracking block', () => {
    it('asks the pattern field to reject an unsafe pattern', () => {
      const s = state(mount({ regexValidationEnabled: true, regexPattern: '^(a+)+$' }))
      expect(s.patternValidationRules).toEqual({
        required: true,
        compilable_regex: true,
        safe_regex: true,
      })
    })

    it('reports the same rules whatever the pattern, leaving the verdict to the rule', () => {
      commonRegexPatterns.forEach((preset) => {
        const s = state(mount({ regexValidationEnabled: true, regexPattern: preset.pattern }))
        expect(s.patternValidationRules.safe_regex, preset.key).toBe(true)
      })
    })

    it('no longer renders a separate advisory, so one problem is reported once', () => {
      const wrapper = mount({ regexValidationEnabled: true, regexPattern: '^(a+)+$' })
      expect(wrapper.find('[data-testid="regex-redos-warning"]').exists()).toBe(false)
    })

    // Running it would freeze the admin's own tab, so the panel refuses instead.
    it('refuses to test a pattern that predates the block', () => {
      const s = state(mount({ regexValidationEnabled: true, regexPattern: '^(a|a)*$' }))
      s.showTestPanel = true
      s.sampleValue = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
      const startedAt = Date.now()
      s.runTest()
      expect(Date.now() - startedAt).toBeLessThan(2000)
      expect(s.testResult).toEqual({ passed: false, message: 'validation_failed' })
    })
  })
})
