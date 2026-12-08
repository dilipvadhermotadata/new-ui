import { describe, it, expect } from 'vitest'
import { shallowMount } from '@vue/test-utils'

import HeaderV2 from '@/modules/computer/components/detail/header-v2.vue'
import DetailHeaderV2 from '@/components/detail-card/detail-header-v2.vue'

const baseResource = { id: 7, name: 'AGT-7', hostName: 'DESKTOP-1', active: true }

function mountHeader(props = {}) {
  return shallowMount(HeaderV2, {
    props: { resource: baseResource, moduleName: 'patch_computers', ...props },
  })
}

const shared = (wrapper) => wrapper.findComponent(DetailHeaderV2)

describe('ComputerDetailHeaderV2 — identity', () => {
  it('pills the endpoint id and titles the host name', () => {
    expect(shared(mountHeader()).props('pillText')).toBe('AGT-7')
    expect(shared(mountHeader()).props('titleText')).toBe('DESKTOP-1')
  })

  // The view route is /computer/:configType/:id, so prev/next and the copyable
  // link both need configType alongside the id.
  it('routes prev/next and copy-link through the computer route with configType', () => {
    expect(shared(mountHeader()).props('routeName')).toBe('computer')
    expect(shared(mountHeader()).props('routeParams')).toEqual({ configType: 'patch_computers' })
  })

  it('keeps the page-store getter keyed by the full moduleName', () => {
    const w = mountHeader({ moduleName: 'vuln_endpoint_scope' })
    expect(shared(w).props('moduleName')).toBe('vuln_endpoint_scope')
    expect(shared(w).props('routeParams')).toEqual({ configType: 'vuln_endpoint_scope' })
  })
})

// Semantic tokens rather than the legacy header's raw hex, so the dot follows
// the active theme like every other status dot on this page.
describe('ComputerDetailHeaderV2 — agent status dot', () => {
  it('is green while the agent is reachable', () => {
    expect(mountHeader().vm.agentStatusColor).toBe('var(--secondary-green)')
  })

  it('is amber once the agent stops reporting', () => {
    expect(mountHeader({ resource: { ...baseResource, active: false } }).vm.agentStatusColor).toBe(
      'var(--secondary-yellow)'
    )
  })
})
