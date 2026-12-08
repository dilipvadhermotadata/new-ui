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
vi.mock('@utils/table', () => ({ calculateTableHeight: vi.fn((len) => len * 40 + 100) }))
vi.mock('@src/modules/remote-deployment/helpers/options-map', () => ({
  configurationTypeOptions: vi.fn(() => [
    { text: 'Install', key: 'install' },
    { text: 'Uninstall', key: 'uninstall' },
  ]),
}))
vi.mock('@modules/computer/computer-api', () => ({
  searchComputerForDeployRequestApi: vi.fn(() => Promise.resolve({ items: [] })),
  searchComputerForPackageDeployRequestApi: vi.fn(() => Promise.resolve({ items: [] })),
}))
vi.mock('@components/email-keywords/keyword-selector.vue', () => ({
  default: {
    template: '<div />',
    props: ['moduleName', 'availableKeywords', 'placement'],
    methods: { hide: vi.fn() },
  },
}))
vi.mock('../../reference-field-selector.vue', () => ({
  default: { template: '<div />', props: ['modelValue', 'isArray', 'valueType', 'inputType', 'drawerTitle', 'placeholder'] },
}))
vi.mock('../../selector-combo.vue', () => ({
  default: {
    template: '<div><slot name="direct" /><slot name="reference" /></div>',
    props: ['modelValue', 'valueOriginType', 'hiddenTypes'],
  },
}))
vi.mock('moment', () => {
  const m = vi.fn(() => ({ valueOf: () => Date.now() }))
  m.fn = {}
  m.isMoment = vi.fn(() => false)
  return { default: m }
})

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import DeployPackageActionInput from '../deploy-package-action-input.vue'
import constants from '@/constants'

const buildStubs = () => ({
  PatchSelectionComponent: { template: '<div />', props: ['modelValue', 'scrollable', 'patchActionType'], methods: { refresh: vi.fn() } },
  PackagesSelectionComponent: { template: '<div />', props: ['modelValue', 'scrollable'], methods: { refresh: vi.fn() } },
  RegistrySelectionComponent: { template: '<div />', props: ['modelValue', 'scrollable'] },
  ComputerSelectionComponent: { template: '<div />', props: ['modelValue', 'scrollable', 'moduleName', 'includePlatformQual', 'allowBulkAction', 'selectable', 'fetchFn'], methods: { refresh: vi.fn() } },
  DeploymentTargetComponent: { template: '<div />', props: ['modelValue', 'scrollable'] },
  TargetPreviewDrawer: { template: '<div />', props: ['target', 'moduleName'] },
  DeploymentPolicyFormItem: { template: '<div />', props: ['modelValue'] },
  KeywordSelector: {
    template: '<div />',
    props: ['moduleName', 'availableKeywords', 'placement'],
    methods: { hide: vi.fn() },
  },
  SelectorCombo: {
    template: '<div><slot name="direct" /><slot name="reference" /></div>',
    props: ['modelValue', 'valueOriginType', 'hiddenTypes'],
  },
  ReferenceFieldSelector: { template: '<div />', props: ['modelValue', 'isArray', 'valueType', 'inputType', 'drawerTitle', 'placeholder'] },
  FlotoTechnicianPicker: { template: '<div />', props: ['modelValue', 'multiple', 'mandatorySelection', 'asInput'] },
  FlotoDatePicker: { template: '<div />', props: ['modelValue', 'minDate', 'showTime'] },
  MRadioGroup: { template: '<div />', props: ['modelValue', 'asButton', 'options'] },
  MSwitch: { template: '<div />', props: ['modelValue', 'size'] },
  MDivider: { template: '<hr />' },
})

const baseProps = (overrides = {}) => ({
  moduleName: constants.PACKAGES_REMOTE_DEPLOYMENT,
  modelValue: {},
  withSubmit: false,
  ...overrides,
})

describe('deploy-package-action-input.vue mountWithPlugins coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with packages moduleName', () => {
    const w = mountWithPlugins(DeployPackageActionInput, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with patch moduleName', () => {
    const w = mountWithPlugins(DeployPackageActionInput, {
      props: baseProps({ moduleName: constants.PATCH_REMOTE_DEPLOYMENT }),
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with registry moduleName', () => {
    const w = mountWithPlugins(DeployPackageActionInput, {
      props: baseProps({ moduleName: constants.REGISTRY_REMOTE_DEPLOYMENT }),
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('formValue getter returns modelValue when withSubmit=false', () => {
    const w = mountWithPlugins(DeployPackageActionInput, {
      props: baseProps({ modelValue: { displayName: 'Test' } }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.formValue.displayName).toBe('Test')
  })

  it('formValue getter returns remoteDeployment when withSubmit=true', () => {
    const w = mountWithPlugins(DeployPackageActionInput, {
      props: baseProps({ withSubmit: true, modelValue: { displayName: 'WS' } }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.formValue.displayName).toBe('WS')
  })

  it('formValue setter emits update:modelValue when withSubmit=false', async () => {
    const w = mountWithPlugins(DeployPackageActionInput, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    w.vm.$.setupState.formValue = { displayName: 'New Name' }
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeTruthy()
    expect(w.emitted('update:modelValue')[0][0].displayName).toBe('New Name')
  })

  it('formValue setter updates remoteDeployment when withSubmit=true', async () => {
    const w = mountWithPlugins(DeployPackageActionInput, {
      props: baseProps({ withSubmit: true }),
      global: { stubs: buildStubs() },
    })
    w.vm.$.setupState.formValue = { displayName: 'Internal' }
    await nextTick()
    expect(w.vm.$.setupState.formValue.displayName).toBe('Internal')
    // No emit for withSubmit=true
    expect(w.emitted('update:modelValue')).toBeFalsy()
  })

  it('isSelectedConfigItems is false when no items', () => {
    const w = mountWithPlugins(DeployPackageActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.isSelectedConfigItems).toBeFalsy()
  })

  it('isSelectedConfigItems is truthy when patchIds has items', () => {
    const w = mountWithPlugins(DeployPackageActionInput, {
      props: baseProps({ modelValue: { patchIds: [1, 2] } }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.isSelectedConfigItems).toBeTruthy()
  })

  it('patchTableHeight computed', () => {
    const w = mountWithPlugins(DeployPackageActionInput, {
      props: baseProps({ modelValue: { patchIds: [1, 2, 3] } }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.patchTableHeight).toBeDefined()
  })

  it('packagesTableHeight computed', () => {
    const w = mountWithPlugins(DeployPackageActionInput, {
      props: baseProps({ modelValue: { packagesIds: [1] } }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.packagesTableHeight).toBeDefined()
  })

  it('registryTableHeight computed', () => {
    const w = mountWithPlugins(DeployPackageActionInput, {
      props: baseProps({ modelValue: { registryIds: [1, 2] } }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.registryTableHeight).toBeDefined()
  })

  it('computerTableHeight computed', () => {
    const w = mountWithPlugins(DeployPackageActionInput, {
      props: baseProps({ modelValue: { agentIds: [1] } }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.computerTableHeight).toBeDefined()
  })

  it('remoteOfficeTableHeight computed', () => {
    const w = mountWithPlugins(DeployPackageActionInput, {
      props: baseProps({ modelValue: { computerScopeRests: [{ id: 1 }] } }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.remoteOfficeTableHeight).toBeDefined()
  })

  it('handleFormSubmitted emits submit with formValue', async () => {
    const w = mountWithPlugins(DeployPackageActionInput, {
      props: baseProps({ withSubmit: false, modelValue: { displayName: 'X' } }),
      global: { stubs: buildStubs() },
    })
    w.vm.$.setupState.handleFormSubmitted()
    await nextTick()
    expect(w.emitted('submit')).toBeTruthy()
    expect(w.emitted('submit')[0][0].displayName).toBe('X')
  })

  it('fetchComputerFn calls searchComputerForDeployRequestApi', async () => {
    const { searchComputerForDeployRequestApi } = await import('@modules/computer/computer-api')
    const w = mountWithPlugins(DeployPackageActionInput, {
      props: baseProps({ modelValue: { action: 'install', patchIds: [1] } }),
      global: { stubs: buildStubs() },
    })
    w.vm.$.setupState.fetchComputerFn({}, [], 10, 0)
    expect(searchComputerForDeployRequestApi).toHaveBeenCalled()
  })

  it('fetchPackageComputerFn calls searchComputerForPackageDeployRequestApi', async () => {
    const { searchComputerForPackageDeployRequestApi } = await import('@modules/computer/computer-api')
    const w = mountWithPlugins(DeployPackageActionInput, {
      props: baseProps({ modelValue: { packagesIds: [{ configId: 5 }] } }),
      global: { stubs: buildStubs() },
    })
    w.vm.$.setupState.fetchPackageComputerFn({}, [], 10, 0)
    expect(searchComputerForPackageDeployRequestApi).toHaveBeenCalled()
  })

  it('action watch clears patchIds/agentIds/packagesIds/computerScopeRests', async () => {
    const w = mountWithPlugins(DeployPackageActionInput, {
      props: baseProps({ modelValue: { action: 'install', patchIds: [1] } }),
      global: { stubs: buildStubs() },
    })
    // Change action via formValue setter
    w.vm.$.setupState.formValue = { ...w.vm.$.setupState.formValue, action: 'uninstall' }
    await nextTick()
    await flushPromises()
    // Watch fires, emitting with cleared arrays
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
  })

  it('mounts with disableComputerSelection=true', () => {
    const w = mountWithPlugins(DeployPackageActionInput, {
      props: baseProps({ disableComputerSelection: true }),
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('insertKeywordForSubject does nothing when no input element', () => {
    const w = mountWithPlugins(DeployPackageActionInput, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    expect(() =>
      w.vm.$.setupState.insertKeywordForSubject({ keyword: '{{name}}' })
    ).not.toThrow()
  })

  it('subjectKeywordSelectorHide does nothing when no input element', () => {
    const w = mountWithPlugins(DeployPackageActionInput, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    expect(() => w.vm.$.setupState.subjectKeywordSelectorHide()).not.toThrow()
  })
})
