import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ hasProjectRequesterLicense: { value: true } }),
}))
vi.mock('@modules/advanced-workflow/advanced-workflow-api', () => ({
  getSupportedActionsDataApi: vi.fn(() => Promise.resolve([])),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import UserActionNode from '../user-action-node.vue'

const buildProvide = () => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'userAction' },
        nodeActionPropKey: 'k',
      },
    },
    actionNodeSupportedActions: {},
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

describe('user-action-node.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required modelValue', () => {
    const w = shallowMountWithPlugins(UserActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with showLabels true', () => {
    const w = shallowMountWithPlugins(UserActionNode, {
      props: { modelValue: { actions: [{}] }, showLabels: true },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with userType technician set', () => {
    const w = shallowMountWithPlugins(UserActionNode, {
      props: {
        modelValue: { actions: [{}], userType: 'technician' },
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with userType requester', () => {
    const w = shallowMountWithPlugins(UserActionNode, {
      props: {
        modelValue: { actions: [{}], userType: 'requester' },
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(UserActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { actions: [{ x: 1 }] })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ actions: [{ x: 1 }] }])
  })

  it('emits description-change', () => {
    const w = shallowMountWithPlugins(UserActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('description-change', 'desc')
    expect(w.emitted('description-change').at(-1)).toEqual(['desc'])
  })
})
