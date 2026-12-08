/**
 * Test type: Component
 * Covers: modules/asset-management/components/asset-configuration/detail/primary-row-v2.vue
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/modules/patch-management/api/deployment-policy-api', () => ({
  getDeploymentPoliciesApi: vi.fn(() => Promise.resolve({ items: [] })),
}))
vi.mock('@/components/detail-card/detail-meta-row.vue', () => ({
  default: { name: 'DetailMetaRow', props: ['entries', 'tags'], template: '<div />' },
}))

import { useDeploymentPolicyStore } from '@/state/deployment-policy/deploymentPolicyStore'
import PrimaryRowV2 from '@/modules/asset-management/components/asset-configuration/detail/primary-row-v2.vue'

const row = (resource) =>
  mount(PrimaryRowV2, { props: { resource } }).findComponent({ name: 'DetailMetaRow' })

describe('AssetConfigurationPrimaryRowV2', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    const store = useDeploymentPolicyStore()
    store.policies = [{ id: 3, name: 'Weekend' }]
    store.loaded = true
  })

  it('shows the legacy primary row fields in order', () => {
    const entries = row({
      remoteDeployStage: 'completed',
      origin: 'manual',
      deploymentPolicyId: 3,
      installAfterTime: 1,
      expireTime: 2,
    }).props('entries')
    expect(entries.map((e) => [e.key, e.label, e.value])).toEqual([
      ['remoteDeployStage', 'status', 'Completed'],
      ['origin', 'task_type', 'manual'],
      ['deploymentPolicyId', 'deployment_policy', 'Weekend'],
      ['installAfterTime', 'install_after', 'dt:1'],
      ['expireTime', 'expiry_date', 'dt:2'],
    ])
    expect(entries[0].color).toBe('var(--secondary-green)')
  })

  it("prints '---' for unset values", () => {
    const values = row({})
      .props('entries')
      .map((e) => e.value)
    expect(values).toEqual(['---', '---', '---', '---', '---'])
  })

  it('closes the row with the configuration type tag', () => {
    expect(row({}).props('tags')).toEqual([])
    expect(row({ assetConfiguration: 'usb' }).props('tags')).toEqual([
      {
        key: 'assetConfiguration',
        label: 'asset_configuration_type_configuration',
        tone: 'warning',
      },
    ])
  })
})
