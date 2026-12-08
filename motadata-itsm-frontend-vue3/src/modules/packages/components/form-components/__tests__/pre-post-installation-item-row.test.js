import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const { mockIsRtl } = vi.hoisted(() => ({ mockIsRtl: { value: false } }))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isRtl: mockIsRtl }),
}))

import PrePostInstallationItemRow from '../pre-post-installation-item-row.vue'

describe('packages/pre-post-installation-item-row.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockIsRtl.value = false
  })

  it('renders without errors', () => {
    const wrapper = mount(PrePostInstallationItemRow, {
      props: { item: {}, actionType: 'pre_installation' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name PrePostInstallationItemRow', () => {
    const wrapper = mount(PrePostInstallationItemRow, {
      props: { item: {}, actionType: 'pre_installation' },
    })
    expect(wrapper.vm.$options.name).toBe('PrePostInstallationItemRow')
  })

  it('actionType is required', () => {
    expect(PrePostInstallationItemRow.props.actionType.required).toBe(true)
  })

  it('disabled prop defaults to false', () => {
    const wrapper = mount(PrePostInstallationItemRow, {
      props: { item: {}, actionType: 'pre_installation' },
    })
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('exposes deployActionOptionsLocal returning install/uninstall options', () => {
    const wrapper = mount(PrePostInstallationItemRow, {
      props: { item: {}, actionType: 'pre_installation' },
    })
    const opts = wrapper.vm.$.setupState.deployActionOptionsLocal()
    expect(opts).toEqual([
      { text: 'Install', value: 'install' },
      { text: 'Uninstall', value: 'uninstall' },
    ])
  })

  it('exposes commandNote string from translator', () => {
    const wrapper = mount(PrePostInstallationItemRow, {
      props: { item: {}, actionType: 'pre_installation' },
    })
    expect(wrapper.vm.$.setupState.commandNote).toBe('command_note')
  })

  it('renders proceed_installation label when actionType is pre_installation', () => {
    const wrapper = mount(PrePostInstallationItemRow, {
      props: { item: {}, actionType: 'pre_installation' },
    })
    expect(wrapper.html()).toContain('proceed_installation_if_configuration_fails')
  })

  it('renders proceed_next_task label when actionType is post_installation', () => {
    const wrapper = mount(PrePostInstallationItemRow, {
      props: { item: {}, actionType: 'post_installation' },
    })
    expect(wrapper.html()).toContain('proceed_next_task_if_configuration_fails')
  })

  it('reads isRtl from auth helper', () => {
    mockIsRtl.value = true
    const wrapper = mount(PrePostInstallationItemRow, {
      props: { item: {}, actionType: 'pre_installation' },
    })
    expect(wrapper.vm.$.setupState.isRtl.value).toBe(true)
  })

  it('passes item prop through to template', () => {
    const wrapper = mount(PrePostInstallationItemRow, {
      props: { item: { exitCode: 5, guid: 'abc' }, actionType: 'pre_installation' },
    })
    expect(wrapper.props('item')).toEqual({ exitCode: 5, guid: 'abc' })
  })

  it('accepts a remove function prop', () => {
    const remove = vi.fn()
    const wrapper = mount(PrePostInstallationItemRow, {
      props: { item: {}, remove, actionType: 'pre_installation' },
    })
    expect(wrapper.props('remove')).toBe(remove)
  })

  it('scopes each field vid to the row guid so rows do not share validation/value state', () => {
    const wrapperA = mount(PrePostInstallationItemRow, {
      props: { item: { guid: 'row-a' }, actionType: 'pre_installation' },
    })
    const wrapperB = mount(PrePostInstallationItemRow, {
      props: { item: { guid: 'row-b' }, actionType: 'pre_installation' },
    })

    const vidsA = wrapperA
      .findAllComponents({ name: 'FlotoFormItem' })
      .map((c) => c.attributes('vid'))
    const vidsB = wrapperB
      .findAllComponents({ name: 'FlotoFormItem' })
      .map((c) => c.attributes('vid'))

    expect(vidsA.every(Boolean)).toBe(true)
    vidsA.forEach((vid, index) => {
      expect(vid).toContain('row-a')
      expect(vid).not.toBe(vidsB[index])
    })
  })
  describe('v-model bindings', () => {
    // `item` is a plain prop object; v-model="item.x" writes through onto it.
    const mountRow = (item = {}) =>
      mount(PrePostInstallationItemRow, {
        props: { item: { guid: 'g1', ...item }, actionType: 'pre_installation' },
      })

    const findById = (wrapper, id) =>
      wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)

    it('deploy-action MRadioGroup: update:modelValue writes item.deployAction', async () => {
      const wrapper = mountRow()
      await wrapper
        .findComponent({ name: 'MRadioGroup' })
        .vm.$emit('update:modelValue', 'uninstall')
      expect(wrapper.props('item').deployAction).toBe('uninstall')
    })

    it('command-arguments FlotoFormItem: update:modelValue writes item.commandWithArguments', async () => {
      const wrapper = mountRow()
      await findById(wrapper, 'command-arguments-input').vm.$emit(
        'update:modelValue',
        'cleanup.ps1 -Force'
      )
      expect(wrapper.props('item').commandWithArguments).toBe('cleanup.ps1 -Force')
    })

    it('exit-code FlotoFormItem: update:modelValue writes item.exitCode', async () => {
      const wrapper = mountRow()
      await findById(wrapper, 'exit-code').vm.$emit('update:modelValue', 3010)
      expect(wrapper.props('item').exitCode).toBe(3010)
    })

    it('file FlotoFormItem: update:modelValue writes item.files', async () => {
      const wrapper = mountRow()
      await findById(wrapper, 'file-input').vm.$emit('update:modelValue', [{ id: 1 }])
      expect(wrapper.props('item').files).toEqual([{ id: 1 }])
    })

    it('FlotoAttachment: update:modelValue writes the same item.files field', async () => {
      const wrapper = mountRow()
      await wrapper
        .findComponent({ name: 'FlotoAttachment' })
        .vm.$emit('update:modelValue', [{ id: 2, name: 'run.bat' }])
      expect(wrapper.props('item').files).toEqual([{ id: 2, name: 'run.bat' }])
    })
  })
})
