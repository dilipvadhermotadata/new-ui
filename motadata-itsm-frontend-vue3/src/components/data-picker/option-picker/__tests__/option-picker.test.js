import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const mockBuildExportBlob = vi.fn()

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('vue-draggable-plus', () => ({
  VueDraggable: {
    name: 'VueDraggable',
    template: '<div><slot /></div>',
    props: ['modelValue', 'tag', 'group', 'animation'],
    emits: ['update:modelValue', 'start', 'end'],
  },
}))
vi.mock('../option.vue', () => ({
  default: {
    name: 'Option',
    template: '<div />',
    props: ['modelValue', 'isDragging', 'checkDuplicate', 'addMode'],
    emits: ['update:modelValue', 'remove', 'cancel'],
  },
}))
vi.mock('@utils/arr', () => ({
  move: vi.fn((arr, from, to) => {
    const copy = [...arr]
    copy.splice(to, 0, copy.splice(from, 1)[0])
    return copy
  }),
}))

vi.mock('@/modules/reports/components/export-button.vue', () => ({
  default: {
    name: 'ExportButton',
    template: '<div><slot name="trigger" /></div>',
    props: [
      'buttonText',
      'header',
      'fileName',
      'options',
      'allowPasswordProtected',
      'defaultData',
      'downloadFn',
    ],
  },
}))
vi.mock('@utils/file-download', () => ({ buildExportBlob: (...a) => mockBuildExportBlob(...a) }))

import OptionPicker from '../option-picker.vue'

const OPTIONS = ['Alpha', 'Beta', 'Gamma']

const mountComponent = (props = {}) =>
  shallowMount(OptionPicker, {
    props: {
      modelValue: [...OPTIONS],
      ...props,
    },
  })

describe('OptionsPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('localOptions returns modelValue', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.localOptions).toEqual(OPTIONS)
  })

  it('setting localOptions emits update:modelValue', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.localOptions = ['X', 'Y']
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(['X', 'Y'])
  })

  it('handleUpdate replaces option at given index', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.handleUpdate('Delta', 1)
    const emitted = wrapper.emitted('update:modelValue')[0][0]
    expect(emitted[1]).toBe('Delta')
    expect(emitted).toHaveLength(3)
  })

  it('handleRemove removes the matching option', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.handleRemove('Beta')
    const emitted = wrapper.emitted('update:modelValue')[0][0]
    expect(emitted).toEqual(['Alpha', 'Gamma'])
  })

  it('handleDuplicateCheck returns true when duplicate exists', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.handleDuplicateCheck('Alpha', null)).toBe(true)
  })

  it('handleDuplicateCheck returns false when no duplicate', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.handleDuplicateCheck('NonExistent', null)).toBe(false)
  })

  it('handleDuplicateCheck excludes the exclude parameter', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.handleDuplicateCheck('Alpha', 'Alpha')).toBe(false)
  })

  it('handleAdd emits update:modelValue with new item appended', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.handleAdd('Delta')
    const emitted = wrapper.emitted('update:modelValue')[0][0]
    expect(emitted).toEqual([...OPTIONS, 'Delta'])
  })

  it('handleAdd sets addOption to false', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.addOption = true
    wrapper.vm.$.setupState.handleAdd('New')
    expect(wrapper.vm.$.setupState.addOption).toBe(false)
  })

  it('onDragStart sets dragging to true', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.onDragStart()
    expect(wrapper.vm.$.setupState.dragging).toBe(true)
  })

  it('onDragEnd sets dragging to false', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.dragging = true
    wrapper.vm.$.setupState.onDragEnd()
    expect(wrapper.vm.$.setupState.dragging).toBe(false)
  })

  it('addOption is false initially', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.addOption).toBe(false)
  })
})

describe('OptionsPicker export (ECM_001)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockBuildExportBlob.mockResolvedValue(new Blob(['x']))
  })

  it('offers csv and excel only - no pdf or word', () => {
    expect(mountComponent().vm.formatOptions.map((o) => o.value)).toEqual(['csv', 'excel'])
  })

  it('exports one localized option column in the configured drag order', async () => {
    await mountComponent().vm.handleExport({ exportFormat: 'csv' })

    expect(mockBuildExportBlob).toHaveBeenCalledWith(
      [['option'], ['Alpha'], ['Beta'], ['Gamma']],
      'csv'
    )
  })

  it('passes the chosen format through to the blob builder', async () => {
    await mountComponent().vm.handleExport({ exportFormat: 'excel' })
    expect(mockBuildExportBlob.mock.calls[0][1]).toBe('excel')
  })

  it('strips filesystem-illegal characters from the field title', () => {
    expect(mountComponent({ exportFileName: 'Priority/Level: "A"' }).vm.exportName).toBe(
      'Priority_Level_ _A_'
    )
  })

  it('falls back to "options" when the field has no usable title', () => {
    expect(mountComponent({ exportFileName: '   ' }).vm.exportName).toBe('options')
    expect(mountComponent().vm.exportName).toBe('options')
  })

  it('hides the export control when nothing is configured yet', () => {
    const withOptions = mountComponent()
    const empty = mountComponent({ modelValue: [] })
    expect(withOptions.findComponent({ name: 'ExportButton' }).exists()).toBe(true)
    expect(empty.findComponent({ name: 'ExportButton' }).exists()).toBe(false)
  })
})
