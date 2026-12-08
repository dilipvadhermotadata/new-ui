import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { flushPromises } from '@vue/test-utils'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'twai-guid') }))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import TicketWorkActionInput from '../ticket-work-action-input.vue'

const defaultMV = () => ({
  workType: null,
  description: '',
  timeSpent: null,
  billable: false,
  attachments: [],
  visibility: 'internal',
  notifyUserIds: [],
  customFields: {},
})

function mount(mv = defaultMV(), extraProps = {}) {
  return mountWithPlugins(TicketWorkActionInput, {
    props: { modelValue: mv, ...extraProps },
    global: {
      stubs: {
        FlotoRichEditor: {
          name: 'FlotoRichEditor',
          template: '<div />',
          props: [
            'modelValue',
            'availableKeywords',
            'moduleName',
            'subModuleName',
            'keywordPlacement',
          ],
        },
        FlotoTimeInput: {
          name: 'FlotoTimeInput',
          template: '<div />',
          props: [
            'modelValue',
            'availableKeywords',
            'moduleName',
            'subModuleName',
            'keywordPlacement',
          ],
        },
        FlotoSwitch: {
          name: 'FlotoSwitch',
          template: '<div />',
          props: [
            'modelValue',
            'availableKeywords',
            'moduleName',
            'subModuleName',
            'keywordPlacement',
          ],
        },
        FlotoFileUploader: {
          name: 'FlotoFileUploader',
          template: '<div />',
          props: [
            'modelValue',
            'multiple',
            'availableKeywords',
            'moduleName',
            'subModuleName',
            'keywordPlacement',
          ],
        },
        FlotoDropdownPicker: {
          name: 'FlotoDropdownPicker',
          template: '<div />',
          props: ['modelValue', 'asInput', 'placeholder', 'options'],
        },
        FlotoTagsPicker: {
          name: 'FlotoTagsPicker',
          template: '<div><slot /></div>',
          props: ['modelValue', 'type'],
        },
        FlotoValueInput: {
          name: 'FlotoValueInput',
          template: '<div />',
          props: [
            'modelValue',
            'inputType',
            'availableKeywords',
            'moduleName',
            'subModuleName',
            'keywordPlacement',
          ],
        },
        FlotoFormItem: {
          name: 'FlotoFormItem',
          template: '<div><slot /></div>',
          props: ['id', 'rules', 'label', 'validationLabel', 'modelValue'],
        },
      },
    },
  })
}

describe('ticket-work-action-input.vue — mount coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default modelValue', () => {
    const w = mount()
    expect(w.exists()).toBe(true)
  })

  it('workTypeOptions computed returns note/worklog/resolution', () => {
    const w = mount()
    const opts = w.vm.$.setupState.workTypeOptions
    expect(opts.map((o) => o.value)).toEqual(['note', 'worklog', 'resolution'])
  })

  it('visibilityOptions computed returns internal/public', () => {
    const w = mount()
    const opts = w.vm.$.setupState.visibilityOptions
    expect(opts.map((o) => o.value)).toEqual(['internal', 'public'])
  })

  it('showTimeTracking is false when workType is not worklog', () => {
    const w = mount({ ...defaultMV(), workType: 'note' })
    expect(w.vm.$.setupState.showTimeTracking).toBe(false)
  })

  it('showTimeTracking is true when workType is worklog', () => {
    const w = mount({ ...defaultMV(), workType: 'worklog' })
    expect(w.vm.$.setupState.showTimeTracking).toBe(true)
  })

  it('formData deep watch emits update:modelValue on mutation', async () => {
    const w = mount(defaultMV())
    const state = w.vm.$.setupState
    state.formData.description = 'new description'
    await nextTick()
    await flushPromises()
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('formData deep watch emits correct value', async () => {
    const w = mount(defaultMV())
    const state = w.vm.$.setupState
    state.formData.visibility = 'public'
    await nextTick()
    await flushPromises()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].visibility).toBe('public')
  })

  it('props.modelValue watch updates formData', async () => {
    const w = mount(defaultMV())
    await w.setProps({ modelValue: { ...defaultMV(), workType: 'resolution' } })
    await flushPromises()
    expect(w.vm.$.setupState.formData.workType).toBe('resolution')
  })

  it('props.modelValue watch with null/undefined does not throw', async () => {
    const w = mount(defaultMV())
    await w.setProps({ modelValue: null })
    await flushPromises()
    expect(w.exists()).toBe(true)
  })

  it('handleWorkTypeChange resets timeSpent, billable, customFields', () => {
    const w = mount({
      ...defaultMV(),
      workType: 'worklog',
      timeSpent: 60,
      billable: true,
      customFields: { 1: 'x' },
    })
    const state = w.vm.$.setupState
    state.handleWorkTypeChange()
    expect(state.formData.timeSpent).toBeNull()
    expect(state.formData.billable).toBe(false)
    expect(state.formData.customFields).toEqual({})
  })

  it('handleWorkTypeChange calls loadCustomFields (no throw)', () => {
    const w = mount(defaultMV())
    const state = w.vm.$.setupState
    expect(() => state.handleWorkTypeChange()).not.toThrow()
  })

  it('loadCustomFields resolves and sets customFields to []', async () => {
    const w = mount(defaultMV())
    const state = w.vm.$.setupState
    await state.loadCustomFields()
    expect(state.customFields).toEqual([])
  })

  it('mounts with showLabels=true', () => {
    const w = mount(defaultMV(), { showLabels: true })
    expect(w.exists()).toBe(true)
  })

  it('mounts with workType=worklog renders time tracking fields', async () => {
    const w = mount({ ...defaultMV(), workType: 'worklog' })
    expect(w.vm.$.setupState.showTimeTracking).toBe(true)
  })

  it('mounts with workType=note (no time tracking)', () => {
    const w = mount({ ...defaultMV(), workType: 'note' })
    expect(w.vm.$.setupState.showTimeTracking).toBe(false)
  })

  it('mounts with all props filled', () => {
    const w = mount(
      { ...defaultMV(), workType: 'worklog', timeSpent: 30, billable: true },
      {
        showLabels: true,
        availableKeywords: [{ keyword: '$.req' }],
        moduleName: 'request',
        subModuleName: 'sub',
        keywordPlacement: 'top',
        fieldActionTypeMap: { field1: 'set' },
        fieldDetailsMap: { field1: { label: 'Field' } },
      }
    )
    expect(w.exists()).toBe(true)
  })

  it('formData.notifyUserIds mutation triggers emit', async () => {
    const w = mount(defaultMV())
    const state = w.vm.$.setupState
    state.formData.notifyUserIds = [1, 2, 3]
    await nextTick()
    await flushPromises()
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('formData.billable mutation triggers emit', async () => {
    const w = mount(defaultMV())
    const state = w.vm.$.setupState
    state.formData.billable = true
    await nextTick()
    await flushPromises()
    const emitted = w.emitted('update:modelValue')
    expect(emitted.at(-1)[0].billable).toBe(true)
  })

  it('formData.attachments mutation triggers emit', async () => {
    const w = mount(defaultMV())
    const state = w.vm.$.setupState
    state.formData.attachments = ['file1.pdf']
    await nextTick()
    await flushPromises()
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('mounts with visibility=public in modelValue', () => {
    const w = mount({ ...defaultMV(), visibility: 'public' })
    expect(w.vm.$.setupState.formData.visibility).toBe('public')
  })

  it('customFields ref starts empty', () => {
    const w = mount()
    expect(w.vm.$.setupState.customFields).toEqual([])
  })
})
