import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    PROJECT: 'project',
    TASK: 'task',
    PURCHASE: 'purchase',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET_MOVEMENT: 'asset_movement',
  },
}))

const mockRequestFields = vi.fn(() => [{ id: 'id', name: 'Field1', type: 'text', attributes: {} }])

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: { value: false },
    user: { value: { id: 1 } },
  }),
}))

vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    requestFields: mockRequestFields,
    problemFields: vi.fn(() => []),
    changeFields: vi.fn(() => []),
    assetFields: vi.fn(() => []),
  }),
}))

vi.mock('@data/form', async (importOriginal) => ({
  ...(await importOriginal()),
  getFieldIds: vi.fn((fields) => fields.map((f) => f.id)),
}))

vi.mock('@modules/support-portal/helpers/field-access', () => ({
  getFieldByRequesterAccess: vi.fn((fields) => fields),
}))

vi.mock('@components/form-helper/form-helper-provider.vue', () => ({
  default: {
    name: 'FormHelperProvider',
    props: ['readOnly'],
    template: '<div><slot /></div>',
  },
}))

vi.mock('@components/form-consumer.vue', () => ({
  default: {
    name: 'FormConsumer',
    props: [
      'modelValue',
      'formFields',
      'disabled',
      'avoidDefaultValue',
      'applyFormRules',
      'focusEventBrodcast',
    ],
    emits: ['submit'],
    methods: { submit: () => mockFormSubmit() },
    template:
      '<form @submit.prevent="$emit(\'submit\', modelValue)"><slot name="submit" /><slot name="reset" /></form>',
    // The real FormConsumer exposes its FlotoForm as `formRef`; its validate()
    // REJECTS on invalid (see _base-form.vue), which is what the wrapper maps.
    data() {
      return {
        formRef: { validate: () => mockFormValidate() },
        formValue: { ...(this.modelValue || {}) },
      }
    },
  },
}))
const { mockFormValidate, mockFormSubmit } = vi.hoisted(() => ({
  mockFormValidate: vi.fn(),
  mockFormSubmit: vi.fn(),
}))

import AdditionalInfo from '../additional-info.vue'

const defaultResource = { id: 1, subject: 'Test' }
const updateFn = vi.fn().mockResolvedValue({})

describe('AdditionalInfo', () => {
  it('renders without errors', () => {
    const wrapper = mount(AdditionalInfo, {
      props: {
        moduleName: 'request',
        resource: defaultResource,
        updateFn,
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('formFields calls the correct module fields method', () => {
    const wrapper = mount(AdditionalInfo, {
      props: {
        moduleName: 'request',
        resource: defaultResource,
        updateFn,
      },
    })
    const state = wrapper.vm.$.setupState
    const fields = state.formFields
    expect(mockRequestFields).toHaveBeenCalled()
    expect(fields).toHaveLength(1)
  })

  it('throws if module not found in store', () => {
    expect(() => {
      mount(AdditionalInfo, {
        props: {
          moduleName: 'unknown_module',
          resource: defaultResource,
          updateFn,
        },
      })
    }).toThrow()
  })

  it('updating is false initially', () => {
    const wrapper = mount(AdditionalInfo, {
      props: {
        moduleName: 'request',
        resource: defaultResource,
        updateFn,
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.updating).toBe(false)
  })

  it('handleFormSubmitted calls updateFn with picked data', async () => {
    const wrapper = mount(AdditionalInfo, {
      props: {
        moduleName: 'request',
        resource: defaultResource,
        updateFn,
      },
    })
    const state = wrapper.vm.$.setupState
    await state.handleFormSubmitted({ id: 1, extra: 'value' })
    expect(updateFn).toHaveBeenCalledWith({ id: 1 })
  })

  it('handleFormSubmitted resets updating after success', async () => {
    const wrapper = mount(AdditionalInfo, {
      props: {
        moduleName: 'request',
        resource: defaultResource,
        updateFn,
      },
    })
    const state = wrapper.vm.$.setupState
    await state.handleFormSubmitted({ id: 1 })
    expect(state.updating).toBe(false)
  })
})

describe('AdditionalInfo — validate()', () => {
  const mountIt = () =>
    mount(AdditionalInfo, {
      props: { moduleName: 'request', resource: defaultResource, updateFn },
    })

  it('resolves true when the form validates', async () => {
    mockFormValidate.mockResolvedValueOnce(true)
    expect(await mountIt().vm.validate()).toBe(true)
  })

  it("resolves false — never throws — when FlotoForm's validate() rejects on invalid", async () => {
    mockFormValidate.mockRejectedValueOnce(new Error('invalid'))
    expect(await mountIt().vm.validate()).toBe(false)
  })
})

describe('AdditionalInfo — host-facing API', () => {
  const mountIt = (extra = {}) =>
    mount(AdditionalInfo, {
      props: { moduleName: 'request', resource: defaultResource, updateFn, ...extra },
    })

  it("submit() runs the form's own submit", () => {
    mockFormSubmit.mockClear()
    mountIt().vm.submit()
    expect(mockFormSubmit).toHaveBeenCalledTimes(1)
  })

  it('submit() is a no-op while no form is rendered', () => {
    mockRequestFields.mockReturnValueOnce([])
    mockFormSubmit.mockClear()
    expect(() => mountIt().vm.submit()).not.toThrow()
    expect(mockFormSubmit).not.toHaveBeenCalled()
  })

  it('reports whether there is anything to render, and renders nothing when empty', () => {
    expect(mountIt().vm.hasFields).toBe(true)
    mockRequestFields.mockReturnValueOnce([])
    const empty = mountIt()
    expect(empty.vm.hasFields).toBe(false)
    expect(empty.find('form').exists()).toBe(false)
  })

  it('reports how many leaf fields are visible out of the total while searching', () => {
    mockRequestFields.mockReturnValueOnce([
      { id: 'a', title: 'Alpha', type: 'text', attributes: {} },
      { id: 'b', title: 'Beta', type: 'text', attributes: {} },
    ])
    const w = mountIt({ searchQuery: 'alp' })
    expect(w.vm.visibleFieldCount).toBe(1)
    expect(w.vm.totalFieldCount).toBe(2)
  })
})

describe('AdditionalInfo — searchQuery field filter', () => {
  const SECTIONED = [
    { id: 'a', title: 'Request Namer', type: 'text', attributes: {} },
    {
      id: 's1',
      title: 'Location & Workplace',
      type: 'section',
      attributes: {},
      fields: [
        { id: 'b', title: 'Building', type: 'text', attributes: {} },
        { id: 'c', title: 'Cost Center', type: 'text', attributes: {} },
      ],
    },
  ]

  const mountWithSearch = (searchQuery) => {
    mockRequestFields.mockReturnValueOnce(SECTIONED)
    return mount(AdditionalInfo, {
      props: { moduleName: 'request', resource: defaultResource, updateFn, searchQuery },
    })
  }

  it('passes every field through when the query is blank', () => {
    const s = mountWithSearch('  ').vm.$.setupState
    expect(s.visibleFormFields).toHaveLength(2)
  })

  it('keeps only matching loose fields', () => {
    const s = mountWithSearch('namer').vm.$.setupState
    expect(s.visibleFormFields.map((f) => f.id)).toEqual(['a'])
  })

  it('narrows a section to its matching children rather than dropping it', () => {
    const s = mountWithSearch('building').vm.$.setupState
    expect(s.visibleFormFields).toHaveLength(1)
    expect(s.visibleFormFields[0].fields.map((f) => f.id)).toEqual(['b'])
  })

  it('keeps a whole section when the section name itself matches', () => {
    const s = mountWithSearch('workplace').vm.$.setupState
    expect(s.visibleFormFields[0].fields).toHaveLength(2)
  })

  it('leaves formFields whole so submit still picks unmatched fields', () => {
    const s = mountWithSearch('building').vm.$.setupState
    expect(s.formFields).toHaveLength(2)
  })

  it('counts fields inside sections, not the section itself', () => {
    const wrapper = mountWithSearch('')
    expect(wrapper.vm.totalFieldCount).toBe(3)
  })
})

// The detail page's details card is disabled whenever form rules exist; on-load
// scripts must still run there (read-only) to relabel options for the viewer.
describe('AdditionalInfo — read-only form-rule scripts', () => {
  const findProvider = (props) =>
    mount(AdditionalInfo, {
      props: { moduleName: 'request', resource: defaultResource, updateFn, ...props },
    }).findComponent({ name: 'FormHelperProvider' })

  it('wraps a disabled rule-driven form in a read-only script helper', () => {
    const provider = findProvider({ disabled: true, isFormRulesAvailable: true })
    expect(provider.exists()).toBe(true)
    expect(provider.props('readOnly')).toBe(true)
  })

  it('adds no helper to a disabled form without form rules', () => {
    expect(findProvider({ disabled: true }).exists()).toBe(false)
  })

  it('adds no helper to an editable form just because rules exist', () => {
    expect(findProvider({ isFormRulesAvailable: true }).exists()).toBe(false)
  })

  it('keeps an explicitly requested helper writable on an editable form', () => {
    const provider = findProvider({ useFormHelpterProvider: true, isFormRulesAvailable: true })
    expect(provider.exists()).toBe(true)
    expect(provider.props('readOnly')).toBeFalsy()
  })
})

describe('AdditionalInfo - additional-info-expandable', () => {
  let AdditionalInfoExpandable

  beforeEach(async () => {
    vi.mock('@/utils/emitter', () => ({
      default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
    }))

    vi.mock('@/state/form', () => ({
      useFormStore: () => ({
        getFields: vi.fn((moduleName, options) => {
          if (moduleName === 'request') {
            return [{ id: 1, name: 'Field1', useOnPortal: true, attributes: {} }]
          }
          if (moduleName === 'unknown') return null
          return []
        }),
      }),
    }))

    AdditionalInfoExpandable = (await import('../additional-info-expandable.vue')).default
  })

  it('renders without errors', () => {
    const wrapper = mount(AdditionalInfoExpandable, {
      props: { moduleName: 'request' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('additionalInfoDisabled is false when not disabled and no formRules', () => {
    const wrapper = mount(AdditionalInfoExpandable, {
      props: { moduleName: 'request', disabled: false, isFormRulesAvailable: false },
    })
    const state = wrapper.vm.$.setupState
    expect(state.additionalInfoDisabled).toBe(false)
  })

  it('additionalInfoDisabled is true when disabled prop is true for non-request', () => {
    const wrapper = mount(AdditionalInfoExpandable, {
      props: { moduleName: 'problem', disabled: true },
    })
    const state = wrapper.vm.$.setupState
    expect(state.additionalInfoDisabled).toBe(true)
  })

  it('giveExternalUpdateOptoin is true when not disabled and formRulesAvailable', () => {
    const wrapper = mount(AdditionalInfoExpandable, {
      props: { moduleName: 'request', disabled: false, isFormRulesAvailable: true },
    })
    const state = wrapper.vm.$.setupState
    expect(state.giveExternalUpdateOptoin).toBe(true)
  })

  it('giveExternalUpdateOptoin is false when disabled', () => {
    const wrapper = mount(AdditionalInfoExpandable, {
      props: { moduleName: 'request', disabled: true, isFormRulesAvailable: true },
    })
    const state = wrapper.vm.$.setupState
    expect(state.giveExternalUpdateOptoin).toBe(false)
  })

  it('handleEditCustomField emits edit-additional-info when not disabled', () => {
    const wrapper = mount(AdditionalInfoExpandable, {
      props: { moduleName: 'request', disabled: false },
    })
    const state = wrapper.vm.$.setupState
    state.handleEditCustomField()
    expect(wrapper.emitted('edit-additional-info')).toBeTruthy()
  })

  it('handleEditCustomField does not emit when disabled', () => {
    const wrapper = mount(AdditionalInfoExpandable, {
      props: { moduleName: 'request', disabled: true },
    })
    const state = wrapper.vm.$.setupState
    state.handleEditCustomField()
    expect(wrapper.emitted('edit-additional-info')).toBeFalsy()
  })

  describe('dirty', () => {
    const mountWithField = () => {
      mockRequestFields.mockReturnValue([{ id: 11, name: 'Cost', type: 'text', attributes: {} }])
      return mount(AdditionalInfo, {
        props: { moduleName: 'request', resource: { id: 1, 11: 'a' }, updateFn },
      })
    }
    const restore = () =>
      mockRequestFields.mockReturnValue([
        { id: 'id', name: 'Field1', type: 'text', attributes: {} },
      ])

    it('is clean while the form still matches the record', () => {
      const wrapper = mountWithField()
      expect(wrapper.vm.dirty).toBe(false)
      restore()
    })

    it('turns dirty once a field value changes', async () => {
      const wrapper = mountWithField()
      wrapper.findComponent({ name: 'FormConsumer' }).vm.formValue[11] = 'b'
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.dirty).toBe(true)
      restore()
    })
  })
})
