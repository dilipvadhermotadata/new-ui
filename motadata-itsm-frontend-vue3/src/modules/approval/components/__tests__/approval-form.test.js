import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@constants', () => ({
  default: {
    SERVICE_CATALOG: 'service-catalog',
    ASSET: 'asset',
    ASSET_UPDATE: 'asset-update',
    ASSET_HARDWARE: 'asset-hardware',
    ASSET_NON_IT: 'asset-non-it',
  },
}))

vi.mock('@modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: {
    'asset-hardware': 'hardware',
    'asset-non-it': 'non-it',
  },
}))

vi.mock('@components/qualification/qualification-list.vue', () => ({
  default: { name: 'QualificationList', template: '<div />' },
}))

vi.mock('@components/approval/components/approval-action-list.vue', () => ({
  default: { name: 'ApprovalActionList', template: '<div />' },
}))

vi.mock('@components/approval/config', () => ({
  default: { MAX_LEVEL: 10 },
}))

vi.mock('../../helper/approval-available-modules', () => ({
  approvalAvailableModules: [],
}))

import ApprovalForm from '../approval-form.vue'

const baseProps = () => ({
  defaultValue: {
    name: 'a',
    moduleName: 'asset',
    qualifications: { groups: [], operators: [] },
    actions: [],
  },
  supportData: { qualifications: [{ a: 1 }], actions: [{ a: 1 }] },
  processing: false,
  backRoute: { path: '/' },
})

describe('ApprovalForm', () => {
  it('mounts', () => {
    const wrapper = shallowMount(ApprovalForm, { props: baseProps() })
    expect(wrapper.exists()).toBe(true)
  })

  it('maxApproval equals 10', () => {
    const wrapper = shallowMount(ApprovalForm, { props: baseProps() })
    expect(wrapper.vm.$.setupState.maxApproval).toBe(10)
  })

  it('showModuleSelection true when not service-catalog', () => {
    const wrapper = shallowMount(ApprovalForm, { props: baseProps() })
    expect(wrapper.vm.$.setupState.showModuleSelection).toBe(true)
  })

  it('showModuleSelection false for service-catalog', () => {
    const p = baseProps()
    p.defaultValue.moduleName = 'service-catalog'
    const wrapper = shallowMount(ApprovalForm, { props: p })
    expect(wrapper.vm.$.setupState.showModuleSelection).toBe(false)
  })

  it('qualificationOptions reads supportData', () => {
    const wrapper = shallowMount(ApprovalForm, { props: baseProps() })
    expect(wrapper.vm.$.setupState.qualificationOptions).toEqual([{ a: 1 }])
  })

  it('passes the catalog item id to the conditions', () => {
    const p = baseProps()
    p.defaultValue.parentId = 3
    const list = shallowMount(ApprovalForm, { props: p }).findComponent({
      name: 'QualificationList',
    })
    expect(list.vm.$attrs['parent-id'] ?? list.vm.$attrs.parentId).toBe(3)
  })

  it('actionOptions reads supportData', () => {
    const wrapper = shallowMount(ApprovalForm, { props: baseProps() })
    expect(wrapper.vm.$.setupState.actionOptions).toEqual([{ a: 1 }])
  })

  it('availableAssetType undefined when not asset', () => {
    const wrapper = shallowMount(ApprovalForm, { props: baseProps() })
    expect(wrapper.vm.$.setupState.availableAssetType).toBeUndefined()
  })

  it('availableAssetType resolved when assetTypeModuleName set', () => {
    const p = baseProps()
    p.defaultValue.assetTypeModuleName = 'asset-hardware'
    const wrapper = shallowMount(ApprovalForm, { props: p })
    expect(wrapper.vm.$.setupState.availableAssetType).toBe('hardware')
  })

  it('triggerSubmit calls flotoFormRef.submit', () => {
    const wrapper = shallowMount(ApprovalForm, { props: baseProps() })
    const submit = vi.fn()
    wrapper.vm.$.setupState.flotoFormRef = { submit }
    wrapper.vm.$.setupState.triggerSubmit()
    expect(submit).toHaveBeenCalled()
  })

  it('triggerSubmit handles null ref', () => {
    const wrapper = shallowMount(ApprovalForm, { props: baseProps() })
    wrapper.vm.$.setupState.flotoFormRef = null
    expect(() => wrapper.vm.$.setupState.triggerSubmit()).not.toThrow()
  })

  it('handleSubmit emits save with collected qualifications', () => {
    const wrapper = shallowMount(ApprovalForm, { props: baseProps() })
    wrapper.vm.$.setupState.qualificationList = {
      collectQualifications: () => ({ groups: [{ a: 1 }] }),
    }
    wrapper.vm.$.setupState.handleSubmit()
    expect(wrapper.emitted('save')).toBeTruthy()
    expect(wrapper.emitted('save')[0][0].qualifications.groups).toEqual([{ a: 1 }])
  })

  it('resetFormData clears actions and emits module-change', () => {
    const wrapper = shallowMount(ApprovalForm, { props: baseProps() })
    wrapper.vm.$.setupState.resetFormData()
    expect(wrapper.vm.$.setupState.approval.actions).toEqual([])
    expect(wrapper.emitted('module-change')).toBeTruthy()
  })

  it('handleAssetTypeModuleNameChange clears actions and emits', () => {
    const wrapper = shallowMount(ApprovalForm, { props: baseProps() })
    wrapper.vm.$.setupState.handleAssetTypeModuleNameChange()
    expect(wrapper.vm.$.setupState.approval.actions).toEqual([])
    expect(wrapper.emitted('asset-type-module-change')).toBeTruthy()
  })
})
