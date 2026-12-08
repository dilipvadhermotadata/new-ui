import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { shallowMount, flushPromises } from '@vue/test-utils'

const mockInitFormStores = vi.fn().mockResolvedValue({})
const projectFieldsFn = vi.fn(() => [
  { paramName: 'name', inputType: 'text', id: 'name' },
  { paramName: 'description', inputType: 'textarea', id: 'description' },
  { paramName: 'template', inputType: 'dropdown', id: 'template' },
  { paramName: 'end_date', inputType: 'date', id: 'end_date' },
])
const projectPortalEditableFieldsFn = vi.fn(() => [
  { paramName: 'name', inputType: 'text', id: 'name' },
])
const projectLoadingRef = ref(false)

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    projectFields: projectFieldsFn,
    projectLoading: projectLoadingRef,
    projectPortalEditableFields: projectPortalEditableFieldsFn,
  }),
}))

const isPortalLoginRef = ref(false)
const userRef = ref({ id: 1 })
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: isPortalLoginRef,
    user: userRef,
  }),
}))
vi.mock('@/composables/useInitFormStores', () => ({
  useInitFormStores: () => mockInitFormStores,
}))

const mockFlattenFields = vi.fn((fields) => fields || [])
vi.mock('@/data/form', () => ({
  flattenFields: (...args) => mockFlattenFields(...args),
}))

vi.mock('@/components/form-consumer.vue', () => ({
  default: {
    name: 'FormConsumer',
    template: '<div class="form-consumer-stub" />',
    props: ['formFields', 'moduleName', 'modelValue', 'withSubmit'],
    methods: { submit: vi.fn() },
  },
}))

const mockGetFieldByRequesterAccess = vi.fn((fields) => fields)
vi.mock('@/modules/support-portal/helpers/field-access', () => ({
  getFieldByRequesterAccess: (...args) => mockGetFieldByRequesterAccess(...args),
}))

import ProjectForm from '../project-form.vue'

describe('ProjectForm', () => {
  const baseProps = {
    moduleName: 'project',
    withSubmit: true,
  }

  beforeEach(() => {
    vi.clearAllMocks()
    isPortalLoginRef.value = false
    projectLoadingRef.value = false
    mockInitFormStores.mockResolvedValue({})
    mockFlattenFields.mockImplementation((fields) => fields || [])
    mockGetFieldByRequesterAccess.mockImplementation((fields) => fields)
  })

  // ── Rendering & props ─────────────────────────────────────────────────────
  it('renders without errors', () => {
    const wrapper = shallowMount(ProjectForm, { props: baseProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoContentLoader', () => {
    const wrapper = shallowMount(ProjectForm, { props: baseProps })
    expect(wrapper.findComponent({ name: 'FlotoContentLoader' }).exists()).toBe(true)
  })

  it('accepts moduleName prop', () => {
    const wrapper = shallowMount(ProjectForm, { props: baseProps })
    expect(wrapper.props('moduleName')).toBe('project')
  })

  it('accepts withSubmit prop', () => {
    const wrapper = shallowMount(ProjectForm, { props: baseProps })
    expect(wrapper.props('withSubmit')).toBe(true)
  })

  it('has default value prop as empty object', () => {
    const wrapper = shallowMount(ProjectForm, { props: baseProps })
    expect(wrapper.props('value')).toEqual({})
  })

  it('has default avoidDefaultValue as false', () => {
    const wrapper = shallowMount(ProjectForm, { props: baseProps })
    expect(wrapper.props('avoidDefaultValue')).toBe(false)
  })

  it('has default useTemplate as false', () => {
    const wrapper = shallowMount(ProjectForm, { props: baseProps })
    expect(wrapper.props('useTemplate')).toBe(false)
  })

  it('has default isCloning as false', () => {
    const wrapper = shallowMount(ProjectForm, { props: baseProps })
    expect(wrapper.props('isCloning')).toBe(false)
  })

  it('has default useEndDate as true', () => {
    const wrapper = shallowMount(ProjectForm, { props: baseProps })
    expect(wrapper.props('useEndDate')).toBe(true)
  })

  // ── onMounted ──────────────────────────────────────────────────────────────
  describe('onMounted', () => {
    it('calls initFormStores with moduleName on mount', async () => {
      shallowMount(ProjectForm, { props: baseProps })
      await flushPromises()

      expect(mockInitFormStores).toHaveBeenCalledWith('project')
    })

    it('handles initFormStores error gracefully', async () => {
      mockInitFormStores.mockRejectedValue(new Error('Form load error'))

      const wrapper = shallowMount(ProjectForm, { props: baseProps })
      await flushPromises()

      expect(wrapper.exists()).toBe(true)
    })
  })

  // ── customFormFields computed ──────────────────────────────────────────────
  describe('customFormFields', () => {
    it('excludes template field when useTemplate is false', async () => {
      shallowMount(ProjectForm, { props: { ...baseProps, useTemplate: false } })
      await flushPromises()

      expect(projectFieldsFn).toHaveBeenCalledWith(
        expect.objectContaining({
          exclude: expect.arrayContaining(['template']),
        })
      )
    })

    it('includes template field when useTemplate is true', async () => {
      shallowMount(ProjectForm, { props: { ...baseProps, useTemplate: true } })
      await flushPromises()

      expect(projectFieldsFn).toHaveBeenCalledWith(
        expect.objectContaining({
          exclude: expect.not.arrayContaining(['template']),
        })
      )
    })

    it('excludes end_date field when useEndDate is false', async () => {
      shallowMount(ProjectForm, { props: { ...baseProps, useEndDate: false } })
      await flushPromises()

      expect(projectFieldsFn).toHaveBeenCalledWith(
        expect.objectContaining({
          exclude: expect.arrayContaining(['end_date']),
        })
      )
    })

    it('uses getFieldByRequesterAccess when portal login', async () => {
      isPortalLoginRef.value = true
      shallowMount(ProjectForm, { props: baseProps })
      await flushPromises()

      expect(mockGetFieldByRequesterAccess).toHaveBeenCalled()
    })
  })

  // ── processedValue computed ────────────────────────────────────────────────
  describe('processedValue', () => {
    it('returns value as-is when not cloning', () => {
      const value = { name: 'Test', fieldValueDetails: { a: [1] } }
      const wrapper = shallowMount(ProjectForm, {
        props: { ...baseProps, isCloning: false, value },
      })

      const formConsumer = wrapper.findComponent({ name: 'FormConsumer' })
      expect(formConsumer.props('modelValue')).toEqual(value)
    })

    it('clears upload fields when cloning', () => {
      // Make flattenFields return fields with upload inputType
      mockFlattenFields.mockReturnValue([
        { id: 'name', inputType: 'text' },
        { id: 'attachment', inputType: 'upload' },
      ])

      const value = {
        name: 'Test',
        fieldValueDetails: { name: 'val', attachment: [{ file: 'f.pdf' }] },
        attachment: [{ file: 'f.pdf' }],
      }

      const wrapper = shallowMount(ProjectForm, {
        props: { ...baseProps, isCloning: true, value },
      })

      const formConsumer = wrapper.findComponent({ name: 'FormConsumer' })
      const processed = formConsumer.props('modelValue')
      expect(processed.fieldValueDetails.attachment).toEqual([])
      expect(processed.attachment).toEqual([])
      // Non-upload fields preserved
      expect(processed.name).toBe('Test')
    })

    it('returns value as-is when cloning but value is falsy', () => {
      const wrapper = shallowMount(ProjectForm, {
        props: { ...baseProps, isCloning: true, value: null },
      })

      const formConsumer = wrapper.findComponent({ name: 'FormConsumer' })
      expect(formConsumer.props('modelValue')).toBeNull()
    })
  })

  // ── handleFormSubmitted ────────────────────────────────────────────────────
  describe('handleFormSubmitted', () => {
    it('emits submit event with form data', async () => {
      const wrapper = shallowMount(ProjectForm, { props: baseProps })
      await flushPromises()

      const formConsumer = wrapper.findComponent({ name: 'FormConsumer' })
      await formConsumer.vm.$emit('submit', { name: 'My Project' })

      expect(wrapper.emitted('submit')).toHaveLength(1)
      expect(wrapper.emitted('submit')[0][0]).toEqual({ name: 'My Project' })
    })
  })

  // ── change event ───────────────────────────────────────────────────────────
  describe('change event', () => {
    it('re-emits change event from FormConsumer', async () => {
      const wrapper = shallowMount(ProjectForm, { props: baseProps })
      await flushPromises()

      const formConsumer = wrapper.findComponent({ name: 'FormConsumer' })
      await formConsumer.vm.$emit('change', { name: 'updated' })

      expect(wrapper.emitted('change')).toHaveLength(1)
    })
  })
})
