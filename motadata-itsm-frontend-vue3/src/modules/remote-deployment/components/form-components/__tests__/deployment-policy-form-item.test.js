import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'

const { readDeploymentPoliciesApi } = vi.hoisted(() => ({
  readDeploymentPoliciesApi: vi.fn(),
}))

vi.mock('@modules/patch-management/api/deployment-policy-api', () => ({
  readDeploymentPoliciesApi: (...a) => readDeploymentPoliciesApi(...a),
}))
vi.mock('@/modules/patch-management/views/deployment-policy-configuration/deployment-policy-form.vue', () => ({
  default: { name: 'DeploymentPolicyForm', template: '<div class="stub-DeploymentPolicyForm" />' },
}))
vi.mock('@components/data-picker/deployment-policy-picker.vue', () => ({
  default: { name: 'DeploymentPolicyPicker', template: '<div class="stub-DeploymentPolicyPicker" />' },
}))

import DeploymentPolicyFormItem from '../deployment-policy-form-item.vue'

describe('form-components/deployment-policy-form-item.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    readDeploymentPoliciesApi.mockResolvedValue({ id: 5, name: 'policy-5' })
  })

  it('mounts with no modelValue', () => {
    const w = shallowMountWithPlugins(DeploymentPolicyFormItem)
    expect(w.exists()).toBe(true)
  })

  it('mounts with numeric modelValue', () => {
    const w = shallowMountWithPlugins(DeploymentPolicyFormItem, { props: { modelValue: 5 } })
    expect(w.vm.$.setupState.deploymentPolicyId).toBe(5)
  })

  it('deploymentPolicyId set emits "update:modelValue"', () => {
    const w = shallowMountWithPlugins(DeploymentPolicyFormItem, { props: { modelValue: 1 } })
    w.vm.$.setupState.deploymentPolicyId = 99
    expect(w.emitted('update:modelValue')[0]).toEqual([99])
  })

  it('trigger fetches the policy and opens the drawer with form data', async () => {
    const w = shallowMountWithPlugins(DeploymentPolicyFormItem, { props: { modelValue: 5 } })
    expect(w.vm.$.setupState.isDrawerOpen).toBe(false)
    w.vm.$.setupState.trigger()
    await flushPromises()
    expect(readDeploymentPoliciesApi).toHaveBeenCalledWith({ id: 5 })
    expect(w.vm.$.setupState.isDrawerOpen).toBe(true)
    expect(w.vm.$.setupState.fromData).toMatchObject({ id: 5, name: 'policy-5' })
  })

  it('cancelAction closes the drawer', async () => {
    const w = shallowMountWithPlugins(DeploymentPolicyFormItem, { props: { modelValue: 1 } })
    w.vm.$.setupState.isDrawerOpen = true
    w.vm.$.setupState.cancelAction()
    expect(w.vm.$.setupState.isDrawerOpen).toBe(false)
  })
})
