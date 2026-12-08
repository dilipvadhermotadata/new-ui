import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt(${v})` }))
vi.mock('@constants', () => ({ default: { PATCH: 'patch' } }))

const { availableModules } = vi.hoisted(() => ({ availableModules: { value: ['patch'] } }))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules }),
}))

import PrimaryRowV2 from '@/modules/computer/components/detail/primary-row-v2.vue'

function mountRow(resource = {}, licenses = ['patch']) {
  availableModules.value = licenses
  return shallowMount(PrimaryRowV2, { props: { resource } })
}

const entries = (wrapper) => wrapper.findComponent({ name: 'DetailMetaRow' }).props('entries')
const entry = (wrapper, key) => entries(wrapper).find((e) => e.key === key)
const tags = (wrapper) => wrapper.findComponent({ name: 'DetailMetaRow' }).props('tags')

describe('ComputerPrimaryRowV2 — system health', () => {
  it('renders the health state with the shared dot color', () => {
    const e = entry(mountRow({ healthType: 'highly_vulnerable' }), 'healthType')
    expect(e.value).toBe('highly_vulnerable')
    expect(e.color).toBe('var(--secondary-red)')
  })

  it('shows --- when the endpoint has no health state yet', () => {
    expect(entry(mountRow({}), 'healthType').value).toBe('---')
  })

  // Health is a patch-module concept; the legacy primary row gated it the same way.
  it('drops the health entry entirely without a patch license', () => {
    expect(entry(mountRow({ healthType: 'healthy' }, []), 'healthType')).toBeUndefined()
  })
})

describe('ComputerPrimaryRowV2 — always-present entries', () => {
  it('renders the identity fields the legacy primary row carried', () => {
    const w = mountRow({
      ipAddress: '10.0.0.4',
      osName: 'Windows 11',
    })
    expect(entry(w, 'osName').value).toBe('Windows 11')
    expect(entry(w, 'ipAddress').value).toBe('10.0.0.4')
  })

  it('no longer carries osVersion, architecture, servicePack or lastPatchScanTime', () => {
    const w = mountRow({
      osVersion: '23H2',
      architecture: 'bit_64',
      servicePack: 'SP2',
      lastPatchScanTime: 500,
    })
    ;['osVersion', 'architecture', 'servicePack', 'lastPatchScanTime'].forEach((key) =>
      expect(entry(w, key)).toBeUndefined()
    )
  })

  it('keeps the entries with --- rather than dropping them when unset', () => {
    const w = mountRow({})
    ;['osName', 'ipAddress'].forEach((key) => expect(entry(w, key).value).toBe('---'))
  })
})

describe('ComputerPrimaryRowV2 — missing patch + reboot required', () => {
  it('gates missingPatch behind the patch license', () => {
    expect(entry(mountRow({ missingPatch: 3 }, ['patch']), 'missingPatch').value).toBe('3')
    expect(entry(mountRow({ missingPatch: 3 }, []), 'missingPatch')).toBeUndefined()
  })

  // A pending reboot is a red pill, never a Yes/No field in the strip.
  it('shows reboot required as a red pill only when a reboot is due', () => {
    const due = mountRow({ rebootRequired: true }, ['patch'])
    expect(entry(due, 'rebootRequired')).toBeUndefined()
    expect(tags(due)).toEqual([
      { key: 'rebootRequired', label: 'reboot_required', tone: 'danger', icon: 'rotate-ccw' },
    ])
    expect(tags(mountRow({ rebootRequired: false }, ['patch']))).toEqual([])
  })

  it('drops the reboot pill without a patch license', () => {
    expect(tags(mountRow({ rebootRequired: true }, []))).toEqual([])
  })

  it('paints a non-zero missing count red', () => {
    const w = mountRow({ missingPatch: 5 })
    expect(entry(w, 'missingPatch').valueStyle).toEqual({ color: 'var(--secondary-red)' })
  })

  it('leaves valueStyle unset when there are no missing patches', () => {
    const w = mountRow({ missingPatch: 0 })
    expect(entry(w, 'missingPatch').valueStyle).toBeUndefined()
  })
})

describe('ComputerPrimaryRowV2 — last scan', () => {
  it('renders the last refresh call time under the last_scan label', () => {
    const e = entry(mountRow({ lastRefreshCallTime: 500 }), 'lastRefreshCallTime')
    expect(e.value).toBe('dt(500)')
    expect(e.label).toBe('last_scan')
  })

  it('shows --- when the endpoint has never been scanned', () => {
    expect(entry(mountRow({}), 'lastRefreshCallTime').value).toBe('---')
  })
})
