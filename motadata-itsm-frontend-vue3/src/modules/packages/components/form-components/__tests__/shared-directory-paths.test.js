import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const { mockCopyToClipboard } = vi.hoisted(() => ({
  mockCopyToClipboard: vi.fn(),
}))

vi.mock('@/utils/copy-to-clipboard', () => ({
  copyToClipboard: mockCopyToClipboard,
}))

vi.mock('@components/table/resizable-table.vue', () => ({
  default: {
    name: 'ResizableTable',
    template: '<div class="resizable-table-stub"><slot /></div>',
    emits: ['resize-done'],
  },
}))

vi.mock('../path-entry-form.vue', () => ({
  default: {
    name: 'PatchEntryForm',
    props: ['disabled', 'placement'],
    emits: ['submit'],
    template: '<div class="patch-entry-form-stub"><slot name="trigger" /><slot name="heading" /></div>',
  },
}))

import SharedDirectoryPaths from '../shared-directory-paths.vue'

describe('packages/shared-directory-paths.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mount(SharedDirectoryPaths)
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name SharedDirectoryPaths', () => {
    const wrapper = mount(SharedDirectoryPaths)
    expect(wrapper.vm.$options.name).toBe('SharedDirectoryPaths')
  })

  it('renders PatchEntryForm when maxRow is false', () => {
    const wrapper = mount(SharedDirectoryPaths, { props: { maxRow: false } })
    expect(wrapper.findComponent({ name: 'PatchEntryForm' }).exists()).toBe(true)
  })

  it('hides PatchEntryForm when maxRow is true', () => {
    const wrapper = mount(SharedDirectoryPaths, { props: { maxRow: true } })
    expect(wrapper.findComponent({ name: 'PatchEntryForm' }).exists()).toBe(false)
  })

  it('renders one row per path in modelValue', () => {
    const wrapper = mount(SharedDirectoryPaths, {
      props: { modelValue: ['/a', '/b', '/c'], maxRow: true },
    })
    expect(wrapper.findAll('tbody tr')).toHaveLength(3)
  })

  it('does not render the table when modelValue is empty', () => {
    const wrapper = mount(SharedDirectoryPaths, { props: { modelValue: [] } })
    expect(wrapper.find('tbody').exists()).toBe(false)
  })

  it('handleAddPatch emits update:modelValue with appended path', () => {
    const wrapper = mount(SharedDirectoryPaths, {
      props: { modelValue: ['/existing'] },
    })
    wrapper.vm.$.setupState.handleAddPatch({ path: '/new' })
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(['/existing', '/new'])
  })

  it('handelRemove emits update:modelValue without target index', () => {
    const wrapper = mount(SharedDirectoryPaths, {
      props: { modelValue: ['/a', '/b', '/c'] },
    })
    wrapper.vm.$.setupState.handelRemove(1)
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(['/a', '/c'])
  })

  it('handelRemove no-ops when disabled', () => {
    const wrapper = mount(SharedDirectoryPaths, {
      props: { modelValue: ['/a', '/b'], disabled: true },
    })
    wrapper.vm.$.setupState.handelRemove(0)
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
  })

  it('copyAction copies item and sets copied=true', () => {
    const wrapper = mount(SharedDirectoryPaths, {
      props: { modelValue: ['/path'] },
    })
    wrapper.vm.$.setupState.copyAction('/path')
    expect(mockCopyToClipboard).toHaveBeenCalledWith('/path')
    expect(wrapper.vm.$.setupState.copied).toBe(true)
  })

  it('copyAction no-ops when disabled', () => {
    const wrapper = mount(SharedDirectoryPaths, {
      props: { modelValue: ['/path'], disabled: true },
    })
    wrapper.vm.$.setupState.copyAction('/path')
    expect(mockCopyToClipboard).not.toHaveBeenCalled()
    expect(wrapper.vm.$.setupState.copied).toBe(false)
  })

  it('value computed treats null modelValue as empty array', () => {
    const wrapper = mount(SharedDirectoryPaths, { props: { modelValue: null } })
    expect(wrapper.vm.$.setupState.value).toEqual([])
  })

  it('exposes columns array with path and action', () => {
    const wrapper = mount(SharedDirectoryPaths)
    const cols = wrapper.vm.$.setupState.columns
    expect(cols.map((c) => c.key)).toEqual(['path', 'action'])
  })

  it('columnStyle returns width from columnWidths array and minWidth from column', () => {
    const wrapper = mount(SharedDirectoryPaths)
    wrapper.vm.$.setupState.columnWidths = [100, 200]
    const style = wrapper.vm.$.setupState.columnStyle({ minWidth: 50 }, 0)
    expect(style.width).toBe('100px')
    expect(style.minWidth).toBe(50)
  })
})
