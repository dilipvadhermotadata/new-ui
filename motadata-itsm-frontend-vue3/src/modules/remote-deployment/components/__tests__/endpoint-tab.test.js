import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'

const { computerTargetPreviewApi, transformComputerScopeRestsForServer, getRemoteOfficesApi } =
  vi.hoisted(() => ({
    computerTargetPreviewApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
    transformComputerScopeRestsForServer: vi.fn((arr) => arr.map((c) => ({ ...c, _server: true }))),
    getRemoteOfficesApi: vi.fn().mockResolvedValue({ items: [{ id: 7, name: 'HQ' }] }),
  }))

vi.mock('@modules/patch-management/api/remote-office-api.js', () => ({
  getRemoteOfficesApi: (...a) => getRemoteOfficesApi(...a),
}))

vi.mock('@/data/remote-deployment', () => ({
  transformComputerScopeRestsForServer: (...a) => transformComputerScopeRestsForServer(...a),
}))
vi.mock('@/modules/computer/computer-api', () => ({
  computerTargetPreviewApi: (...a) => computerTargetPreviewApi(...a),
}))

import EndpointTab from '../endpoint-tab.vue'

describe('components/endpoint-tab.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required resourceId', () => {
    const w = shallowMountWithPlugins(EndpointTab, { props: { resourceId: 1 } })
    expect(w.exists()).toBe(true)
  })

  it('passes the deployment-flavoured empty subtitle to the list', () => {
    const w = shallowMountWithPlugins(EndpointTab, { props: { resourceId: 1 } })
    const list = w.findComponent({ name: 'FlotoComputerList' })
    expect(list.attributes('empty-subtitle') ?? list.props('emptySubtitle')).toBe(
      'no_deployment_endpoints_subtitle'
    )
  })

  it('targetData transforms computerScopeRests via the data layer', () => {
    const w = shallowMountWithPlugins(EndpointTab, {
      props: {
        resourceId: 1,
        resource: {
          endPointIds: [1, 2],
          computerScopeRests: [{ remoteOfficeId: 5 }],
        },
      },
    })
    const target = w.vm.$.setupState.targetData
    expect(target.preview).toBe(false)
    expect(target.endPointIds).toEqual([1, 2])
    expect(target.computerScopeRests[0]).toMatchObject({ remoteOfficeId: 5, _server: true })
  })

  it('targetData defaults computerScopeRests to [] when resource missing it', () => {
    const w = shallowMountWithPlugins(EndpointTab, {
      props: { resourceId: 1, resource: { endPointIds: [9] } },
    })
    expect(w.vm.$.setupState.targetData.computerScopeRests).toEqual([])
  })

  it('getModuleName returns PATCH_COMPUTERS for patch_remote_deployment', () => {
    const w = shallowMountWithPlugins(EndpointTab, {
      props: { resourceId: 1, moduleName: 'patch_remote_deployment' },
    })
    expect(w.vm.$.setupState.getModuleName).toBe('patch_computers')
  })

  it('getModuleName returns PACKAGES_COMPUTERS for packages_remote_deployment', () => {
    const w = shallowMountWithPlugins(EndpointTab, {
      props: { resourceId: 1, moduleName: 'packages_remote_deployment' },
    })
    expect(w.vm.$.setupState.getModuleName).toBe('packages_computers')
  })

  it('getModuleName returns PACKAGES_COMPUTERS for registry_remote_deployment', () => {
    const w = shallowMountWithPlugins(EndpointTab, {
      props: { resourceId: 1, moduleName: 'registry_remote_deployment' },
    })
    expect(w.vm.$.setupState.getModuleName).toBe('packages_computers')
  })

  it('getModuleName falls back to props.moduleName for other values', () => {
    const w = shallowMountWithPlugins(EndpointTab, {
      props: { resourceId: 1, moduleName: 'custom_value' },
    })
    expect(w.vm.$.setupState.getModuleName).toBe('custom_value')
  })

  it('fetchFn calls computerTargetPreviewApi with criterias + paging + targetData', async () => {
    const w = shallowMountWithPlugins(EndpointTab, {
      props: {
        resourceId: 1,
        resource: { endPointIds: [1], computerScopeRests: [] },
        moduleName: 'patch_remote_deployment',
      },
    })
    await w.vm.$.setupState.fetchFn({}, [], 50, 0)
    expect(computerTargetPreviewApi).toHaveBeenCalledWith(
      [],
      50,
      0,
      expect.objectContaining({ preview: false, endPointIds: [1] })
    )
  })

  describe('remote office filter', () => {
    const mountTab = () =>
      shallowMountWithPlugins(EndpointTab, {
        props: { resourceId: 1, resource: { endPointIds: [1], computerScopeRests: [] } },
      })

    it('passes the selected remote office down to the list', async () => {
      const w = mountTab()
      w.vm.$.setupState.handleRemoteOfficeChange(7)
      await w.vm.$nextTick()
      const list = w.findComponent({ name: 'FlotoComputerList' })
      expect(String(list.attributes('remote-office-id') ?? list.props('remoteOfficeId'))).toBe('7')
    })

    it('remounts the list when the office changes so it refetches', () => {
      const state = mountTab().vm.$.setupState
      const before = state.renderCount
      state.handleRemoteOfficeChange(7)
      expect(state.renderCount).toBe(before + 1)
    })

    it('searches remote offices without a page-size limit and prepends All', async () => {
      const result = await mountTab().vm.$.setupState.searchRemoteOfficeOptions('hq')
      expect(getRemoteOfficesApi).toHaveBeenCalledWith({ name: 'hq' })
      expect(result.items).toEqual([
        { id: undefined, name: 'all' },
        { id: 7, name: 'HQ' },
      ])
    })

    it('maps offices to picker options', () => {
      const state = mountTab().vm.$.setupState
      expect(state.transformRemoteOfficeOptions({ items: [{ id: 7, name: 'HQ' }] })).toEqual([
        { text: 'HQ', key: 7 },
      ])
    })

    it('fetchFn sends the remote office as a qual alongside the search criteria', async () => {
      const userQual = { type: 'user' }
      await mountTab().vm.$.setupState.fetchFn({ remoteOfficeId: 7 }, { quals: [userQual] }, 50, 0)
      const [criterias, limit, offset] = computerTargetPreviewApi.mock.calls[0]
      expect(limit).toBe(50)
      expect(offset).toBe(0)
      expect(criterias.quals).toHaveLength(2)
      expect(criterias.quals[0]).toBe(userQual)
      expect(criterias.quals[1]).toMatchObject({
        type: 'RelationalQualificationRest',
        leftOperand: { key: 'remoteOfficeId' },
      })
    })
  })
})
