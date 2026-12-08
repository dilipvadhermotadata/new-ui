import { describe, it, expect } from 'vitest'
import incomingFormSrc from '../incoming-email-config-form.vue?raw'
import outgoingFormSrc from '../outgoing-email-config-form.vue?raw'

// Improvement 47490 — Allow/Ignore filter markup.
//
// The form mounts in this suite render to comment nodes (see the form tests), so
// the forms' wiring of EmailFilterRulesFields is pinned on the SFC source. The
// fields themselves are covered by a real mount in email-filter-rules-fields.test.js,
// and the detail cards by email-filter-rules-summary.test.js plus the item tests.
const SOURCES = {
  'incoming-email-config-form.vue': incomingFormSrc,
  'outgoing-email-config-form.vue': outgoingFormSrc,
}

const templateOf = (file) => SOURCES[file].match(/<template>([\s\S]*)<\/template>/)[1]

const filterFieldsTag = (template) => template.match(/<EmailFilterRulesFields[\s\S]*?\/>/)?.[0]

describe('Allow / Ignore filter markup', () => {
  describe('incoming-email-config-form.vue', () => {
    const template = templateOf('incoming-email-config-form.vue')

    it('binds the shared filter fields to emailFilter, with Subject Keywords', () => {
      const tag = filterFieldsTag(template)
      expect(tag).toContain('v-model="formData.emailFilter"')
      expect(tag).toContain('show-keywords')
    })

    it('drops the filter-type radio entirely', () => {
      expect(template).not.toContain('filer-type-radio')
      expect(template).not.toContain('filterTypeOptions')
      expect(template).not.toContain('emailFilter.filterType')
    })
  })

  describe('outgoing-email-config-form.vue', () => {
    const template = templateOf('outgoing-email-config-form.vue')

    // AC-2: Subject Keywords are Ignore-only AND Incoming-only.
    it('binds the shared filter fields to emailFilter, without Subject Keywords', () => {
      const tag = filterFieldsTag(template)
      expect(tag).toContain('v-model="formData.emailFilter"')
      expect(tag).not.toContain('show-keywords')
    })

    it('drops the filter-type radio entirely', () => {
      expect(template).not.toContain('filer-type-radio')
      expect(template).not.toContain('emailFilter.filterType')
    })
  })
})
