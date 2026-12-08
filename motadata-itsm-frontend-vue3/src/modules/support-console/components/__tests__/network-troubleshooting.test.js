import { describe, it, expect, vi, beforeEach } from 'vitest'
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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'gid') }))

vi.mock('@modules/organization/helpers/option-map', () => ({
  networkTroubleshootingOptions: vi.fn(() => [
    { text: 'Ping', value: 'ping' },
    { text: 'Telnet', value: 'telnet' },
    { text: 'Traceroute', value: 'traceroute' },
    { text: 'NSLookup', value: 'nslookup' },
  ]),
}))

const mockNetworkApi = vi.fn()
vi.mock('@modules/support-console/api/data-archive-api.js', () => ({
  networkTroubleshootingApi: (...a) => mockNetworkApi(...a),
}))

vi.mock('../ping-form.vue', () => ({
  default: { name: 'PINGForm', template: '<div />', props: ['modelValue'] },
}))
vi.mock('../telnet-form.vue', () => ({
  default: { name: 'TELNETForm', template: '<div />', props: ['modelValue'] },
}))
vi.mock('../traceroute-form.vue', () => ({
  default: { name: 'TRACEROUTEForm', template: '<div />', props: ['modelValue'] },
}))
vi.mock('../nslookup-form.vue', () => ({
  default: { name: 'NSLOOKUPForm', template: '<div />', props: ['modelValue'] },
}))

import { mount } from '@vue/test-utils'
import NetworkTroubleshooting from '../network-troubleshooting.vue'

const stubs = {
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MButton: { template: '<button><slot /></button>' },
  MRadioGroup: { template: '<div />', props: ['options', 'modelValue'] },
  MDivider: { template: '<hr />' },
  FlotoForm: {
    template: '<form><slot /><slot name="submit" /></form>',
    emits: ['submit', 'reset'],
  },
  FlotoFormItem: { template: '<div><slot /></div>' },
}

describe('network-troubleshooting.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockNetworkApi.mockResolvedValue({ commandoutput: ['line1', 'line2'] })
  })

  it('mounts', () => {
    const w = mount(NetworkTroubleshooting, { global: { stubs } })
    expect(w.exists()).toBe(true)
  })

  it('defaults command to ping', () => {
    const w = mount(NetworkTroubleshooting, { global: { stubs } })
    expect(w.vm.$.setupState.formData.command).toBe('ping')
  })

  it('networkTroubleshootingOptionsData exposes 4 options', () => {
    const w = mount(NetworkTroubleshooting, { global: { stubs } })
    expect(w.vm.$.setupState.networkTroubleshootingOptionsData).toHaveLength(4)
  })

  describe('command-change watcher', () => {
    it('switches to telnet → resets to telnet form data', async () => {
      const w = mount(NetworkTroubleshooting, { global: { stubs } })
      w.vm.$.setupState.formData.command = 'telnet'
      await w.vm.$nextTick()
      expect(w.vm.$.setupState.formData.command).toBe('telnet')
      expect(w.vm.$.setupState.formData.hostName).toBe('')
      expect(w.vm.$.setupState.formData.port).toBe(0)
    })

    it('switches to traceroute → resets to hostName-only', async () => {
      const w = mount(NetworkTroubleshooting, { global: { stubs } })
      w.vm.$.setupState.formData.command = 'traceroute'
      await w.vm.$nextTick()
      expect(w.vm.$.setupState.formData.hostName).toBe('')
    })

    it('switches to nslookup → resets to hostName-only', async () => {
      const w = mount(NetworkTroubleshooting, { global: { stubs } })
      w.vm.$.setupState.formData.command = 'nslookup'
      await w.vm.$nextTick()
      expect(w.vm.$.setupState.formData.hostName).toBe('')
    })

    it('switches back to ping → resets to ping form data', async () => {
      const w = mount(NetworkTroubleshooting, { global: { stubs } })
      w.vm.$.setupState.formData.command = 'telnet'
      await w.vm.$nextTick()
      w.vm.$.setupState.formData.command = 'ping'
      await w.vm.$nextTick()
      expect(w.vm.$.setupState.formData.retryCount).toBe(0)
      expect(w.vm.$.setupState.formData.timeout).toBe(0)
    })
  })

  describe('renders correct sub-form by command', () => {
    it.each([
      ['ping', 'PINGForm'],
      ['telnet', 'TELNETForm'],
      ['traceroute', 'TRACEROUTEForm'],
      ['nslookup', 'NSLOOKUPForm'],
    ])('command=%s renders %s', async (cmd, name) => {
      const w = mount(NetworkTroubleshooting, { global: { stubs } })
      w.vm.$.setupState.formData.command = cmd
      await w.vm.$nextTick()
      expect(w.findComponent({ name }).exists()).toBe(true)
    })
  })

  describe('handleSubmit', () => {
    it('calls API and stores commandoutput', async () => {
      const w = mount(NetworkTroubleshooting, { global: { stubs } })
      w.vm.$.setupState.handleSubmit()
      expect(w.vm.$.setupState.processing).toBe(true)
      await flushPromises()
      expect(mockNetworkApi).toHaveBeenCalled()
      expect(w.vm.$.setupState.commandoutput).toEqual(['line1', 'line2'])
      expect(w.vm.$.setupState.processing).toBe(false)
    })

    it('clears processing even when the API call fails, so the spinner does not run forever (TFS-46134)', async () => {
      const swallow = () => {}
      process.on('unhandledRejection', swallow)
      try {
        mockNetworkApi.mockRejectedValueOnce(new Error('network diagnosis failed'))
        const w = mount(NetworkTroubleshooting, { global: { stubs } })
        w.vm.$.setupState.handleSubmit().catch(() => {})
        expect(w.vm.$.setupState.processing).toBe(true)
        await flushPromises()
        expect(w.vm.$.setupState.processing).toBe(false)
      } finally {
        process.off('unhandledRejection', swallow)
      }
    })
  })

  describe('handleReset', () => {
    it('resets formData to ping defaults and clears commandoutput', () => {
      const w = mount(NetworkTroubleshooting, { global: { stubs } })
      w.vm.$.setupState.formData = { command: 'telnet', hostName: 'h' }
      w.vm.$.setupState.commandoutput = ['x']
      w.vm.$.setupState.handleReset()
      expect(w.vm.$.setupState.formData.command).toBe('ping')
      expect(w.vm.$.setupState.formData.retryCount).toBe(0)
      expect(w.vm.$.setupState.commandoutput).toEqual([])
    })
  })

  describe('resetForm', () => {
    it('spreads passed data into formData and clears output', () => {
      const w = mount(NetworkTroubleshooting, { global: { stubs } })
      w.vm.$.setupState.commandoutput = ['some output']
      w.vm.$.setupState.resetForm({ command: 'ping', custom: 'val' })
      expect(w.vm.$.setupState.formData.custom).toBe('val')
      expect(w.vm.$.setupState.commandoutput).toEqual([])
    })
  })
})
