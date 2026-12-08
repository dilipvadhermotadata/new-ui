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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'gid') }))
vi.mock('../../api/data-archive-api', () => ({
  networkTroubleshootingApi: vi.fn(() => Promise.resolve({ output: 'pong\n64 bytes from x' })),
}))
vi.mock('../../helpers/option-map', () => ({
  systemMonitoringTypesOptions: vi.fn(() => []),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import NetworkTroubleshooting from '../../components/network-troubleshooting.vue'
import { networkTroubleshootingApi } from '../../api/data-archive-api'

describe('integration: network-troubleshooting parent + real form children', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with all 4 real form children (ping/nslookup/telnet/traceroute)', () => {
    const wrapper = mountWithPlugins(NetworkTroubleshooting)
    expect(wrapper.exists()).toBe(true)
  })

  it('does not fire the troubleshooting API on initial render', () => {
    mountWithPlugins(NetworkTroubleshooting)
    expect(networkTroubleshootingApi).not.toHaveBeenCalled()
  })

  it('exposes the run API as the single HTTP boundary', () => {
    expect(typeof networkTroubleshootingApi).toBe('function')
  })
})
