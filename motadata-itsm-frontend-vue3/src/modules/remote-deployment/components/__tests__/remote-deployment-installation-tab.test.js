import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'

const { downloadInstallationApi } = vi.hoisted(() => ({
  downloadInstallationApi: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('@/modules/patch/patch-api', () => ({
  downloadInstallationApi: (...a) => downloadInstallationApi(...a),
}))

import RemoteDeploymentInstallationTab from '../remote-deployment-installation-tab.vue'

const baseProps = (over = {}) => ({
  resourceId: 1,
  moduleName: 'patch_remote_deployment',
  ...over,
})

describe('components/remote-deployment-installation-tab.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required props', () => {
    const w = shallowMountWithPlugins(RemoteDeploymentInstallationTab, { props: baseProps() })
    expect(w.exists()).toBe(true)
  })

  it('downloadInstallation forwards configDownloadStatusId + resourceId to the API', async () => {
    const w = shallowMountWithPlugins(RemoteDeploymentInstallationTab, { props: baseProps() })
    await w.vm.$.setupState.downloadInstallation({ configDownloadStatusId: 99 })
    expect(downloadInstallationApi).toHaveBeenCalledWith(99, 1)
  })

  it('downloadInstallation uses the current resourceId from props on each call', async () => {
    const w = shallowMountWithPlugins(RemoteDeploymentInstallationTab, {
      props: baseProps({ resourceId: 42 }),
    })
    await w.vm.$.setupState.downloadInstallation({ configDownloadStatusId: 7 })
    expect(downloadInstallationApi).toHaveBeenCalledWith(7, 42)
  })
})
