import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/constants', () => ({
  default: { USER: 'user' },
}))

vi.mock('@/utils/value', () => ({
  convertValueForDescription: vi.fn((type, val) => String(val || '')),
}))

vi.mock('@/data/recursive', () => ({
  flattenRecursive: vi.fn((arr) => (Array.isArray(arr) ? arr.flat() : [])),
}))

vi.mock('@/state/msp-config', () => ({
  useMspConfigComputed: () => ({ enableMsp: { value: false } }),
}))

const mockUserFields = vi.fn(() => [
  { id: 10, title: 'Custom Field', inputType: 'text', type: 'text', attributes: {} },
])

vi.mock('@/state/form', () => ({
  useFormStore: () => ({ userFields: mockUserFields }),
}))

vi.mock('@/state/location', () => ({
  useLocationComputed: () => ({
    locationOptions: { value: [{ id: 5, name: 'New York' }] },
  }),
}))

vi.mock('@/components/data-picker/company-picker.vue', () => ({
  default: {
    name: 'CompanyPicker',
    template: '<span />',
    props: ['modelValue', 'disabled', 'textOnly'],
  },
}))

vi.mock('@/modules/form/components/fields/custom-as-system.vue', () => ({
  default: {
    name: 'CustomAsSystemPicker',
    template: '<span />',
    props: ['modelValue', 'disabled'],
  },
}))

import UserProfile from '../user-profile.vue'

const defaultUser = {
  id: 1,
  nameWithArchive: 'John Doe',
  email: 'john@example.com',
  userLogOnName: 'john.doe',
  departmentId: 2,
  locationId: 5,
  blocked: false,
  fieldValueDetails: {},
}

const mountComp = (props = {}) =>
  mount(UserProfile, {
    props: { user: defaultUser, ...props },
  })

describe('UserProfile', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('displays user name', () => {
    const wrapper = mountComp()
    expect(wrapper.text()).toContain('John Doe')
  })

  it('displays user email', () => {
    const wrapper = mountComp()
    expect(wrapper.text()).toContain('john@example.com')
  })

  it('displays blocked status for blocked users', () => {
    const wrapper = mountComp({ user: { ...defaultUser, blocked: true } })
    expect(wrapper.text()).toContain('blocked')
  })

  it('displays unblocked status for unblocked users', () => {
    const wrapper = mountComp()
    expect(wrapper.text()).toContain('unblocked')
  })

  it('customFormFields maps userFields correctly', () => {
    const wrapper = mountComp({
      user: { ...defaultUser, fieldValueDetails: { 10: 'value' } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.customFormFields).toHaveLength(1)
    expect(state.customFormFields[0].id).toBe(10)
    expect(state.customFormFields[0].text).toBe('Custom Field')
  })

  it('customFormFields uses --- for missing field values', () => {
    const wrapper = mountComp({ user: { ...defaultUser, fieldValueDetails: {} } })
    const state = wrapper.vm.$.setupState
    expect(state.customFormFields[0].value).toBe('---')
  })

  it('getDependentFieldValue looks up tree', () => {
    const wrapper = mountComp({
      user: { ...defaultUser, fieldValueDetails: { 10: 99 } },
    })
    const state = wrapper.vm.$.setupState
    const field = { tree: [{ id: 99, name: 'Node 99' }] }
    const result = state.getDependentFieldValue(field, 10)
    expect(result).toBe('Node 99')
  })

  it('getDependentFieldValue returns undefined for missing item', () => {
    const wrapper = mountComp({ user: { ...defaultUser, fieldValueDetails: { 10: 999 } } })
    const state = wrapper.vm.$.setupState
    const field = { tree: [] }
    const result = state.getDependentFieldValue(field, 10)
    expect(result).toBeUndefined()
  })
})
