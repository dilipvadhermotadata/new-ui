import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, __t: (k, args) => (args ? `${k}:${JSON.stringify(args)}` : k) }),
}))

import PlatformUninstallAction from '../platform-uninstall-action.vue'
import { defaultPlatformActionMap } from '@/modules/asset-management/helpers/os-uninstall-config'

const mountComponent = (props = {}) => {
  const formData = props.formData ?? { platformActionMap: defaultPlatformActionMap() }
  const wrapper = shallowMount(PlatformUninstallAction, {
    props: { formData, ...props },
    global: { plugins: [createPinia()] },
  })
  return { wrapper, formData, state: wrapper.vm.$.setupState }
}

describe('PlatformUninstallAction', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('defaults to the Windows tab and exposes three OS tabs', () => {
    const { state } = mountComponent()
    expect(state.activeOs).toBe('windows')
    expect(state.osTabOptions.map((o) => o.value)).toEqual(['windows', 'unix', 'mac'])
  })

  it('activeMethod maps to actionType (rule variant)', () => {
    const { state, formData } = mountComponent()
    expect(state.activeMethod).toBe('silent')
    state.activeMethod = 'script'
    expect(formData.platformActionMap.windows.actionType).toBe('script_uninstall_command')
    state.activeMethod = 'silent'
    expect(formData.platformActionMap.windows.actionType).toBe('pre_uninstall_command')
  })

  it('policy pre-fill choice fills the box from detectedCommands', () => {
    const formData = { platformActionMap: defaultPlatformActionMap() }
    const { state } = mountComponent({
      formData,
      variant: 'policy',
      detectedCommands: { windows: 'msiexec /x {DETECTED} /qn' },
    })
    state.generateStringChoice = 'pre_uninstall_command'
    expect(formData.platformActionMap.windows.silentUninstallCommand).toBe(
      'msiexec /x {DETECTED} /qn'
    )
    state.generateStringChoice = 'custom_uninstall_command'
    expect(formData.platformActionMap.windows.silentUninstallCommand).toBe('')
    expect(formData.platformActionMap.windows.actionType).toBe('custom_uninstall_command')
  })

  it('customScriptRequest rejects an extension not allowed for the OS', () => {
    const { state } = mountComponent()
    const onError = vi.fn()
    state.customScriptRequest({ file: { name: 'run.sh' }, onSuccess: vi.fn(), onError })
    expect(onError).toHaveBeenCalled()
    expect(state.fileError).toContain('script_file_not_allowed_for_os')
  })

  it('removeScriptFile clears the active tab script fields', () => {
    const formData = { platformActionMap: defaultPlatformActionMap() }
    formData.platformActionMap.windows.uploadedScriptName = 'x.ps1'
    formData.platformActionMap.windows.uninstallScript = 'echo hi'
    formData.platformActionMap.windows.scriptType = 'ps1'
    const { state } = mountComponent({ formData })
    state.removeScriptFile()
    expect(formData.platformActionMap.windows.uploadedScriptName).toBe('')
    expect(formData.platformActionMap.windows.uninstallScript).toBe('')
    expect(formData.platformActionMap.windows.scriptType).toBeNull()
  })
})

describe('PlatformUninstallAction rendering and uploads', () => {
  const mountFull = (props = {}) => {
    const formData = props.formData ?? { platformActionMap: defaultPlatformActionMap() }
    const wrapper = mount(PlatformUninstallAction, {
      props: { formData, ...props },
      global: {
        plugins: [createPinia()],
        stubs: {
          MRadioGroup: {
            name: 'MRadioGroup',
            props: ['options', 'modelValue'],
            template:
              '<div><slot name="option" v-for="o in options" :option="{ icon: \'i\', label: o.label }" /></div>',
          },
        },
      },
    })
    return { wrapper, formData, state: wrapper.vm.$.setupState }
  }

  it('renders OS option slot labels and switches active OS', async () => {
    const { wrapper, state } = mountFull()
    const groups = wrapper.findAllComponents({ name: 'MRadioGroup' })
    expect(groups[0].text()).toContain('windows')
    groups[0].vm.$emit('update:modelValue', 'unix')
    await wrapper.vm.$nextTick()
    expect(state.activeOs).toBe('unix')
  })

  it('switching method via radio group updates actionType and shows script UI', async () => {
    const { wrapper, formData } = mountFull()
    const groups = wrapper.findAllComponents({ name: 'MRadioGroup' })
    groups[1].vm.$emit('update:modelValue', 'script')
    await wrapper.vm.$nextTick()
    expect(formData.platformActionMap.windows.actionType).toBe('script_uninstall_command')
    expect(wrapper.text()).toContain('attach_files')
  })

  it('policy variant keeps custom command when re-selecting silent', () => {
    const formData = { platformActionMap: defaultPlatformActionMap() }
    formData.platformActionMap.windows.actionType = 'custom_uninstall_command'
    const { state } = mountFull({ formData, variant: 'policy' })
    state.activeMethod = 'silent'
    expect(formData.platformActionMap.windows.actionType).toBe('custom_uninstall_command')
    expect(state.generateStringChoice).toBe('custom_uninstall_command')
    expect(state.methodLabel).toBe('uninstallation_method')
    expect(state.commandLabel).toBe('uninstall_command_with_silent_switch')
  })

  it('policy pre-fill without a detected command leaves the box untouched', () => {
    const formData = { platformActionMap: defaultPlatformActionMap() }
    formData.platformActionMap.windows.silentUninstallCommand = 'keep'
    const { state } = mountFull({ formData, variant: 'policy' })
    state.generateStringChoice = 'pre_uninstall_command'
    expect(formData.platformActionMap.windows.silentUninstallCommand).toBe('keep')
  })

  it('customScriptRequest reads an allowed file into the active action', async () => {
    const { state, formData } = mountFull()
    const ext = state.fileExtensions[0]
    const file = new File(['echo hi'], `run.${ext}`)
    const onSuccess = vi.fn()
    state.customScriptRequest({ file, onSuccess, onError: vi.fn() })
    await vi.waitFor(() => expect(onSuccess).toHaveBeenCalled())
    const action = formData.platformActionMap.windows
    expect(action.uninstallScript).toBe('echo hi')
    expect(action.uploadedScriptName).toBe(`run.${ext}`)
    expect(action.scriptType).toBeTruthy()
    expect(state.fileError).toBe('')
  })

  it('customScriptRequest reports a read failure', async () => {
    const { state } = mountFull()
    const ext = state.fileExtensions[0]
    const onError = vi.fn()
    const spy = vi.spyOn(FileReader.prototype, 'readAsText').mockImplementation(function () {
      this.onerror()
    })
    state.customScriptRequest({ file: new File(['x'], `a.${ext}`), onSuccess: vi.fn(), onError })
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: 'read failed' }))
    spy.mockRestore()
  })

  it('shows uploaded file name and clears it from the remove button', async () => {
    const formData = { platformActionMap: defaultPlatformActionMap() }
    Object.assign(formData.platformActionMap.windows, {
      actionType: 'script_uninstall_command',
      uploadedScriptName: 'x.ps1',
      uninstallScript: 'a',
      scriptType: 'ps1',
    })
    const { wrapper } = mountFull({ formData })
    expect(wrapper.text()).toContain('x.ps1')
    const btn = wrapper.findAllComponents({ name: 'MButton' }).at(-1)
    await btn.trigger('click')
    expect(formData.platformActionMap.windows.uploadedScriptName).toBe('')
  })

  it('clears fileError when the OS tab changes', async () => {
    const { state } = mountFull()
    state.fileError = 'bad'
    state.activeOs = 'mac'
    await vi.waitFor(() => expect(state.fileError).toBe(''))
  })
})
