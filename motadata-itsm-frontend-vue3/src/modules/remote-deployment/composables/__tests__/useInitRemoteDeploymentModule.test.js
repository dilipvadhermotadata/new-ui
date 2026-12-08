import { describe, it, expect, vi, beforeEach } from 'vitest'

const fetchPage = vi.fn().mockResolvedValue()
const initPreference = vi.fn().mockResolvedValue()
const fetchStatus = vi.fn().mockResolvedValue()
const fetchTechnicians = vi.fn().mockResolvedValue()
const deploymentPolicyFetch = vi.fn().mockResolvedValue()
const setCurrentModule = vi.fn()

vi.mock('@state/page/helpers', () => ({
  usePageMethods: () => ({ fetchPage }),
}))
vi.mock('@state/status/helpers', () => ({
  useStatusMethods: () => ({ fetch: fetchStatus }),
}))
vi.mock('@state/preference/helpers', () => ({
  usePreferenceMethods: () => ({ initPreference }),
}))
vi.mock('@/state/technician', () => ({
  useTechnicianMethods: () => ({ fetchTechnicians }),
}))
vi.mock('@/state/deployment-policy/deploymentPolicyStore', () => ({
  useDeploymentPolicyStore: () => ({ fetch: deploymentPolicyFetch }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ setCurrentModule }),
}))
import { useInitRemoteDeploymentModule } from '../useInitRemoteDeploymentModule.js'
import Constants from '@/constants'

describe('useInitRemoteDeploymentModule', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('sets currentModule to "remote-deployment"', async () => {
    await useInitRemoteDeploymentModule('patch')
    expect(setCurrentModule).toHaveBeenCalledWith('remote-deployment')
  })

  it('resolves "patch" configType to PATCH_REMOTE_DEPLOYMENT and forwards to page/status fetch', async () => {
    await useInitRemoteDeploymentModule('patch')
    expect(fetchPage).toHaveBeenCalledWith(Constants.PATCH_REMOTE_DEPLOYMENT)
    expect(fetchStatus).toHaveBeenCalledWith(Constants.PATCH_REMOTE_DEPLOYMENT)
  })

  it('resolves "packages" configType to PACKAGES_REMOTE_DEPLOYMENT', async () => {
    await useInitRemoteDeploymentModule('packages')
    expect(fetchPage).toHaveBeenCalledWith(Constants.PACKAGES_REMOTE_DEPLOYMENT)
  })

  it('resolves "registry" configType to REGISTRY_REMOTE_DEPLOYMENT', async () => {
    await useInitRemoteDeploymentModule('registry')
    expect(fetchPage).toHaveBeenCalledWith(Constants.REGISTRY_REMOTE_DEPLOYMENT)
  })

  it('resolves "asset_configuration" configType to ASSET_CONFIGURATION', async () => {
    await useInitRemoteDeploymentModule('asset_configuration')
    expect(fetchPage).toHaveBeenCalledWith(Constants.ASSET_CONFIGURATION)
  })

  it('falls back to the raw configType when not in the short-to-constant map', async () => {
    await useInitRemoteDeploymentModule('unknown_type')
    expect(fetchPage).toHaveBeenCalledWith('unknown_type')
  })

  it('initiates the five parallel fetches', async () => {
    await useInitRemoteDeploymentModule('patch')
    expect(fetchPage).toHaveBeenCalled()
    expect(initPreference).toHaveBeenCalled()
    expect(fetchStatus).toHaveBeenCalled()
    expect(fetchTechnicians).toHaveBeenCalled()
    expect(deploymentPolicyFetch).toHaveBeenCalled()
  })

  // Guards the runtime crash this replaced: the composable used to call useRoute()
  // internally, which is inject()-based and returns undefined in a watcher callback.
  it('does nothing when no configType is supplied', async () => {
    await useInitRemoteDeploymentModule(undefined)
    expect(fetchPage).not.toHaveBeenCalled()
  })

  it('resolves only after all parallel fetches complete', async () => {
    let pageDone = false
    fetchPage.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          setTimeout(() => {
            pageDone = true
            resolve()
          }, 0)
        })
    )
    await useInitRemoteDeploymentModule('patch')
    expect(pageDone).toBe(true)
  })
})
