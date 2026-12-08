import { describe, it, expect } from 'vitest'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import PlatformStatusCard from '../platform-status-card.vue'

const block = (total) => ({ statusdata: { successful: total, total }, successRate: '100.00' })

const mount = (props = {}) =>
  shallowMountWithPlugins(PlatformStatusCard, {
    props: { moduleName: 'patch_remote_deployment', ...props },
  })

describe('analytics-tab/platform-status-card.vue', () => {
  it('orders platforms windows, mac, unix and skips absent ones', () => {
    const w = mount({ platformSummary: { unix: block(2), windows: block(6) } })
    expect(w.vm.$.setupState.platforms.map((p) => p.key)).toEqual(['windows', 'unix'])
  })

  it('keeps unknown platform keys after the known three', () => {
    const w = mount({ platformSummary: { other: block(1), mac: block(3) } })
    expect(w.vm.$.setupState.platforms.map((p) => p.key)).toEqual(['mac', 'other'])
  })

  it('titles the card per deployment type', () => {
    expect(mount().vm.$.setupState.title).toBe('os_wise_patching_status')
    expect(mount({ moduleName: 'registry_remote_deployment' }).vm.$.setupState.title).toBe(
      'os_wise_registry_status'
    )
    expect(mount({ moduleName: 'packages_remote_deployment' }).vm.$.setupState.title).toBe(
      'os_wise_packages_status'
    )
  })

  it('renders nothing but the empty marker without platforms', () => {
    expect(mount().vm.$.setupState.platforms).toEqual([])
  })
})
