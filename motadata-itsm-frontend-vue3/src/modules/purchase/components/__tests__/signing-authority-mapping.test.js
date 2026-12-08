import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: { id: '5' }, query: {}, meta: {}, name: 'purchase.view' }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n) => ({ name: n ? `${m}.${n}` : m })),
    getRoute: vi.fn((n) => ({ name: n })),
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    purchaseLoading: false,
    isPortalLogin: { value: false },
    isRtl: false,
    user: { value: { id: 1 } },
  }),
}))

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: { value: [] }, preferences: { value: {} } }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ preferences: { value: {} } }),
}))

vi.mock('@/components/multiple-form-item.vue', () => ({
  default: {
    name: 'MultipleFormItems',
    template: '<div><slot name="add-item" :add="() => {}" /></div>',
    props: [
      'modelValue',
      'buttonSize',
      'showIcon',
      'asTable',
      'maxItems',
      'disabled',
      'addBtnText',
    ],
    emits: ['update:modelValue'],
  },
}))

import SigningAuthorityMapping from '../signing-authority-mapping.vue'

describe('SigningAuthorityMapping', () => {
  const defaultProps = {
    moduleName: 'purchase',
    modelValue: [
      { guid: 'g1', signingPlace: 'City A', signingAuthority: 'Manager A' },
      { guid: 'g2', signingPlace: 'City B', signingAuthority: 'Manager B' },
    ],
    disabled: false,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (props = {}) => {
    return shallowMount(SigningAuthorityMapping, {
      props: { ...defaultProps, ...props },
      global: {
        stubs: {
          // Override the global renderStubDefaultSlot behavior for MultipleFormItems
          // by providing a stub that doesn't render slots that need scoped item
          MultipleFormItems: {
            name: 'MultipleFormItems',
            template: '<div />',
            props: [
              'modelValue',
              'buttonSize',
              'showIcon',
              'asTable',
              'maxItems',
              'disabled',
              'addBtnText',
            ],
            emits: ['update:modelValue'],
          },
        },
      },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('receives modelValue prop as array', () => {
    const wrapper = mountComponent()
    expect(Array.isArray(wrapper.vm.$props.modelValue)).toBe(true)
    expect(wrapper.vm.$props.modelValue).toHaveLength(2)
  })

  it('defaults modelValue to empty array when not provided', () => {
    const wrapper = mountComponent({ modelValue: undefined })
    expect(wrapper.vm.signingAuthorityMapping).toEqual([])
  })

  it('signingAuthorityMapping computed getter returns modelValue', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.signingAuthorityMapping).toEqual(defaultProps.modelValue)
  })

  it('signingAuthorityMapping computed setter emits update:modelValue', async () => {
    const wrapper = mountComponent()
    const newValue = [{ guid: 'g3', signingPlace: 'City C', signingAuthority: 'Manager C' }]
    wrapper.vm.signingAuthorityMapping = newValue
    await nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(newValue)
  })

  it('emits empty array when setter receives null/undefined', async () => {
    const wrapper = mountComponent()
    wrapper.vm.signingAuthorityMapping = null
    await nextTick()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual([])
  })

  it('disabled prop is correctly passed', () => {
    const wrapper = mountComponent({ disabled: true })
    expect(wrapper.vm.$props.disabled).toBe(true)
  })

  it('moduleName prop is correctly passed', () => {
    const wrapper = mountComponent({ moduleName: 'purchase' })
    expect(wrapper.vm.$props.moduleName).toBe('purchase')
  })

  it('renders with empty modelValue', () => {
    const wrapper = mountComponent({ modelValue: [] })
    expect(wrapper.exists()).toBe(true)
  })
})

// The stub above renders no slots, so the scoped-slot template (add-item + default)
// never executes. These stubs render both named slots with real scoped props.
describe('SigningAuthorityMapping — scoped slot template', () => {
  const slotStubs = {
    MultipleFormItems: {
      name: 'MultipleFormItems',
      props: {
        modelValue: { type: Array, default: () => [] },
        buttonSize: { type: String, default: undefined },
        showIcon: { type: Boolean, default: true },
        asTable: { type: Boolean, default: false },
        maxItems: { type: Number, default: undefined },
        disabled: { type: Boolean, default: false },
        addBtnText: { type: String, default: undefined },
      },
      emits: ['update:modelValue'],
      setup(props, { emit }) {
        const add = () =>
          emit('update:modelValue', [
            ...(props.modelValue || []),
            { guid: 'g-new', signingPlace: '', signingAuthority: '' },
          ])
        const remove = (index) =>
          emit(
            'update:modelValue',
            (props.modelValue || []).filter((_, i) => i !== index)
          )
        return { add, remove }
      },
      template: `<div>
        <slot name="add-item" :add="add" />
        <slot
          v-for="(item, i) in (modelValue || [])"
          :key="item.guid"
          :item="item"
          :remove="() => remove(i)"
        />
      </div>`,
    },
    FlotoAnchorLink: {
      name: 'FlotoAnchorLink',
      template: '<a class="anchor-link"><slot /></a>',
    },
    FlotoFormItem: {
      name: 'FlotoFormItem',
      props: ['modelValue', 'label', 'placeholder', 'vid', 'disabled'],
      emits: ['update:modelValue'],
      template: '<div class="form-item"><slot /></div>',
    },
    FlotoFormItemReadOnly: {
      name: 'FlotoFormItemReadOnly',
      props: ['value', 'label'],
      template: '<div class="read-only"><slot /></div>',
    },
    MTooltip: {
      name: 'MTooltip',
      template: '<div class="tooltip"><slot name="trigger" /><slot /></div>',
    },
    MIcon: { name: 'MIcon', props: ['name'], template: '<i :data-name="name" />' },
    MRow: { name: 'MRow', template: '<div><slot /></div>' },
    MCol: { name: 'MCol', template: '<div><slot /></div>' },
  }

  const mountWithSlots = (props = {}) =>
    shallowMount(SigningAuthorityMapping, {
      props: {
        moduleName: 'purchase',
        disabled: false,
        modelValue: [
          { guid: 'g1', signingPlace: 'City A', signingAuthority: 'Manager A' },
          { guid: 'g2', signingPlace: 'City B', signingAuthority: 'Manager B' },
        ],
        ...props,
      },
      global: { stubs: slotStubs },
    })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the add-item slot with the add_signing_authority label and plus-circle icon', () => {
    const wrapper = mountWithSlots()
    const anchor = wrapper.findComponent({ name: 'FlotoAnchorLink' })
    expect(anchor.exists()).toBe(true)
    expect(anchor.attributes('aria-label')).toBe('add_signing_authority')
    expect(anchor.text()).toContain('add_signing_authority')
    expect(anchor.find('[data-name="plus-circle"]').exists()).toBe(true)
  })

  it('emits update:modelValue with an appended row when the add-item anchor is clicked', async () => {
    const wrapper = mountWithSlots()
    await wrapper.findComponent({ name: 'FlotoAnchorLink' }).trigger('click')
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toHaveLength(1)
    expect(emitted[0][0]).toHaveLength(3)
    expect(emitted[0][0][2]).toEqual({
      guid: 'g-new',
      signingPlace: '',
      signingAuthority: '',
    })
  })

  it('renders one editable row per item with place and signing_authority fields', () => {
    const wrapper = mountWithSlots()
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    // 1 outer wrapper FlotoFormItem + 2 fields per row * 2 rows
    const vids = items.map((c) => c.props('vid')).filter(Boolean)
    expect(vids).toEqual(['g1-key', 'g1-value', 'g2-key', 'g2-value'])
    expect(wrapper.findAllComponents({ name: 'FlotoFormItemReadOnly' })).toHaveLength(0)
  })

  it('binds place and signing_authority labels from tc', () => {
    const wrapper = mountWithSlots()
    const placeField = wrapper
      .findAllComponents({ name: 'FlotoFormItem' })
      .find((c) => c.props('vid') === 'g1-key')
    const authorityField = wrapper
      .findAllComponents({ name: 'FlotoFormItem' })
      .find((c) => c.props('vid') === 'g1-value')
    expect(placeField.props('label')).toBe('place')
    expect(placeField.props('placeholder')).toBe('place')
    expect(authorityField.props('label')).toBe('signing_authority')
    expect(authorityField.props('placeholder')).toBe('signing_authority')
  })

  it('writes back to item.signingPlace when the place field emits update:modelValue', async () => {
    const modelValue = [
      { guid: 'g1', signingPlace: 'City A', signingAuthority: 'Manager A' },
      { guid: 'g2', signingPlace: 'City B', signingAuthority: 'Manager B' },
    ]
    const wrapper = mountWithSlots({ modelValue })
    const placeField = wrapper
      .findAllComponents({ name: 'FlotoFormItem' })
      .find((c) => c.props('vid') === 'g1-key')
    await placeField.vm.$emit('update:modelValue', 'City Z')
    expect(modelValue[0].signingPlace).toBe('City Z')
  })

  it('writes back to item.signingAuthority when the authority field emits update:modelValue', async () => {
    const modelValue = [
      { guid: 'g1', signingPlace: 'City A', signingAuthority: 'Manager A' },
      { guid: 'g2', signingPlace: 'City B', signingAuthority: 'Manager B' },
    ]
    const wrapper = mountWithSlots({ modelValue })
    const authorityField = wrapper
      .findAllComponents({ name: 'FlotoFormItem' })
      .find((c) => c.props('vid') === 'g2-value')
    await authorityField.vm.$emit('update:modelValue', 'Manager Z')
    expect(modelValue[1].signingAuthority).toBe('Manager Z')
  })

  it('shows the remove link with a trash icon and delete tooltip when more than one row exists', () => {
    const wrapper = mountWithSlots()
    const removeLinks = wrapper.findAll('a:not(.anchor-link)')
    expect(removeLinks).toHaveLength(2)
    const tooltip = wrapper.findComponent({ name: 'MTooltip' })
    expect(tooltip.find('[data-name="trash-alt"]').exists()).toBe(true)
    expect(tooltip.text()).toContain('delete')
  })

  it('emits update:modelValue without the removed row when the remove link is clicked', async () => {
    const wrapper = mountWithSlots()
    await wrapper.findAll('a:not(.anchor-link)')[0].trigger('click')
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted[0][0]).toEqual([
      { guid: 'g2', signingPlace: 'City B', signingAuthority: 'Manager B' },
    ])
  })

  it('hides the remove link when only one row exists', () => {
    const wrapper = mountWithSlots({
      modelValue: [{ guid: 'g1', signingPlace: 'City A', signingAuthority: 'Manager A' }],
    })
    expect(wrapper.findAll('a:not(.anchor-link)')).toHaveLength(0)
  })

  it('hides the remove link when disabled even with multiple rows', () => {
    const wrapper = mountWithSlots({ disabled: true })
    expect(wrapper.findAll('a:not(.anchor-link)')).toHaveLength(0)
  })

  it('renders read-only fields instead of form items when disabled', () => {
    const wrapper = mountWithSlots({ disabled: true })
    const readOnly = wrapper.findAllComponents({ name: 'FlotoFormItemReadOnly' })
    expect(readOnly).toHaveLength(4)
    expect(readOnly[0].props('value')).toBe('City A')
    expect(readOnly[0].props('label')).toBe('place')
    expect(readOnly[0].text()).toBe('City A')
    expect(readOnly[1].props('value')).toBe('Manager A')
    expect(readOnly[1].props('label')).toBe('signing_authority')
    expect(readOnly[1].text()).toBe('Manager A')
    expect(wrapper.findAllComponents({ name: 'FlotoFormItem' }).map((c) => c.props('vid'))).toEqual(
      [undefined]
    )
  })

  it('falls back to --- in read-only mode when place or authority is empty', () => {
    const wrapper = mountWithSlots({
      disabled: true,
      modelValue: [{ guid: 'g1', signingPlace: '', signingAuthority: '' }],
    })
    const readOnly = wrapper.findAllComponents({ name: 'FlotoFormItemReadOnly' })
    expect(readOnly).toHaveLength(2)
    expect(readOnly[0].text()).toBe('---')
    expect(readOnly[1].text()).toBe('---')
  })

  it('passes disabled and max-items configuration through to MultipleFormItems', () => {
    const wrapper = mountWithSlots({ disabled: true })
    const mfi = wrapper.findComponent({ name: 'MultipleFormItems' })
    expect(mfi.props('disabled')).toBe(true)
    expect(mfi.props('maxItems')).toBe(5)
    expect(mfi.props('showIcon')).toBe(false)
    expect(mfi.props('buttonSize')).toBe('small')
    expect(mfi.props('asTable')).toBe(true)
    expect(mfi.props('addBtnText')).toBe('add_signing_authority')
  })

  it('getter falls back to an empty array when modelValue is explicitly null', () => {
    const wrapper = mountWithSlots({ modelValue: null })
    expect(wrapper.vm.signingAuthorityMapping).toEqual([])
    expect(wrapper.findComponent({ name: 'MultipleFormItems' }).props('modelValue')).toEqual([])
  })
})
