import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

import EmailFilterRulesFields from '../email-filter-rules-fields.vue'

// Declares the props the component binds, so they can be read back with .props().
const FlotoTagsInputStub = {
  name: 'FlotoTagsInput',
  props: ['modelValue', 'type', 'title', 'variant', 'compact', 'excludedValues', 'excludedMessage'],
  emits: ['update:modelValue', 'error'],
  template: '<div class="tags-input" />',
}

// The global stub drops named slots; these render the panel header and expose defaultActiveKey.
const MCollapseStub = {
  name: 'MCollapse',
  props: ['defaultActiveKey'],
  template: '<div class="stub-MCollapse"><slot /></div>',
}
const MCollapsePanelStub = {
  name: 'MCollapsePanel',
  template: '<div class="stub-MCollapsePanel"><slot name="header" /><slot /></div>',
}

const render = (modelValue, props = {}) =>
  mount(EmailFilterRulesFields, {
    props: { modelValue, ...props },
    global: {
      stubs: {
        FlotoTagsInput: FlotoTagsInputStub,
        MCollapse: MCollapseStub,
        MCollapsePanel: MCollapsePanelStub,
      },
    },
  })

const openKeys = (wrapper) =>
  wrapper.findAllComponents(MCollapseStub).map((c) => c.props('defaultActiveKey'))

const fieldIds = (wrapper) => wrapper.findAll('.stub-FlotoFormItem').map((f) => f.attributes('id'))
const input = (wrapper, id) => wrapper.find(`#${id}`).findComponent(FlotoTagsInputStub)
const errorIn = (wrapper, id) => wrapper.find(`#${id}-error`)

describe('EmailFilterRulesFields', () => {
  it('shows an Allow box and an Ignore box with the same types', () => {
    const wrapper = render({}, { showKeywords: true })
    expect(fieldIds(wrapper)).toEqual([
      'allow-emails',
      'allow-domains',
      'ignore-emails',
      'ignore-domains',
      'ignore-keywords',
    ])
  })

  // AC: Subject Keywords are Ignore-only and Incoming-only.
  it('leaves Subject Keywords out without showKeywords', () => {
    const wrapper = render({})
    expect(fieldIds(wrapper)).toEqual([
      'allow-emails',
      'allow-domains',
      'ignore-emails',
      'ignore-domains',
    ])
  })

  it('heads the boxes with Allow and Ignore and their descriptions', () => {
    const wrapper = render({}, { allowDescription: 'allow desc', ignoreDescription: 'ignore desc' })
    expect(wrapper.find('#email-filter-allow-header').text()).toBe('allow')
    expect(wrapper.find('#email-filter-ignore-header').text()).toBe('ignore')
    expect(wrapper.text()).toContain('allow desc')
    expect(wrapper.text()).toContain('ignore desc')
  })

  it('starts both boxes collapsed, even with saved values', () => {
    const wrapper = render(
      { allowDomains: ['x.com'], ignoreKeywords: ['spam'] },
      { showKeywords: true }
    )
    expect(openKeys(wrapper)).toEqual([undefined, undefined])
  })

  it('binds each field to its own list and emits the whole filter on change', () => {
    const modelValue = { allowEmails: ['a@x.com'], ignoreEmails: ['c@x.com'] }
    const wrapper = render(modelValue)
    expect(input(wrapper, 'allow-emails').props('modelValue')).toEqual(['a@x.com'])
    expect(input(wrapper, 'ignore-emails').props('modelValue')).toEqual(['c@x.com'])

    input(wrapper, 'allow-emails').vm.$emit('update:modelValue', ['a@x.com', 'b@x.com'])
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual({
      allowEmails: ['a@x.com', 'b@x.com'],
      ignoreEmails: ['c@x.com'],
    })
  })

  // A value may not sit in both lists of the same type: each field excludes its pair in the other box.
  it('excludes the same type in the other box', () => {
    const wrapper = render(
      {
        allowEmails: ['a@x.com'],
        allowDomains: ['x.com'],
        ignoreEmails: ['c@y.com'],
        ignoreDomains: ['y.com'],
      },
      { showKeywords: true }
    )
    expect(input(wrapper, 'allow-emails').props('excludedValues')).toEqual(['c@y.com'])
    expect(input(wrapper, 'allow-domains').props('excludedValues')).toEqual(['y.com'])
    expect(input(wrapper, 'allow-emails').props('excludedMessage')).toBe(
      'filter_duplicate_value_error'
    )
    expect(input(wrapper, 'ignore-emails').props('excludedValues')).toEqual(['a@x.com'])
    expect(input(wrapper, 'ignore-domains').props('excludedValues')).toEqual(['x.com'])
    expect(input(wrapper, 'ignore-keywords').props('excludedValues')).toBeUndefined()
  })

  // Saved data can already hold a conflict; it is flagged on both fields of the pair.
  it('flags a conflict in saved data on both fields, case-insensitively', () => {
    const wrapper = render({ allowDomains: ['X.com'], ignoreDomains: ['x.com'] })
    expect(errorIn(wrapper, 'allow-domains').text()).toBe('filter_duplicate_value_error')
    expect(errorIn(wrapper, 'ignore-domains').text()).toBe('filter_duplicate_value_error')
    expect(errorIn(wrapper, 'allow-emails').exists()).toBe(false)
  })

  it('does not flag an email that sits inside a domain in the other box', () => {
    const wrapper = render({ allowDomains: ['waghbakri.com'], ignoreEmails: ['cxo@waghbakri.com'] })
    expect(wrapper.find('[id$="-error"]').exists()).toBe(false)
  })

  it('shows a field error from the input below that field only', async () => {
    const wrapper = render({})
    input(wrapper, 'allow-emails').vm.$emit('error', 'invalid email')
    await wrapper.vm.$nextTick()
    expect(errorIn(wrapper, 'allow-emails').text()).toBe('invalid email')
    expect(errorIn(wrapper, 'ignore-emails').exists()).toBe(false)
  })

  // The error shares the hint row; right padding keeps a long message clear of "Press Enter to add".
  it('keeps the error on the hint row without running under the hint', () => {
    const wrapper = render({ allowDomains: ['x.com'], ignoreDomains: ['x.com'] })
    expect(errorIn(wrapper, 'allow-domains').classes()).toEqual(
      expect.arrayContaining(['-mt-3.5', 'pe-36'])
    )
  })

  it('works for a config saved before filters existed (no emailFilter)', () => {
    const wrapper = render(undefined)
    expect(fieldIds(wrapper)).toEqual([
      'allow-emails',
      'allow-domains',
      'ignore-emails',
      'ignore-domains',
    ])
  })
})
