import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification: vi.fn(), successNotification: vi.fn() }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn((mod, route, opts) => ({
      name: `${mod}-${route}`,
      params: opts?.params,
    })),
  }),
}))

vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeComputed: vi.fn(() => ({ assetTypeOptions: { value: [] } })),
}))

vi.mock('@/state/software-type/helpers', () => ({
  useSoftwareTypeComputed: vi.fn(() => ({
    softwareTypeOptions: { value: [{ id: 42, systemName: 'Prohibited' }] },
  })),
}))

vi.mock('@/modules/asset/asset-api', () => ({
  searchAssetsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  updateApi: vi.fn(() => Promise.resolve({})),
}))

vi.mock('@data/search', () => ({
  transformSearchCriteriaForServer: vi.fn((mod, criteria) => criteria),
  transformSearchCriteriasForServer: vi.fn((mod, arr) => ({ quals: [] })),
}))

vi.mock('@constants', () => ({
  default: { ASSET: 'asset', ASSET_SOFTWARE: 'asset_software', ASSET_HARDWARE: 'asset_hardware' },
}))

vi.mock('@/components/custom-icon/asset-type-icon.vue', () => ({
  default: { template: '<span/>', name: 'AssetTypeIcon' },
}))
vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: { template: '<span/>', name: 'ResourceListTitle' },
}))
vi.mock('./uninstallation-command-form.vue', () => ({
  default: { template: '<span/>', name: 'UninstallCommandForm' },
}))
vi.mock('./auto-uninstallation-policy-setting.vue', () => ({
  default: { template: '<span/>', name: 'AutoUninstallationPolicySetting' },
}))

import AutoUninstallationPolicyContainer from '../auto-uninstallation-policy-container.vue'
import { searchAssetsApi, updateApi } from '@/modules/asset/asset-api'

describe('AutoUninstallationPolicyContainer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const mountComponent = () =>
    shallowMount(AutoUninstallationPolicyContainer, {
      global: { plugins: [createPinia()] },
    })

  it('renders without error', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes searchCriteria as object with quals', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    // auto-unwrapped ref - searchCriteria is an object
    expect(state.searchCriteria).toBeDefined()
    expect(state.searchCriteria).toHaveProperty('quals')
  })

  it('searchCriteria.quals is an array', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(Array.isArray(state.searchCriteria.quals)).toBe(true)
  })

  it('has correct tableColumns length', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.tableColumns).toHaveLength(5)
  })

  it('tableColumns contains correct keys', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('displayName')
    expect(keys).toContain('assetTypeId')
    expect(keys).toContain('statusId')
    expect(keys).toContain('actions')
    // slientSwitch column was removed in favour of the method/command form
    expect(keys).not.toContain('slientSwitch')
  })

  it('defaultItem seeds an empty per-platform action map', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(Object.keys(state.defaultItem.platformActionMap)).toEqual(['windows', 'unix', 'mac'])
    expect(state.defaultItem.platformActionMap.windows.actionType).toBe('pre_uninstall_command')
  })

  it('getProhibitedId computed returns id for Prohibited softwareType', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    // getProhibitedId is a computed - auto-unwrapped in setupState
    expect(state.getProhibitedId).toBe(42)
  })

  it('applyCriteria updates searchCriteria and calls refreshList', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    const refreshList = vi.fn()
    state.applyCriteria({ quals: [{ x: 1 }] }, refreshList)
    expect(state.searchCriteria).toEqual({ quals: [{ x: 1 }] })
    expect(refreshList).toHaveBeenCalled()
  })

  it('updateAutoUninstallation sends id, type and platformActions only, stripping stale fields', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    await state.updateAutoUninstallation({
      id: 1,
      type: 'software',
      name: 'Google Chrome',
      assetTypeId: 5,
      statusId: 2,
      platformActionMap: {
        windows: {
          actionType: 'pre_uninstall_command',
          silentUninstallCommand: 'msiexec /x {GUID} /qn',
          uninstallScript: '',
          scriptType: null,
        },
        unix: { actionType: 'pre_uninstall_command', silentUninstallCommand: '' },
        mac: { actionType: 'pre_uninstall_command', silentUninstallCommand: '' },
      },
    })
    expect(updateApi).toHaveBeenCalledWith('asset_software', {
      id: 1,
      type: 'software',
      platformActions: [
        {
          platform: 'windows',
          actionType: 'pre_uninstall_command',
          silentUninstallCommand: 'msiexec /x {GUID} /qn',
          scriptType: null,
          uninstallScript: null,
        },
      ],
    })
  })

  it('updateAutoUninstallation rejects when no platform is configured', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    await expect(
      state.updateAutoUninstallation({ id: 1, type: 'software', platformActionMap: {} })
    ).rejects.toThrow()
    expect(updateApi).not.toHaveBeenCalled()
  })

  it('getAutoUninstallation calls searchAssetsApi', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    await state.getAutoUninstallation(10, 0)
    expect(searchAssetsApi).toHaveBeenCalled()
  })

  it('getAutoUninstallation hydrates each item platformActionMap from platformActions', async () => {
    searchAssetsApi.mockResolvedValueOnce({
      total: 1,
      items: [
        {
          id: 7,
          platformActions: [
            {
              platform: 'windows',
              actionType: 'script_uninstall_command',
              uninstallScript: 'echo hi',
              scriptType: 'ps1',
            },
            {
              platform: 'unix',
              actionType: 'pre_uninstall_command',
              silentUninstallCommand: 'apt remove x',
            },
          ],
        },
      ],
    })
    const wrapper = mountComponent()
    const { items } = await wrapper.vm.$.setupState.getAutoUninstallation(10, 0)
    const map = items[0].platformActionMap
    // real platformActionsToMap runs: array entries populate their OS, rest stay empty
    expect(Object.keys(map)).toEqual(['windows', 'unix', 'mac'])
    expect(map.windows.actionType).toBe('script_uninstall_command')
    expect(map.windows.uninstallScript).toBe('echo hi')
    expect(map.windows.scriptType).toBe('ps1')
    expect(map.unix.silentUninstallCommand).toBe('apt remove x')
    expect(map.mac.silentUninstallCommand).toBe('')
  })

  it('getAutoUninstallation seeds Windows from legacy flat fields when platformActions is empty', async () => {
    searchAssetsApi.mockResolvedValueOnce({
      total: 1,
      items: [
        {
          id: 8,
          platformActions: [],
          uninstallCommandType: 'pre_uninstall_command',
          silentUninstallCommand: 'msiexec /x {GUID} /qn',
        },
      ],
    })
    const wrapper = mountComponent()
    const { items } = await wrapper.vm.$.setupState.getAutoUninstallation(10, 0)
    expect(items[0].platformActionMap.windows.silentUninstallCommand).toBe('msiexec /x {GUID} /qn')
  })

  it('getAutoUninstallation tolerates a response with no items array', async () => {
    searchAssetsApi.mockResolvedValueOnce({ total: 0 })
    const wrapper = mountComponent()
    const res = await wrapper.vm.$.setupState.getAutoUninstallation(10, 0)
    expect(res.items).toEqual([])
  })

  it('updateAutoUninstallation resolves with a platformActionMap hydrated from the update response', async () => {
    updateApi.mockResolvedValueOnce({
      id: 1,
      name: 'Google Chrome',
      platformActions: [
        {
          platform: 'windows',
          actionType: 'script_uninstall_command',
          uninstallScript: 'echo done',
          scriptType: 'bat',
        },
      ],
    })
    const wrapper = mountComponent()
    const resolved = await wrapper.vm.$.setupState.updateAutoUninstallation({
      id: 1,
      type: 'software',
      platformActionMap: {
        windows: {
          actionType: 'script_uninstall_command',
          silentUninstallCommand: '',
          uninstallScript: 'echo done',
          scriptType: 'bat',
        },
        unix: { actionType: 'pre_uninstall_command', silentUninstallCommand: '' },
        mac: { actionType: 'pre_uninstall_command', silentUninstallCommand: '' },
      },
    })
    // the crud replaces its in-memory item with this; it must carry a real map
    // so reopening the drawer (no refresh) still shows the saved tabs
    expect(resolved.platformActionMap.windows.uninstallScript).toBe('echo done')
    expect(resolved.platformActionMap.windows.scriptType).toBe('bat')
    expect(resolved.name).toBe('Google Chrome')
  })
})

describe('AutoUninstallationPolicyContainer slots', () => {
  const props = {
    'add-controls': { refreshList: vi.fn() },
    'form-header': {},
    'form-items': { item: { id: 1 } },
    'form-actions': { submit: vi.fn(), cancel: vi.fn(), item: { id: 1 } },
    name: { item: { id: 1, name: 'ID-1', model: 'm' } },
    assetTypeId: { item: { assetTypeId: 4 } },
    statusId: { item: { statusId: 2 } },
    actions: { edit: vi.fn() },
  }
  const CrudStub = {
    name: 'FlotoCrudContainer',
    template: '<div><slot v-for="(p, n) in props" :name="n" v-bind="p" /></div>',
    data: () => ({ props }),
  }
  const mountSlots = () =>
    mount(AutoUninstallationPolicyContainer, {
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoCrudContainer: CrudStub,
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        },
      },
    })

  beforeEach(() => vi.clearAllMocks())

  it('renders header, row and footer slot content', () => {
    const wrapper = mountSlots()
    expect(wrapper.text()).toContain('uninstallation_command_configuration')
    expect(wrapper.text()).toContain('update')
    expect(wrapper.text()).toContain('cancel')
    expect(wrapper.text()).toContain('edit')
    expect(wrapper.findComponent({ name: 'ResourceListTitle' }).attributes('name')).toBe('ID-1')
  })

  it('search bar change applies criteria and refreshes', () => {
    const wrapper = mountSlots()
    wrapper.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change', { quals: [1] })
    expect(wrapper.vm.$.setupState.searchCriteria).toEqual({ quals: [1] })
    expect(props['add-controls'].refreshList).toHaveBeenCalled()
  })

  it('footer and action buttons trigger slot callbacks', async () => {
    const wrapper = mountSlots()
    const buttons = wrapper.findAllComponents({ name: 'MButton' })
    for (const b of buttons) await b.trigger('click')
    expect(props['form-actions'].submit).toHaveBeenCalled()
    expect(props['form-actions'].cancel).toHaveBeenCalled()
    expect(props.actions.edit).toHaveBeenCalled()
  })

  it('getAutoUninstallation appends the prohibited software type criterion', async () => {
    const wrapper = mountSlots()
    await wrapper.vm.$.setupState.getAutoUninstallation(10, 0)
    const [, criteria] = searchAssetsApi.mock.calls.at(-1)
    expect(criteria.quals).toEqual([
      expect.objectContaining({ paramName: 'swTypeId', value: 42, valueType: 'long' }),
    ])
  })
})
