import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const { mockIsRtl } = vi.hoisted(() => ({ mockIsRtl: { value: false } }))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isRtl: mockIsRtl }),
}))

vi.mock('@/components/data-picker/architecture-picker.vue', () => ({
  default: {
    name: 'ArchitecturePicker',
    props: ['modelValue', 'hiddenOptions', 'asInput', 'disabled'],
    template: '<div class="architecture-picker-stub" />',
  },
}))

vi.mock('@/components/data-picker/vendor-picker.vue', () => ({
  default: {
    name: 'VendorPicker',
    props: ['modelValue', 'disabled'],
    template: '<div class="vendor-picker-stub" />',
  },
}))

vi.mock('../shared-directory-paths.vue', () => ({
  default: {
    name: 'SharedDirectoryPaths',
    props: ['modelValue', 'disabled', 'maxRow'],
    template: '<div class="shared-directory-paths-stub" />',
  },
}))

vi.mock('../pre-post-installation-input.vue', () => ({
  default: {
    name: 'PrePostInstallationInput',
    props: ['modelValue', 'actionType'],
    template: '<div class="pre-post-stub"><slot name="button-title" /></div>',
  },
}))

import PackagesForm from '../packages-form.vue'

const baseProps = (overrides = {}) => ({
  defaultValue: {
    fileType: 'msi',
    fileLocation: 'shared_directory',
    osPlatform: 'windows',
    installationAction: { preInstallationAction: [], postInstallationAction: [] },
    unInstallationAction: {},
    ...overrides,
  },
})

describe('packages/packages-form.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockIsRtl.value = false
  })

  describe('rendering', () => {
    it('renders without errors', () => {
      const wrapper = mount(PackagesForm, { props: baseProps() })
      expect(wrapper.exists()).toBe(true)
    })

    it('has component name PackagesForm', () => {
      const wrapper = mount(PackagesForm, { props: baseProps() })
      expect(wrapper.vm.$options.name).toBe('PackagesForm')
    })

    it('initializes formValue from defaultValue prop', () => {
      const wrapper = mount(PackagesForm, {
        props: baseProps({ displayName: 'My Package' }),
      })
      expect(wrapper.vm.$.setupState.formValue.displayName).toBe('My Package')
    })
  })

  describe('packageFileType computed', () => {
    it('windows returns msi/exe/script/zip only', () => {
      const wrapper = mount(PackagesForm, {
        props: baseProps({ osPlatform: 'windows' }),
      })
      const values = wrapper.vm.$.setupState.packageFileType.map((o) => o.value)
      expect(values).toEqual(['msi', 'exe', 'script', 'zip'])
    })

    it('mac returns script/application/zip only', () => {
      const wrapper = mount(PackagesForm, {
        props: baseProps({ osPlatform: 'mac', fileType: 'script' }),
      })
      const values = wrapper.vm.$.setupState.packageFileType.map((o) => o.value)
      expect(values).toEqual(['script', 'application', 'zip'])
    })

    it('unix returns script/application/zip only', () => {
      const wrapper = mount(PackagesForm, {
        props: baseProps({ osPlatform: 'unix', fileType: 'script' }),
      })
      const values = wrapper.vm.$.setupState.packageFileType.map((o) => o.value)
      expect(values).toEqual(['script', 'application', 'zip'])
    })

    it('unknown platform returns all 5 options', () => {
      const wrapper = mount(PackagesForm, {
        props: baseProps({ osPlatform: 'other' }),
      })
      expect(wrapper.vm.$.setupState.packageFileType).toHaveLength(5)
    })
  })

  describe('architectureValidation computed', () => {
    it('requires architecture when fileType is not script', () => {
      const wrapper = mount(PackagesForm, {
        props: baseProps({ fileType: 'msi' }),
      })
      expect(wrapper.vm.$.setupState.architectureValidation.required).toBe(true)
    })

    it('does not require architecture when fileType is script', () => {
      const wrapper = mount(PackagesForm, {
        props: baseProps({ fileType: 'script', osPlatform: 'mac' }),
      })
      expect(wrapper.vm.$.setupState.architectureValidation.required).toBeUndefined()
    })
  })

  describe('commandArgumentValidation computed', () => {
    it('requires when fileType is not script', () => {
      const wrapper = mount(PackagesForm, {
        props: baseProps({ fileType: 'application', osPlatform: 'mac' }),
      })
      expect(wrapper.vm.$.setupState.commandArgumentValidation).toEqual({
        subject: true,
        required: true,
      })
    })

    it('does not require when fileType is script', () => {
      const wrapper = mount(PackagesForm, {
        props: baseProps({ fileType: 'script', osPlatform: 'mac' }),
      })
      expect(wrapper.vm.$.setupState.commandArgumentValidation).toEqual({ subject: true })
    })
  })

  describe('mspArgumentsValidation computed', () => {
    it('requires when uploaded file is .zip', () => {
      const wrapper = mount(PackagesForm, {
        props: baseProps({ files: [{ realName: 'pkg.zip' }] }),
      })
      expect(wrapper.vm.$.setupState.mspArgumentsValidation.required).toBe(true)
    })

    it('does not require when uploaded file is not zip', () => {
      const wrapper = mount(PackagesForm, {
        props: baseProps({ files: [{ realName: 'pkg.msi' }] }),
      })
      expect(wrapper.vm.$.setupState.mspArgumentsValidation.required).toBe(false)
    })

    it('always sets max to 255', () => {
      const wrapper = mount(PackagesForm, {
        props: baseProps({ files: [] }),
      })
      expect(wrapper.vm.$.setupState.mspArgumentsValidation.max).toBe(255)
    })
  })

  describe('commandLabel computed', () => {
    it('returns command_argument for windows', () => {
      const wrapper = mount(PackagesForm, {
        props: baseProps({ osPlatform: 'windows' }),
      })
      expect(wrapper.vm.$.setupState.commandLabel).toBe('command_argument')
    })

    it('returns command_argument for application fileType', () => {
      const wrapper = mount(PackagesForm, {
        props: baseProps({ osPlatform: 'mac', fileType: 'application' }),
      })
      expect(wrapper.vm.$.setupState.commandLabel).toBe('command_argument')
    })

    it('returns command for non-windows + non-application', () => {
      const wrapper = mount(PackagesForm, {
        props: baseProps({ osPlatform: 'mac', fileType: 'script' }),
      })
      expect(wrapper.vm.$.setupState.commandLabel).toBe('command')
    })
  })

  describe('allowedExtensionsforPackage computed', () => {
    it.each([
      ['windows', 'msi', ['msi', 'msp']],
      ['windows', 'exe', ['exe']],
      ['windows', 'script', ['bat', 'vbs', 'ps1']],
      ['windows', 'zip', ['zip']],
      ['mac', 'script', ['sh']],
      ['mac', 'application', ['dmg', 'pkg']],
      ['mac', 'zip', ['zip', 'tbz', 'tgz']],
      ['unix', 'application', ['rpm', 'deb']],
      ['unix', 'script', ['sh']],
      ['unix', 'zip', ['tar', 'gz', 'zip']],
    ])('osPlatform=%s + fileType=%s → %j', (osPlatform, fileType, expected) => {
      const wrapper = mount(PackagesForm, {
        props: baseProps({ osPlatform, fileType }),
      })
      expect(wrapper.vm.$.setupState.allowedExtensionsforPackage).toEqual(expected)
    })

    it('returns empty array for unmatched windows fileType', () => {
      const wrapper = mount(PackagesForm, {
        props: baseProps({ osPlatform: 'windows', fileType: 'application' }),
      })
      expect(wrapper.vm.$.setupState.allowedExtensionsforPackage).toEqual([])
    })

    it('returns empty array for unmatched mac fileType', () => {
      const wrapper = mount(PackagesForm, {
        props: baseProps({ osPlatform: 'mac', fileType: 'msi' }),
      })
      expect(wrapper.vm.$.setupState.allowedExtensionsforPackage).toEqual([])
    })
  })

  describe('handleTypeChange', () => {
    it('shows confirmation modal instead of switching immediately', () => {
      const wrapper = mount(PackagesForm, {
        props: baseProps({ displayName: 'KeepMe', osPlatform: 'mac', fileType: 'script' }),
      })
      wrapper.vm.$.setupState.handleTypeChange('windows')
      expect(wrapper.vm.$.setupState.showOsPlatformConfirmModal).toBe(true)
      expect(wrapper.vm.$.setupState.pendingOsPlatform).toBe('windows')
      expect(wrapper.vm.$.setupState.formValue.osPlatform).toBe('mac')
    })

    it('confirmOsPlatformChange: switching to windows resets to msi default and preserves displayName', () => {
      const wrapper = mount(PackagesForm, {
        props: baseProps({ displayName: 'KeepMe', osPlatform: 'mac', fileType: 'script' }),
      })
      wrapper.vm.$.setupState.handleTypeChange('windows')
      wrapper.vm.$.setupState.confirmOsPlatformChange()
      expect(wrapper.vm.$.setupState.formValue.osPlatform).toBe('windows')
      expect(wrapper.vm.$.setupState.formValue.fileType).toBe('msi')
      expect(wrapper.vm.$.setupState.formValue.displayName).toBe('KeepMe')
      expect(wrapper.vm.$.setupState.showOsPlatformConfirmModal).toBe(false)
    })

    it('confirmOsPlatformChange: switching to mac resets to script default', () => {
      const wrapper = mount(PackagesForm, {
        props: baseProps({ displayName: 'KeepMe', osPlatform: 'windows' }),
      })
      wrapper.vm.$.setupState.handleTypeChange('mac')
      wrapper.vm.$.setupState.confirmOsPlatformChange()
      expect(wrapper.vm.$.setupState.formValue.osPlatform).toBe('mac')
      expect(wrapper.vm.$.setupState.formValue.fileType).toBe('script')
    })

    it('cancelOsPlatformChange: dismisses modal without changing platform', () => {
      const wrapper = mount(PackagesForm, {
        props: baseProps({ osPlatform: 'mac', fileType: 'script' }),
      })
      wrapper.vm.$.setupState.handleTypeChange('windows')
      wrapper.vm.$.setupState.cancelOsPlatformChange()
      expect(wrapper.vm.$.setupState.showOsPlatformConfirmModal).toBe(false)
      expect(wrapper.vm.$.setupState.formValue.osPlatform).toBe('mac')
      expect(wrapper.vm.$.setupState.pendingOsPlatform).toBeNull()
    })
  })

  describe('handleFileTypeChange', () => {
    it('clears files, sharedDriveFilePathSet, both action commands and bumps renderCount', () => {
      const wrapper = mount(PackagesForm, {
        props: baseProps({
          files: [{ realName: 'a.zip' }],
          sharedDriveFilePathSet: ['/x'],
        }),
      })
      const before = wrapper.vm.$.setupState.renderCount
      wrapper.vm.$.setupState.handleFileTypeChange()
      expect(wrapper.vm.$.setupState.formValue.files).toEqual([])
      expect(wrapper.vm.$.setupState.formValue.sharedDriveFilePathSet).toEqual([])
      expect(
        wrapper.vm.$.setupState.formValue.installationAction.commandWithArguments
      ).toBeUndefined()
      expect(
        wrapper.vm.$.setupState.formValue.unInstallationAction.commandWithArguments
      ).toBeUndefined()
      expect(wrapper.vm.$.setupState.renderCount).toBe(before + 1)
    })
  })

  describe('handleFileLocationChange', () => {
    it('clears files and sharedDriveFilePathSet', () => {
      const wrapper = mount(PackagesForm, {
        props: baseProps({
          files: [{ realName: 'a.zip' }],
          sharedDriveFilePathSet: ['/x'],
        }),
      })
      wrapper.vm.$.setupState.handleFileLocationChange()
      expect(wrapper.vm.$.setupState.formValue.files).toEqual([])
      expect(wrapper.vm.$.setupState.formValue.sharedDriveFilePathSet).toEqual([])
    })
  })

  describe('formValue setter', () => {
    it('emits update:modelValue when set', () => {
      const wrapper = mount(PackagesForm, { props: baseProps() })
      wrapper.vm.$.setupState.formValue = { foo: 'bar' }
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('update:modelValue')[0][0]).toEqual({ foo: 'bar' })
    })
  })

  describe('handleFormSubmitted', () => {
    it('emits submit with formValue', () => {
      const wrapper = mount(PackagesForm, {
        props: baseProps({ displayName: 'X' }),
      })
      wrapper.vm.$.setupState.handleFormSubmitted()
      expect(wrapper.emitted('submit')).toBeTruthy()
      expect(wrapper.emitted('submit')[0][0].displayName).toBe('X')
    })
  })

  describe('submit() exposed via defineExpose', () => {
    it('delegates to formRef.submit', () => {
      const wrapper = mount(PackagesForm, { props: baseProps() })
      const submit = vi.fn()
      wrapper.vm.$.setupState.formRef = { submit }
      wrapper.vm.submit()
      expect(submit).toHaveBeenCalled()
    })
  })
  describe('v-model bindings', () => {
    // formValue's getter returns the local `packages` ref, so `v-model="formValue.x"`
    // writes onto that ref; assert through setupState rather than an emitted event.
    const mountForm = (overrides = {}) => mount(PackagesForm, { props: baseProps(overrides) })

    const state = (wrapper) => wrapper.vm.$.setupState.formValue

    const findById = (wrapper, id) =>
      wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)

    it.each([
      ['name-input', 'displayName', 'Chrome 120'],
      ['description-input', 'description', 'Browser package'],
      ['version-input', 'version', '120.0.1'],
    ])('%s FlotoFormItem: update:modelValue writes formValue.%s', async (id, field, value) => {
      const wrapper = mountForm()
      await findById(wrapper, id).vm.$emit('update:modelValue', value)
      expect(state(wrapper)[field]).toBe(value)
    })

    it('ArchitecturePicker: update:modelValue writes formValue.osArchitecture', async () => {
      const wrapper = mountForm()
      await wrapper
        .findComponent({ name: 'ArchitecturePicker' })
        .vm.$emit('update:modelValue', 'x64')
      expect(state(wrapper).osArchitecture).toBe('x64')
    })

    it('VendorPicker: update:modelValue writes formValue.vendorId', async () => {
      const wrapper = mountForm()
      await wrapper.findComponent({ name: 'VendorPicker' }).vm.$emit('update:modelValue', 17)
      expect(state(wrapper).vendorId).toBe(17)
    })

    it('package-type MRadioGroup: update:modelValue writes formValue.fileType and swaps the action block', async () => {
      const wrapper = mountForm({ fileType: 'msi' })
      expect(findById(wrapper, 'msp-file-name-input')).toBeDefined()
      const radios = wrapper.findAllComponents({ name: 'MRadioGroup' })
      await radios[0].vm.$emit('update:modelValue', 'exe')
      expect(state(wrapper).fileType).toBe('exe')
      await wrapper.vm.$nextTick()
      expect(findById(wrapper, 'msp-file-name-input')).toBeUndefined()
      expect(findById(wrapper, 'command-argument-input')).toBeDefined()
    })

    it('package-location MRadioGroup: update:modelValue writes formValue.fileLocation and swaps shared-drive for upload', async () => {
      const wrapper = mountForm({ fileLocation: 'shared_directory' })
      expect(wrapper.findComponent({ name: 'SharedDirectoryPaths' }).exists()).toBe(true)
      const radios = wrapper.findAllComponents({ name: 'MRadioGroup' })
      await radios[1].vm.$emit('update:modelValue', 'local_computer')
      expect(state(wrapper).fileLocation).toBe('local_computer')
      await wrapper.vm.$nextTick()
      expect(findById(wrapper, 'upload-package')).toBeDefined()
    })

    it('SharedDirectoryPaths: update:modelValue writes formValue.sharedDriveFilePathSet', async () => {
      const wrapper = mountForm({ fileLocation: 'shared_directory' })
      await wrapper
        .findComponent({ name: 'SharedDirectoryPaths' })
        .vm.$emit('update:modelValue', ['\\\\srv\\pkg'])
      expect(state(wrapper).sharedDriveFilePathSet).toEqual(['\\\\srv\\pkg'])
    })

    it('FlotoAttachment: update:modelValue writes formValue.files', async () => {
      const wrapper = mountForm({ fileLocation: 'local_computer' })
      await wrapper
        .findComponent({ name: 'FlotoAttachment' })
        .vm.$emit('update:modelValue', [{ id: 1, name: 'pkg.msi' }])
      expect(state(wrapper).files).toEqual([{ id: 1, name: 'pkg.msi' }])
    })

    it.each([
      ['msp-file-name-input', 'installationAction', 'mspFileName', 'patch.msp'],
      ['properties-arguments-input', 'installationAction', 'mspArguments', '/quiet'],
      ['msp-file-name-input-2', 'unInstallationAction', 'mspFileName', 'rollback.msp'],
      ['properties-arguments-input-2', 'unInstallationAction', 'mspArguments', '/norestart'],
    ])(
      '%s FlotoFormItem: update:modelValue writes formValue.%s.%s (msi branch)',
      async (id, action, field, value) => {
        const wrapper = mountForm({ fileType: 'msi' })
        await findById(wrapper, id).vm.$emit('update:modelValue', value)
        expect(state(wrapper)[action][field]).toBe(value)
      }
    )

    it.each([
      ['exe', 'command-argument-input', 'installationAction', 'setup.exe /S'],
      ['exe', 'command-argument-input-2', 'unInstallationAction', 'uninst.exe /S'],
      ['script', 'command-argument-input-3', 'installationAction', 'install.ps1'],
      ['application', 'command-argument-input', 'installationAction', 'open -a App'],
      ['application', 'command-argument-input-2', 'unInstallationAction', 'rm -rf App'],
    ])(
      '%s branch, %s: update:modelValue writes formValue.%s.commandWithArguments',
      async (fileType, id, action, value) => {
        const wrapper = mountForm({ fileType })
        await findById(wrapper, id).vm.$emit('update:modelValue', value)
        expect(state(wrapper)[action].commandWithArguments).toBe(value)
      }
    )

    it.each([
      ['pre-installation-action-input', 'preInstallationAction', 'pre_installation'],
      ['post-installation-action-input', 'postInstallationAction', 'post_installation'],
    ])(
      '%s PrePostInstallationInput: update:modelValue writes formValue.installationAction.%s',
      async (id, field, actionType) => {
        const wrapper = mountForm({ osPlatform: 'windows' })
        const input = wrapper
          .findAllComponents({ name: 'PrePostInstallationInput' })
          .find((c) => c.props('actionType') === actionType)
        await input.vm.$emit('update:modelValue', [{ deployAction: 'run', exitCode: 0 }])
        expect(state(wrapper).installationAction[field]).toEqual([
          { deployAction: 'run', exitCode: 0 },
        ])
      }
    )
  })
})
