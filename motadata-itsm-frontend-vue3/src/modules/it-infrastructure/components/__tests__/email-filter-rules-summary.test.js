import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import EmailFilterRulesSummary from '../email-filter-rules-summary.vue'

const render = (emailFilter, showKeywords = false) =>
  mount(EmailFilterRulesSummary, { props: { emailFilter, showKeywords } })

const group = (wrapper, key) => wrapper.find(`#email-filter-summary-${key}`)

// Each row is a stubbed FlotoFormItem: its label falls through as an attribute and the
// values render as stubbed MTags inside it.
const rows = (wrapper, key) =>
  group(wrapper, key)
    .findAll('.stub-FlotoFormItem')
    .map((row) => [row.attributes('label'), row.findAll('.stub-MTag').map((tag) => tag.text())])

describe('EmailFilterRulesSummary', () => {
  it.each([
    ['no emailFilter', undefined],
    ['empty arrays', { allowEmails: [], allowDomains: [], ignoreEmails: [], ignoreDomains: [] }],
    ['a legacy filterType-only payload', { filterType: 'allow', emails: ['a@b.com'] }],
  ])('renders nothing for %s', (_label, emailFilter) => {
    const wrapper = render(emailFilter)
    expect(group(wrapper, 'allow').exists()).toBe(false)
    expect(group(wrapper, 'ignore').exists()).toBe(false)
  })

  it('shows each configured list as tags under its own group', () => {
    const wrapper = render(
      {
        allowEmails: ['ok@good.com', 'boss@good.com'],
        allowDomains: ['good.com'],
        ignoreEmails: ['spam@bad.com'],
        ignoreDomains: [],
        ignoreKeywords: ['out of office'],
      },
      true
    )
    expect(rows(wrapper, 'allow')).toEqual([
      ['email', ['ok@good.com', 'boss@good.com']],
      ['domain', ['good.com']],
    ])
    expect(rows(wrapper, 'ignore')).toEqual([
      ['email', ['spam@bad.com']],
      ['keyword', ['out of office']],
    ])
  })

  it('shows --- for the side with nothing configured', () => {
    const wrapper = render({ ignoreDomains: ['bad.com'] })
    expect(rows(wrapper, 'allow')).toEqual([])
    expect(group(wrapper, 'allow').text()).toContain('---')
    expect(rows(wrapper, 'ignore')).toEqual([['domain', ['bad.com']]])
  })

  // Keywords are Ignore-only and Incoming-only: the outgoing card passes no showKeywords.
  it('leaves keywords out unless showKeywords is set', () => {
    expect(group(render({ ignoreKeywords: ['test'] }), 'ignore').exists()).toBe(false)

    const withAllow = render({ allowEmails: ['a@b.com'], ignoreKeywords: ['test'] })
    expect(rows(withAllow, 'ignore')).toEqual([])
  })
})
