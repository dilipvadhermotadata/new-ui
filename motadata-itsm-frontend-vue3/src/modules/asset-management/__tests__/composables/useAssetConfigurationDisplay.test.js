/**
 * Test type: Unit
 * Covers: modules/asset-management/composables/useAssetConfigurationDisplay.js
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, a) => (a ? `${k}:${JSON.stringify(a)}` : k), tc: (k) => `tc:${k}` }),
}))
const { getDeploymentPoliciesApi } = vi.hoisted(() => ({
  getDeploymentPoliciesApi: vi.fn(() => Promise.resolve({ items: [{ id: 3, name: 'Weekend' }] })),
}))
vi.mock('@/modules/patch-management/api/deployment-policy-api', () => ({
  getDeploymentPoliciesApi,
}))

import { flushPromises } from '@vue/test-utils'
import { useAssetConfigurationDisplay } from '@/modules/asset-management/composables/useAssetConfigurationDisplay'

describe('useAssetConfigurationDisplay', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('loads the deployment policies once and resolves the policy name', async () => {
    const resource = ref({ deploymentPolicyId: 3 })
    const d = useAssetConfigurationDisplay(resource)
    useAssetConfigurationDisplay(resource)
    await flushPromises()
    expect(getDeploymentPoliciesApi).toHaveBeenCalledTimes(1)
    expect(d.deploymentPolicyLabel.value).toBe('Weekend')
  })

  it('labels and colours the stage from the remote deployment map', () => {
    const d = useAssetConfigurationDisplay(ref({ remoteDeployStage: 'cancelled' }))
    expect(d.stageLabel.value).toBe('Cancelled')
    expect(d.stageColor.value).toBe('var(--secondary-red)')
  })

  it('prints the task type through tc, as legacy did', () => {
    expect(useAssetConfigurationDisplay(ref({ origin: 'manual' })).originLabel.value).toBe(
      'tc:manual'
    )
  })

  it('builds the configuration type tag text only when set', () => {
    expect(useAssetConfigurationDisplay(ref({})).configurationTypeLabel.value).toBeUndefined()
    expect(
      useAssetConfigurationDisplay(ref({ assetConfiguration: 'usb' })).configurationTypeLabel.value
    ).toBe('asset_configuration_type_configuration:{"configuration":"usb"}')
  })
})
