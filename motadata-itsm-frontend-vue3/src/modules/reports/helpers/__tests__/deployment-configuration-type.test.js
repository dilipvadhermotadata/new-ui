import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import { deploymentConfigurationTypeOptions } from '../deployment-configuration-type'

describe('deployment-configuration-type', () => {
  it('returns 3 options', () => {
    expect(deploymentConfigurationTypeOptions()).toHaveLength(3)
  })

  it('contains expected keys', () => {
    const keys = deploymentConfigurationTypeOptions().map((o) => o.key)
    expect(keys).toContain('packages_remote_deployment')
    expect(keys).toContain('registry_remote_deployment')
    expect(keys).toContain('asset_configuration_deployment')
  })
})
