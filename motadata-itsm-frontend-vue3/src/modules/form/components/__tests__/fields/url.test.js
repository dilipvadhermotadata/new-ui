/**
 * Test type: Component
 * Covers: url.vue — the URL custom field's scheme auto-completion, the "Saved as" hint
 * and the clickable hyperlink on record details (ACF_001 §2.2).
 */
import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))

const mockField = {
  id: 21,
  title: 'Reference Link',
  inputType: 'url',
  type: 'url',
  attributes: {},
  required: false,
  maxLength: 0,
  minLength: 0,
}

vi.mock('../../../composables/useFormField', async () => {
  const { ref, computed } = await import('vue')
  // Stands in for the form's model, so a test can assert what would actually be stored.
  const model = ref('')
  return {
    __model: model,
    useFormFieldEmits: ['description-blur', 'subject-blur', 'name-blur'],
    useFormField: vi.fn((props) => ({
      FieldContainer: { name: 'FieldContainer', template: '<div><slot/></div>' },
      field: computed(() => props.field || mockField),
      sectionId: ref(undefined),
      containerAttrs: computed(() => ({})),
      containerListeners: computed(() => ({})),
      listeners: computed(() => ({})),
      attrs: {},
      mode: computed(() => props.mode || 'consumer'),
      currentValue: computed({
        get: () => model.value,
        set: (v) => {
          model.value = v
        },
      }),
      isDisable: computed(() => false),
      isMandatory: computed(() => false),
      isPortalLogin: computed(() => false),
    })),
    useFormFieldProps: {
      field: { type: Object, required: true },
      mode: { type: String, required: true },
      moduleName: { type: String, default: undefined },
      disabled: { type: Boolean, default: false },
      modelValue: { default: undefined },
      value: { default: undefined },
      sectionId: { type: String, default: undefined },
      applyFormRules: { default: false },
      fieldRulesState: { default: () => ({}) },
      readOnly: { type: Boolean, default: false },
      useDefaultValue: { type: Boolean, default: false },
      hideAction: { type: Boolean, default: false },
      visibleContactNo: { default: () => ({}) },
    },
  }
})

import { shallowMount } from '@vue/test-utils'
import { __model } from '../../../composables/useFormField'
import UrlField from '../../fields/url.vue'

const defaultProps = { field: mockField, mode: 'consumer' }

const setupState = (wrapper) => wrapper.vm.$.setupState
const unwrap = (v) => (v && typeof v === 'object' && 'value' in v ? v.value : v)

describe('UrlField', () => {
  beforeEach(() => {
    __model.value = ''
  })

  it('renders without errors', () => {
    expect(shallowMount(UrlField, { props: defaultProps }).exists()).toBe(true)
  })

  it('renders in disabled and builder modes', () => {
    expect(shallowMount(UrlField, { props: { ...defaultProps, disabled: true } }).exists()).toBe(
      true
    )
    expect(shallowMount(UrlField, { props: { ...defaultProps, mode: 'builder' } }).exists()).toBe(
      true
    )
  })

  it('stores the scheme-completed URL while the input keeps what was typed', async () => {
    const wrapper = shallowMount(UrlField, { props: defaultProps })
    setupState(wrapper).handleUpdate('google.com')
    expect(__model.value).toBe('https://google.com')
    expect(unwrap(setupState(wrapper).typedValue)).toBe('google.com')
  })

  it('leaves an already-schemed URL exactly as entered', () => {
    const wrapper = shallowMount(UrlField, { props: defaultProps })
    setupState(wrapper).handleUpdate('http://google.com')
    expect(__model.value).toBe('http://google.com')
    expect(unwrap(setupState(wrapper).openTarget)).toBe('http://google.com')
  })

  it('echoes what will be stored, whether or not it had to change it', () => {
    const wrapper = shallowMount(UrlField, { props: defaultProps })
    setupState(wrapper).handleUpdate('google.com')
    expect(unwrap(setupState(wrapper).openTarget)).toBe('https://google.com')

    // Unchanged values echo too — the line is the only way to open the address.
    setupState(wrapper).handleUpdate('https://google.com')
    expect(unwrap(setupState(wrapper).openTarget)).toBe('https://google.com')

    setupState(wrapper).handleUpdate('')
    expect(unwrap(setupState(wrapper).openTarget)).toBe('')
  })

  it('keeps the path, query and hash on the value it stores', () => {
    const wrapper = shallowMount(UrlField, { props: defaultProps })
    setupState(wrapper).handleUpdate('google.com/a/b?q=1#top')
    expect(__model.value).toBe('https://google.com/a/b?q=1#top')
    // The raw string stays editable — nothing is rewritten under the cursor.
    expect(unwrap(setupState(wrapper).typedValue)).toBe('google.com/a/b?q=1#top')
  })

  it('waits for blur before validating, and asks the browser for a URL keyboard', () => {
    const wrapper = shallowMount(UrlField, { props: defaultProps })
    const item = wrapper.findAllComponents({ name: 'FlotoFormItem' }).at(-1)
    // 'aggressive' would turn the field red at character three, while the URL is merely unfinished.
    expect(item.attributes('mode')).toBe('lazy')
    expect(item.attributes('inputmode')).toBe('url')
    expect(item.attributes('autocapitalize')).toBe('off')
    expect(item.attributes('autocorrect')).toBe('off')
    expect(item.attributes('spellcheck')).toBe('false')
  })

  it('marks itself as a URL field and makes the echoed address the link', async () => {
    // The global stub renders only the default slot, so the prefix and after-input slots
    // that carry this UI are reopened here.
    const wrapper = shallowMount(UrlField, {
      props: defaultProps,
      global: {
        stubs: {
          FlotoFormItem: {
            name: 'FlotoFormItem',
            template: '<div><slot name="prefix" /><slot /><slot name="after-input" /></div>',
          },
        },
      },
    })
    setupState(wrapper).handleUpdate('acme.com')
    await wrapper.vm.$nextTick()

    // The glyph is what tells a user this text box is not a text box.
    expect(wrapper.find('[name="link"]').exists()).toBe(true)

    const status = wrapper.find('[role="status"]')
    // `t` is the identity here, so the hint asserts on its key rather than its wording.
    expect(status.text()).toContain('url_saving_as_hint https://acme.com')

    const link = status.find('a[target="_blank"]')
    expect(link.exists()).toBe(true)
    expect(link.attributes('href')).toBe('https://acme.com')
    expect(link.attributes('rel')).toBe('noopener noreferrer')
    // The address is the link text, so what is confirmed and what opens are the same string.
    expect(link.text()).toBe('https://acme.com')
    expect(wrapper.find('[name="external-link"]').exists()).toBe(false)
  })

  it('never linkifies a scheme that could execute', () => {
    const wrapper = shallowMount(UrlField, { props: defaultProps })
    expect(unwrap(setupState(wrapper).openTarget)).toBe('')

    // Validation runs on blur, so this value reaches the template before it is reported.
    setupState(wrapper).handleUpdate('javascript:alert(1)')
    expect(unwrap(setupState(wrapper).openTarget)).toBe('')

    setupState(wrapper).handleUpdate('acme.com')
    expect(unwrap(setupState(wrapper).openTarget)).toBe('https://acme.com')
  })

  it('links to the normalized URL so a scheme-less value is still clickable', () => {
    const wrapper = shallowMount(UrlField, { props: defaultProps })
    setupState(wrapper).handleUpdate('google.com')
    expect(unwrap(setupState(wrapper).storedValue)).toBe('https://google.com')
  })

  it('shows the value on record details as a hyperlink that opens in a new tab', async () => {
    __model.value = 'https://google.com'
    const wrapper = shallowMount(UrlField, {
      props: { ...defaultProps, disabled: true },
      global: {
        stubs: {
          FlotoFormItem: { name: 'FlotoFormItem', template: '<div><slot /></div>' },
        },
      },
    })
    await wrapper.vm.$nextTick()

    const link = wrapper.find('a')
    expect(link.exists()).toBe(true)
    expect(link.attributes('href')).toBe('https://google.com')
    expect(link.attributes('target')).toBe('_blank')
    expect(link.attributes('rel')).toBe('noopener noreferrer')
    expect(link.text()).toBe('https://google.com')
  })

  // An empty href resolves to the page the field is on, so a stored value that cannot safely
  // become one stays text rather than a link that silently reloads the record.
  it('shows a non-http stored value as plain text rather than an empty link', async () => {
    __model.value = 'javascript:alert(1)'
    const wrapper = shallowMount(UrlField, {
      props: { ...defaultProps, disabled: true },
      global: {
        stubs: {
          FlotoFormItem: { name: 'FlotoFormItem', template: '<div><slot /></div>' },
        },
      },
    })
    await wrapper.vm.$nextTick()

    expect(wrapper.find('a').exists()).toBe(false)
    expect(wrapper.text()).toContain('javascript:alert(1)')
  })

  it('applies the URL rule and mirrors the required flag', () => {
    const wrapper = shallowMount(UrlField, { props: defaultProps })
    expect(unwrap(setupState(wrapper).validationsRules)).toMatchObject({
      required: false,
      custom_field_url: true,
    })

    const required = shallowMount(UrlField, {
      props: { ...defaultProps, field: { ...mockField, required: true } },
    })
    expect(unwrap(setupState(required).validationsRules).required).toBe(true)
  })

  it('adds length rules only when they are configured', () => {
    const wrapper = shallowMount(UrlField, {
      props: { ...defaultProps, field: { ...mockField, minLength: 5, maxLength: 100 } },
    })
    const rules = unwrap(setupState(wrapper).validationsRules)
    expect(rules.min).toBe(5)
    expect(rules.max).toBe(100)

    const plain = unwrap(
      setupState(shallowMount(UrlField, { props: defaultProps })).validationsRules
    )
    expect(plain).not.toHaveProperty('min')
    expect(plain).not.toHaveProperty('max')
  })
})
