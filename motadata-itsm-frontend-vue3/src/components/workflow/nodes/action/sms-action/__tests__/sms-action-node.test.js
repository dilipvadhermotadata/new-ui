import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    // keep `users` interpolation visible so description assertions can see it
    t: (k, params) => (params && params.users ? `${k} ${params.users}` : k),
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))
vi.mock('@state/keyword/api', () => ({
  getServiceCatalogKeywordsApi: vi.fn(() => Promise.resolve({ keywords: [] })),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import SmsActionNode from '../sms-action-node.vue'

const buildProvide = (moduleName = 'request') => ({
  canvasContext: {
    selectedNode: {
      moduleName,
      attributes: {
        nodeActionCategory: { key: 'smsAction' },
        nodeActionPropKey: 'send_a_sms',
      },
    },
    actionNodeSupportedActions: {
      smsAction: [{ key: 'send_a_sms', value: 'send_a_sms' }],
    },
  },
  workflowContext: { workflow: { moduleName }, subModuleName: '' },
})

describe('sms-action-node.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required modelValue', () => {
    const w = shallowMountWithPlugins(SmsActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with showLabels and useSmsContent', () => {
    const w = shallowMountWithPlugins(SmsActionNode, {
      props: {
        modelValue: { actions: [{}] },
        showLabels: true,
        useSmsContent: true,
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with asset module and subModuleName', () => {
    const provide = buildProvide('asset')
    provide.workflowContext.subModuleName = 'asset_hardware'
    const w = shallowMountWithPlugins(SmsActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with formData containing contactNumbers', () => {
    const w = shallowMountWithPlugins(SmsActionNode, {
      props: {
        modelValue: {
          actions: [{ contactNumber: ['1234567890', '0987654321'] }],
        },
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(SmsActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { actions: [{ x: 1 }] })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ actions: [{ x: 1 }] }])
  })

  it('emits description-change', () => {
    const w = shallowMountWithPlugins(SmsActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('description-change', 'desc')
    expect(w.emitted('description-change')[0]).toEqual(['desc'])
  })

  describe('reference description formatting', () => {
    const TOKEN = '$.ReferenceValueRest.{{node-1.requester.contactNo}}'

    const mountNode = (action = {}) => {
      const provide = buildProvide()
      provide.canvasContext.allNodes = [{ nodeIdentifier: 'node-1', title: 'Trigger' }]
      return shallowMountWithPlugins(SmsActionNode, {
        props: { modelValue: { actions: [action] } },
        global: { provide },
      })
    }

    it('displayValue keeps plain numbers as-is', () => {
      const s = mountNode().vm.$.setupState
      expect(s.displayValue('1234567890')).toBe('1234567890')
    })

    it('displayValue formats a reference token with node title and path', () => {
      const s = mountNode().vm.$.setupState
      expect(s.displayValue(TOKEN)).toBe('reference (Trigger > requester > contactNo)')
    })

    it('buildToDescription joins direct numbers and formatted references', () => {
      const s = mountNode({ contactNumber: ['1234', TOKEN] }).vm.$.setupState
      expect(s.buildToDescription()).toBe(
        'send_email_list 1234, reference (Trigger > requester > contactNo)'
      )
    })

    it('buildToDescription handles a bare string token (legacy shape)', () => {
      const s = mountNode({ contactNumber: TOKEN }).vm.$.setupState
      expect(s.buildToDescription()).toBe(
        'send_email_list reference (Trigger > requester > contactNo)'
      )
    })

    it('buildToDescription falls back to base when empty', () => {
      const s = mountNode({ contactNumber: [] }).vm.$.setupState
      expect(s.buildToDescription()).toBe('send_a_sms')
    })

    it('description-change never exposes the raw token (watch path)', async () => {
      const w = mountNode({ contactNumber: ['1234'] })
      // let onMounted's nextTick flip isInitializing off
      await nextTick()
      await nextTick()
      await w.setProps({ modelValue: { actions: [{ contactNumber: [TOKEN] }] } })
      await nextTick()
      const emitted = w.emitted('description-change')
      expect(emitted).toBeTruthy()
      const desc = emitted.at(-1)[0]
      expect(desc).toBe('send_email_list reference (Trigger > requester > contactNo)')
      expect(desc).not.toContain('$.ReferenceValueRest')
    })
  })
})
