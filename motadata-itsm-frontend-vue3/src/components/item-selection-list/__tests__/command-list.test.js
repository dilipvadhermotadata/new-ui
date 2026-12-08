import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((mod, action, opts) => ({ name: `${mod}-${action}` })),
  }),
}))

vi.mock('@constants', () => ({
  default: {
    PATCH: 'patch',
    PACKAGES: 'packages',
    REGISTRY: 'registry',
    PATCH_REMOTE_DEPLOYMENT: 'patch_remote_deployment',
    PACKAGES_REMOTE_DEPLOYMENT: 'packages_remote_deployment',
    REGISTRY_REMOTE_DEPLOYMENT: 'registry_remote_deployment',
    PACKAGES_COMPUTERS: 'packages_computers',
    PATCH_COMPUTERS: 'patch_computers',
    REGISRTY_REMOTE_DEPLOYMENT: 'registry_remote_deployment',
    ASSET_CONFIGURATION: 'asset_configuration',
  },
}))

const mockSearchInstallationCommnadApi = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('@modules/patch/patch-api', () => ({
  searchInstallationCommnadApi: (...args) => mockSearchInstallationCommnadApi(...args),
}))

vi.mock('@modules/remote-deployment/helpers/options-map', () => ({
  originOptions: () => [{ key: 'manual', text: 'Manual' }],
}))

vi.mock('@/filters/datetime', () => ({
  default: (v) => `formatted:${v}`,
}))

vi.mock('@components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div />' },
}))

vi.mock('@components/data-picker/patch-severity-picker.vue', () => ({
  default: { name: 'PatchSeverityPicker', template: '<div />' },
}))

vi.mock('@components/data-picker/deploy-action-picker.vue', () => ({
  default: { name: 'DeployActionPicker', template: '<div />' },
}))

vi.mock('@/components/result-log-modal.vue', () => ({
  default: {
    name: 'ResultLogModal',
    props: ['open', 'title', 'resourceName', 'text'],
    emits: ['close'],
    template: '<div class="result-log-modal-stub" @click="$emit(\'close\')" />',
  },
}))

import CommandList from '../command-list.vue'
import { osIconName } from '@components/os-icon'

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: ['asTable', 'scrollable', 'immediate', 'fetchFn', 'columns', 'selectable'],
  template: '<div><slot name="add-controls" :refreshList="() => {}" /><slot :items="[]" /></div>',
  methods: { refresh() {} },
}

const mountComp = (props = {}) =>
  mount(CommandList, {
    props: {
      type: 'patch',
      resourceId: 1,
      ...props,
    },
    global: {
      stubs: {
        FlotoCrudContainer: FlotoCrudContainerStub,
      },
    },
  })

// Renders only the `result` slot for a single given row, since
// FlotoCrudContainerStub above doesn't render it.
const resultColumnStub = (row) => ({
  name: 'FlotoCrudContainer',
  props: ['asTable', 'scrollable', 'immediate', 'fetchFn', 'columns', 'selectable'],
  template: '<div><slot name="result" :item="row" /></div>',
  data() {
    return { row }
  },
  methods: { refresh() {} },
})

const mountResultColumn = (row, props = {}) =>
  mount(CommandList, {
    props: {
      type: 'patch',
      resourceId: 1,
      ...props,
    },
    global: {
      stubs: {
        FlotoCrudContainer: resultColumnStub(row),
      },
    },
  })

describe('CommandList (command-list.vue)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mountComp()
    expect(wrapper.props('hasActions')).toBe(true)
    expect(wrapper.props('immediate')).toBe(true)
    expect(wrapper.props('searchable')).toBe(false)
    expect(wrapper.props('scrollable')).toBe(false)
    expect(wrapper.props('selectable')).toBe(false)
    expect(wrapper.props('hiddenColumns')).toEqual([])
    expect(wrapper.props('hoverableActions')).toBe(false)
    expect(wrapper.props('excludeItemsById')).toEqual([])
    expect(wrapper.props('disableRoute')).toBe(false)
  })

  it('tableColumns for type=patch includes agentId, hostName, ipAddress', () => {
    const wrapper = mountComp({ type: 'patch' })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('endPointId')
    expect(keys).toContain('hostName')
    expect(keys).toContain('ipAddress')
  })

  it('tableColumns for type=computer includes configTitle', () => {
    const wrapper = mountComp({ type: 'computer', configType: 'patch' })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('configTitle')
    expect(keys).toContain('configName')
  })

  it('tableColumns for type=computer with registry configType omits configName', () => {
    const wrapper = mountComp({ type: 'computer', configType: 'registry' })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('configName')
    expect(keys).toContain('configTitle')
  })

  it('tableColumns includes actions when hasActions is true', () => {
    const wrapper = mountComp({ hasActions: true })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('actions')
  })

  it('tableColumns excludes actions when hasActions is false', () => {
    const wrapper = mountComp({ hasActions: false })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('actions')
  })

  it('tableColumns hides origin and result when in hiddenColumns', () => {
    const visible = mountComp().vm.$.setupState.tableColumns.map((c) => c.key)
    expect(visible).toEqual(expect.arrayContaining(['origin', 'result']))

    const wrapper = mountComp({ hiddenColumns: ['origin', 'result'] })
    const keys = wrapper.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('origin')
    expect(keys).not.toContain('result')
  })

  it('fetchOsApplicationFn calls searchInstallationCommnadApi when no custom fetchFn', async () => {
    const wrapper = mountComp({ type: 'patch', resourceId: 5, configType: 'patch' })
    const state = wrapper.vm.$.setupState
    await state.fetchOsApplicationFn(10, 0)
    expect(mockSearchInstallationCommnadApi).toHaveBeenCalledWith(
      5,
      'patch',
      { quals: [] },
      10,
      0,
      { configType: 'patch' }
    )
  })

  it('fetchOsApplicationFn calls custom fetchFn when provided', async () => {
    const customFn = vi.fn().mockResolvedValue({ items: [], total: 0 })
    const wrapper = mountComp({ fetchFn: customFn })
    const state = wrapper.vm.$.setupState
    await state.fetchOsApplicationFn(10, 0)
    expect(customFn).toHaveBeenCalledWith(10, 0, { quals: [] })
    expect(mockSearchInstallationCommnadApi).not.toHaveBeenCalled()
  })

  it('getCommandConfigViewLink returns correct link for packages', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const link = state.getCommandConfigViewLink({ configType: 'packages', configId: 42 })
    expect(link).toBe('admin/packages/42?disabled=true')
  })

  it('getCommandConfigViewLink returns correct link for non-packages', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const link = state.getCommandConfigViewLink({ configType: 'other', configId: 7 })
    expect(link).toBe('admin/registry-template/7?disabled=true')
  })

  it('stickActionFor adds item id', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.stickActionFor({ id: 10 })
    await wrapper.vm.$nextTick()
    expect(state.actionSticked).toContain(10)
  })

  it('unStickActionFor removes item id', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.actionSticked = [10, 20]
    state.unStickActionFor({ id: 10 })
    await wrapper.vm.$nextTick()
    expect(state.actionSticked).not.toContain(10)
    expect(state.actionSticked).toContain(20)
  })

  describe('card view for type=computer', () => {
    it('leads with the config id, not its title, and adds severity for patches', () => {
      const state = mountComp({ type: 'computer', configType: 'patch' }).vm.$.setupState
      expect(state.configIdOf({ configName: 'PCH-102', configTitle: 'Edge update' })).toBe(
        'PCH-102'
      )
      expect(state.configIdOf({ configName: '---' })).toBe('')
      expect(state.cardColumns.map((c) => c.key)).toContain('severity')
    })

    it('omits severity for package deployments', () => {
      const state = mountComp({ type: 'computer', configType: 'packages' }).vm.$.setupState
      expect(state.cardColumns.map((c) => c.key)).not.toContain('severity')
    })

    it('links the card title to the patch view', () => {
      const state = mountComp({ type: 'computer', configType: 'patch' }).vm.$.setupState
      expect(state.cardLink({ configType: 'patch', configId: 5 })).toEqual({ name: 'patch-view' })
    })

    it('links package cards to the admin package href', () => {
      const state = mountComp({ type: 'computer', configType: 'packages' }).vm.$.setupState
      expect(state.cardLink({ configType: 'packages', configId: 42 })).toBe(
        'admin/packages/42?disabled=true'
      )
    })

    it('has no link without a config id or when routes are disabled', () => {
      expect(mountComp({ type: 'computer' }).vm.$.setupState.cardLink({})).toBeUndefined()
      const disabled = mountComp({ type: 'computer', disableRoute: true }).vm.$.setupState
      expect(disabled.cardLink({ configType: 'patch', configId: 5 })).toBeUndefined()
    })
  })

  it('card footer renders the parent #action slot instead of its own link', () => {
    const wrapper = mount(CommandList, {
      props: { type: 'computer', configType: 'patch', resourceId: 1, cardView: true },
      global: {
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            template: '<div><slot name="list-items" :items="[{ id: 1, refId: 9 }]" /></div>',
            methods: { refresh() {} },
          },
          EntityCardGrid: {
            template: '<div><slot v-for="i in items" :item="i" /></div>',
            props: ['items'],
          },
          EntityCardItem: { template: '<div><slot name="footer" /></div>' },
        },
      },
      slots: { action: '<a class="parent-link" />' },
    })
    expect(wrapper.find('.command-card-config-link .parent-link').exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'ResourceListTitle' }).exists()).toBe(false)
  })

  describe('card icon and status slots', () => {
    const mountCard = (type, item) =>
      mount(CommandList, {
        props: { type, configType: 'patch', resourceId: 1, cardView: true },
        global: {
          stubs: {
            FlotoCrudContainer: {
              name: 'FlotoCrudContainer',
              data: () => ({ rows: [item] }),
              template: '<div><slot name="list-items" :items="rows" /></div>',
              methods: { refresh() {} },
            },
            EntityCardGrid: {
              template: '<div><slot v-for="i in items" :item="i" /></div>',
              props: ['items'],
            },
            EntityCardItem: { template: '<div><slot name="icon" /><slot name="status" /></div>' },
            EntityIconBadge: {
              name: 'EntityIconBadge',
              props: ['icon', 'iconSize', 'statusColor'],
              template: '<div class="badge"><slot /></div>',
            },
          },
        },
      })

    it('shows an endpoint card as its OS icon with an activity dot, and its execution status', () => {
      const w = mountCard('remotedeployment', {
        id: 1,
        osName: 'Windows 11',
        active: true,
        executionStatus: 'completed',
      })
      const badge = w.findComponent({ name: 'EntityIconBadge' })
      expect(badge.props('icon')).toBe(osIconName('Windows 11'))
      expect(badge.props('iconSize')).toBe('md')
      expect(badge.props('statusColor')).toBe(w.vm.$.setupState.activeColor(true))
      const status = w.findComponent({ name: 'ExecutionStatusCell' })
      expect(status.props('pill')).toBe(true)
      expect(status.props('status')).toBe('completed')
    })

    it('shows a non-endpoint card as a package icon with no status dot', () => {
      const w = mountCard('computer', { id: 1, refId: 9 })
      const badge = w.findComponent({ name: 'EntityIconBadge' })
      expect(badge.props('statusColor')).toBeUndefined()
      expect(badge.find('[name="package"]').exists()).toBe(true)
    })
  })

  it('exposes refresh method', () => {
    const wrapper = mountComp()
    expect(typeof wrapper.vm.$.exposed.refresh).toBe('function')
  })

  describe('result column', () => {
    const longResult = 'A'.repeat(40)
    const boundaryResult = 'B'.repeat(25)

    it('C1: blank result (empty string or null) shows --- with no read_more link', () => {
      const emptyWrapper = mountResultColumn({ result: '' })
      expect(emptyWrapper.text()).toContain('---')
      expect(emptyWrapper.find('a').exists()).toBe(false)

      const nullWrapper = mountResultColumn({ result: null })
      expect(nullWrapper.text()).toContain('---')
      expect(nullWrapper.find('a').exists()).toBe(false)
    })

    it('C2: result of <= 25 chars renders as plain text with no read_more link', () => {
      const wrapper = mountResultColumn({ result: 'Installed OK' })
      expect(wrapper.text()).toContain('Installed OK')
      expect(wrapper.find('a').exists()).toBe(false)
    })

    it('C3: result of > 25 chars truncates to first 25 chars + ... with a read_more link', () => {
      const wrapper = mountResultColumn({ result: longResult })
      expect(wrapper.text()).toContain(`${longResult.slice(0, 25)}...`)
      expect(wrapper.text()).not.toContain(longResult)
      const link = wrapper.find('a')
      expect(link.exists()).toBe(true)
      expect(link.text()).toBe('read_more')
    })

    it('C4: result of exactly 25 chars renders as plain text with no read_more link (boundary)', () => {
      const wrapper = mountResultColumn({ result: boundaryResult })
      expect(wrapper.text()).toContain(boundaryResult)
      expect(wrapper.find('a').exists()).toBe(false)
    })

    it('C6: a short result with no break points truncates in its own cell instead of overflowing', () => {
      const wrapper = mountResultColumn({ result: 'SUCCESS_REBOOT_REQUIRED' })
      const cell = wrapper.find('.text-ellipsis')
      expect(cell.exists()).toBe(true)
      expect(cell.text()).toBe('SUCCESS_REBOOT_REQUIRED')
    })

    it('C7: a long result truncates its text but keeps the read_more link from shrinking', () => {
      const wrapper = mountResultColumn({ result: longResult })
      expect(wrapper.find('span.truncate').text()).toBe(`${longResult.slice(0, 25)}...`)
      expect(wrapper.find('a').classes()).toContain('shrink-0')
    })

    it('C5: clicking read_more opens ResultLogModal with full text, hostName as resourceName, and result title', async () => {
      const wrapper = mountResultColumn({
        result: longResult,
        hostName: 'HOST-01',
        configTitle: 'Config-01',
      })
      await wrapper.find('a').trigger('click')

      const modal = wrapper.findComponent({ name: 'ResultLogModal' })
      expect(modal.props('open')).toBe(true)
      expect(modal.props('text')).toBe(longResult)
      expect(modal.props('resourceName')).toBe('HOST-01')
      expect(modal.props('title')).toBe('result')
    })

    it('C6: no hostName falls back to configTitle for resourceName', async () => {
      const wrapper = mountResultColumn({ result: longResult, configTitle: 'Config-01' })
      await wrapper.find('a').trigger('click')

      const modal = wrapper.findComponent({ name: 'ResultLogModal' })
      expect(modal.props('resourceName')).toBe('Config-01')
    })

    it('C7: ResultLogModal close event closes the modal', async () => {
      const wrapper = mountResultColumn({ result: longResult, hostName: 'HOST-01' })
      await wrapper.find('a').trigger('click')

      const modal = wrapper.findComponent({ name: 'ResultLogModal' })
      expect(modal.props('open')).toBe(true)

      await modal.trigger('click')

      expect(modal.props('open')).toBe(false)
    })
  })
})
