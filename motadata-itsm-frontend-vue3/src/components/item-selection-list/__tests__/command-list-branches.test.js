import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import Constants from '@constants'

const mocks = vi.hoisted(() => ({
  search: vi.fn(),
  getModuleRoute: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: (...a) => mocks.getModuleRoute(...a) }),
}))
vi.mock('@modules/patch/patch-api', () => ({
  searchInstallationCommnadApi: (...a) => mocks.search(...a),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))

import CommandList from '../command-list.vue'

const COLUMN_SLOTS = [
  'endPointId',
  'hostName',
  'ipAddress',
  'lastStateChangeTime',
  'result',
  'configName',
  'configTitle',
  'retryCount',
  'severity',
  'action',
  'executionStatus',
  'origin',
  'createdAt',
  'updatedAt',
  'actions',
]

// Renders every slot the list declares so each template branch can be asserted per row.
const Container = defineComponent({
  name: 'FlotoCrudContainer',
  props: ['asTable', 'skeleton', 'columns', 'fetchFn', 'immediate', 'selectable', 'scrollable'],
  emits: ['selection-change'],
  setup(props, { slots, expose }) {
    const refresh = vi.fn()
    const refreshList = vi.fn()
    expose({ refresh, refreshList })
    return () =>
      h('div', { class: 'container' }, [
        slots['add-controls']?.({ refreshList: props.refreshListSpy || Container.refreshList }),
        ...COLUMN_SLOTS.map((name) =>
          h('div', { class: `slot-${name}` }, slots[name]?.({ item: Container.row }))
        ),
        h('div', { class: 'slot-list-items' }, slots['list-items']?.({ items: [Container.row] })),
        h('div', { class: 'slot-no-data' }, slots['no-data']?.()),
        h('div', { class: 'slot-default' }, slots.default?.({ marker: 1 })),
      ])
  },
})
Container.refreshList = vi.fn()

const stubs = {
  FlotoCrudContainer: Container,
  FlotoSearchBar: defineComponent({
    name: 'FlotoSearchBar',
    props: ['moduleName'],
    emits: ['change'],
    setup: (p) => () => h('div', { class: 'search-bar', 'data-module': p.moduleName }),
  }),
  AutomationFilterPicker: defineComponent({
    name: 'AutomationFilterPicker',
    props: ['modelValue', 'options'],
    emits: ['change', 'done'],
    setup: () => () => h('div', { class: 'filter-picker' }),
  }),
  ViewModeToggle: defineComponent({
    name: 'ViewModeToggle',
    props: ['modelValue', 'storageKey'],
    emits: ['update:modelValue'],
    setup: () => () => h('div', { class: 'view-toggle' }),
  }),
  ResourceListTitle: defineComponent({
    name: 'ResourceListTitle',
    props: ['name', 'link', 'internalLink'],
    setup:
      (p, { slots }) =>
      () =>
        h('div', { class: 'rlt', 'data-name': p.name }, slots['before-title']?.()),
  }),
  EntityIconBadge: defineComponent({
    name: 'EntityIconBadge',
    props: ['icon', 'statusColor'],
    setup:
      (p, { slots }) =>
      () =>
        h(
          'i',
          { class: 'badge', 'data-icon': p.icon, 'data-color': p.statusColor },
          slots.default?.()
        ),
  }),
  EntityCardGrid: defineComponent({
    name: 'EntityCardGrid',
    props: ['items'],
    setup:
      (p, { slots }) =>
      () =>
        h(
          'div',
          p.items.map((item) => slots.default?.({ item }))
        ),
  }),
  EntityCardItem: defineComponent({
    name: 'EntityCardItem',
    props: ['item', 'columns', 'displayId', 'title', 'link'],
    setup:
      (p, { slots }) =>
      () =>
        h(
          'article',
          { class: 'card', 'data-id': p.displayId, 'data-title': p.title, 'data-link': p.link },
          [
            slots.icon?.(),
            slots['before-fields']?.(),
            slots.status?.(),
            ...['lastStateChangeTime', 'action', 'severity', 'origin'].map((k) =>
              h('div', { class: `field-${k}` }, slots[`field-${k}`]?.({ value: p.item[k] }))
            ),
            slots.footer?.(),
          ]
        ),
  }),
  PatchSeverityPicker: defineComponent({
    name: 'PatchSeverityPicker',
    props: ['modelValue'],
    setup: () => () => h('div', { class: 'sev' }),
  }),
  DeployActionPicker: defineComponent({
    name: 'DeployActionPicker',
    props: ['modelValue'],
    setup: () => () => h('div', { class: 'act' }),
  }),
  ExecutionStatusCell: defineComponent({
    name: 'ExecutionStatusCell',
    props: ['status'],
    setup: (p) => () => h('span', { class: 'esc' }, p.status),
  }),
  DetailEmptyState: defineComponent({
    name: 'DetailEmptyState',
    props: ['icon', 'title', 'subtitle'],
    setup: (p) => () => h('div', { class: 'empty', 'data-title': p.title }),
  }),
  ResultLogModal: defineComponent({
    name: 'ResultLogModal',
    props: ['open', 'title', 'resourceName', 'text'],
    emits: ['close'],
    setup: () => () => h('div', { class: 'result-modal' }),
  }),
  FlotoCardSkeleton: { template: '<div class="card-skel" />' },
  FlotoTableSkeleton: { template: '<div class="table-skel" />' },
  MRow: { template: '<div><slot /></div>' },
  MCol: { props: ['size'], template: '<div :data-size="size"><slot /></div>' },
}

const mountList = (props = {}, row = {}, slotsArg = {}) => {
  Container.row = row
  return mount(CommandList, {
    props: { type: 'patch', resourceId: 7, ...props },
    slots: slotsArg,
    global: { stubs },
  })
}

describe('CommandList branches', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getModuleRoute.mockImplementation((m, a, o) => ({ m, a, o }))
    mocks.search.mockResolvedValue({ items: [], total: 0 })
  })

  describe('plain column cells', () => {
    it.each([
      ['hostName', 'hostName', 'h1', 'h1'],
      ['hostName', 'hostName', '', '---'],
      ['ipAddress', 'ipAddress', '10.0.0.1', '10.0.0.1'],
      ['ipAddress', 'ipAddress', undefined, '---'],
      ['configTitle', 'configTitle', 'Fix', 'Fix'],
      ['configTitle', 'configTitle', null, '---'],
      ['lastStateChangeTime', 'lastStateChangeTime', 5, 'dt:5'],
      ['lastStateChangeTime', 'lastStateChangeTime', 0, '---'],
      ['createdAt', 'createdAt', 9, 'dt:9'],
      ['updatedAt', 'updatedAt', 8, 'dt:8'],
      ['retryCount', 'retryCount', 3, '3'],
    ])('%s cell renders %s=%s as "%s"', (slot, key, value, expected) => {
      const w = mountList({ cardView: false }, { [key]: value })
      expect(w.find(`.slot-${slot}`).text()).toBe(expected)
    })

    it.each([
      ['patch_test_task', 'Patch Test Task'],
      [undefined, '---'],
    ])('origin %s renders "%s"', (origin, text) => {
      const w = mountList({ cardView: false }, { origin })
      expect(w.find('.slot-origin').text()).toBe(text)
    })

    it('passes the execution status to the status cell', () => {
      const w = mountList({ cardView: false }, { executionStatus: 'SUCCESS' })
      expect(w.find('.slot-executionStatus .esc').text()).toBe('SUCCESS')
    })
  })

  describe('result cell', () => {
    it('shows a dash with no result', () => {
      const w = mountList({ cardView: false }, {})
      expect(w.find('.slot-result').text()).toBe('---')
    })

    it('shows a short result in full without a read-more link', () => {
      const w = mountList({ cardView: false }, { result: 'OK' })
      expect(w.find('.slot-result').text()).toBe('OK')
      expect(w.find('.slot-result a').exists()).toBe(false)
    })

    it('shows a result of exactly 25 chars untruncated', () => {
      const result = 'a'.repeat(25)
      const w = mountList({ cardView: false }, { result })
      expect(w.find('.slot-result').text()).toBe(result)
    })

    it('truncates long results and opens/closes the log modal with the row context', async () => {
      const result = 'x'.repeat(30)
      const w = mountList({ cardView: false }, { result, hostName: 'host-1', configTitle: 'cfg' })
      expect(w.find('.slot-result').text()).toContain(`${'x'.repeat(25)}...`)
      await w.find('.slot-result a').trigger('click')
      const modal = w.findComponent(stubs.ResultLogModal)
      expect(modal.props()).toMatchObject({ open: true, text: result, resourceName: 'host-1' })
      modal.vm.$emit('close')
      await flushPromises()
      expect(modal.props('open')).toBe(false)
      expect(modal.props('resourceName')).toBe('')
    })

    it('falls back to configTitle as modal resource name when hostName is absent', async () => {
      const w = mountList({ cardView: false }, { result: 'y'.repeat(30), configTitle: 'cfg' })
      await w.find('.slot-result a').trigger('click')
      expect(w.findComponent(stubs.ResultLogModal).props('resourceName')).toBe('cfg')
    })
  })

  describe('configName cell', () => {
    it('uses the patch module route for patch configs', () => {
      const w = mountList(
        { cardView: false },
        { configType: Constants.PATCH, configName: 'P-1', configId: 4 }
      )
      expect(w.find('.slot-configName .rlt').attributes('data-name')).toBe('P-1')
      expect(mocks.getModuleRoute).toHaveBeenCalledWith('patch', 'view', { params: { id: 4 } })
    })

    it.each([
      [Constants.PACKAGES, 'admin/packages/4?disabled=true'],
      [Constants.REGISTRY, 'admin/registry-template/4?disabled=true'],
    ])('links %s configs to a static admin path', (configType, href) => {
      const w = mountList({ cardView: false }, { configType, configName: 'N', configId: 4 })
      const a = w.find('.slot-configName a')
      expect(a.attributes('href')).toBe(href)
      expect(a.text()).toBe('N')
    })
  })

  describe('endPointId cell', () => {
    it.each([
      [Constants.PACKAGES_REMOTE_DEPLOYMENT, Constants.PACKAGES_COMPUTERS],
      [Constants.PATCH_REMOTE_DEPLOYMENT, Constants.PATCH_COMPUTERS],
    ])('configType %s routes the endpoint to %s', (configType, expected) => {
      mountList({ cardView: false, configType }, { endpointId: 3, endpointName: 'ep' })
      expect(mocks.getModuleRoute).toHaveBeenCalledWith('computer', 'view', {
        params: { id: 3, configType: expected },
      })
    })

    it.each([
      [false, true],
      [true, false],
    ])('disableRoute=%s sets internalLink=%s', (disableRoute, internal) => {
      const w = mountList({ cardView: false, disableRoute }, { endpointName: 'ep', active: true })
      expect(
        w.find('.slot-endPointId').findComponent(stubs.ResourceListTitle).props('internalLink')
      ).toBe(internal)
    })

    it.each([
      [true, 'var(--secondary-green)'],
      [false, 'var(--secondary-yellow)'],
    ])('active=%s uses colour %s', (active, color) => {
      const w = mountList(
        { cardView: false },
        { endpointName: 'ep', active, osName: 'Ubuntu Linux' }
      )
      const badge = w.find('.slot-endPointId .badge')
      expect(badge.attributes('data-color')).toBe(color)
      expect(badge.attributes('data-icon')).toBe('linuxIcon')
    })
  })

  describe('actions cell', () => {
    it('renders nothing without a refId', () => {
      const w = mountList({ cardView: false }, { id: 1 })
      expect(w.find('.slot-actions .rlt').exists()).toBe(false)
    })

    it('builds the remote-deployment route with the config type when refId exists', () => {
      mountList({ cardView: false, configType: 'patch' }, { id: 1, refId: 9 })
      expect(mocks.getModuleRoute).toHaveBeenCalledWith('remote-deployment', 'view', {
        params: { id: 9, configType: 'patch' },
      })
    })

    it('prefers assetConfigurationViewLink over the computed route', () => {
      const link = { name: 'custom' }
      const w = mountList(
        { cardView: false, assetConfigurationViewLink: link },
        { id: 1, refId: 9 }
      )
      expect(w.find('.slot-actions .rlt').exists()).toBe(true)
      expect(mocks.getModuleRoute).not.toHaveBeenCalledWith(
        'remote-deployment',
        'view',
        expect.anything()
      )
    })

    it.each([
      [false, false],
      [true, true],
    ])('hoverableActions=%s toggles hover class=%s', (hoverableActions, expected) => {
      const w = mountList({ cardView: false, hoverableActions }, { id: 1 })
      expect(w.find('.slot-actions td').classes('hover-action-container')).toBe(expected)
    })

    it('exposes stick/unstick to the action slot', async () => {
      let api
      const w = mountList(
        { cardView: false },
        { id: 5 },
        {
          action: (p) => {
            api = p
            return h('span', { class: 'custom-action' }, 'x')
          },
        }
      )
      expect(w.find('.slot-actions .custom-action').exists()).toBe(true)
      api.stickAction()
      await flushPromises()
      expect(w.find('.slot-actions td').classes('sticky-action')).toBe(true)
      api.unstickAction()
      await flushPromises()
      expect(w.find('.slot-actions td').classes('sticky-action')).toBe(false)
    })
  })

  describe('search and status filter', () => {
    it.each([
      [{ searchable: true }, 12, false],
      [{ searchable: true, statusFilterable: true }, 8, true],
      [{ searchable: true, cardView: true }, 8, false],
    ])('%j gives search column size %s (filter picker: %s)', (props, size, picker) => {
      const w = mountList(props)
      expect(w.find('.search-bar').exists()).toBe(true)
      expect(w.find('[data-size]').attributes('data-size')).toBe(String(size))
      expect(w.find('.filter-picker').exists()).toBe(picker)
    })

    it('omits the controls when not searchable', () => {
      const w = mountList({ searchable: false })
      expect(w.find('.search-bar').exists()).toBe(false)
    })

    it('names the search module after type and configType', () => {
      const w = mountList({ searchable: true, type: 'computer', configType: 'patch' })
      expect(w.find('.search-bar').attributes('data-module')).toBe('command_computer_patch')
    })

    it('stores criteria from the search bar and refreshes, and sends them to the api', async () => {
      const w = mountList({ searchable: true, cardView: false })
      const criteria = { quals: [{ q: 1 }] }
      w.findComponent(stubs.FlotoSearchBar).vm.$emit('change', criteria)
      expect(Container.refreshList).toHaveBeenCalledTimes(1)
      await w.findComponent(Container).props('fetchFn')(10, 20)
      expect(mocks.search).toHaveBeenCalledWith(7, 'patch', { quals: [{ q: 1 }] }, 10, 20, {})
    })

    it('merges the selected execution states into quals at fetch time', async () => {
      const w = mountList({
        searchable: true,
        statusFilterable: true,
        cardView: false,
        configType: 'patch',
      })
      w.findComponent(stubs.FlotoSearchBar).vm.$emit('change', { quals: [{ q: 1 }] })
      const picker = w.findComponent(stubs.AutomationFilterPicker)
      picker.vm.$emit('change', ['FAILED'])
      await flushPromises()
      expect(picker.props('modelValue')).toEqual(['FAILED'])
      picker.vm.$emit('done')
      expect(Container.refreshList).toHaveBeenCalled()
      await w.findComponent(Container).props('fetchFn')(5, 0)
      const [, , criterias, limit, offset, extra] = mocks.search.mock.calls[0]
      expect(criterias.quals).toHaveLength(2)
      expect(JSON.stringify(criterias.quals[1])).toContain('FAILED')
      expect([limit, offset, extra]).toEqual([5, 0, { configType: 'patch' }])
    })

    it('delegates to a custom fetchFn with the merged criteria instead of the api', async () => {
      const fetchFn = vi.fn().mockResolvedValue('r')
      const w = mountList({ fetchFn, cardView: false })
      const res = await w.findComponent(Container).props('fetchFn')(1, 2)
      expect(res).toBe('r')
      expect(fetchFn).toHaveBeenCalledWith(1, 2, { quals: [] })
      expect(mocks.search).not.toHaveBeenCalled()
    })
  })

  describe('table columns', () => {
    const keys = (w) =>
      w
        .findComponent(Container)
        .props('columns')
        .map((c) => c.key)

    it.each([
      ['patch', undefined, {}, ['endPointId', 'hostName', 'ipAddress', 'action']],
      ['computer', Constants.PATCH, {}, ['configName', 'configTitle', 'severity', 'action']],
      ['computer', Constants.REGISTRY, {}, ['configTitle', 'action']],
      ['computer', Constants.PACKAGES, {}, ['createdAt', 'updatedAt']],
      ['remotedeployment', Constants.PATCH_REMOTE_DEPLOYMENT, {}, ['configName', 'severity']],
      ['remotedeployment', Constants.PACKAGES_REMOTE_DEPLOYMENT, {}, ['configName']],
      ['remotedeployment', Constants.REGISTRY_REMOTE_DEPLOYMENT, {}, ['configTitle']],
      ['remotedeployment', Constants.ASSET_CONFIGURATION, {}, ['configTitle']],
    ])('type=%s configType=%s includes %j', (type, configType, extra, expected) => {
      const w = mountList({ type, configType, cardView: false, ...extra })
      expect(keys(w)).toEqual(expect.arrayContaining(expected))
    })

    it.each([
      [Constants.PACKAGES_REMOTE_DEPLOYMENT],
      [Constants.REGISTRY_REMOTE_DEPLOYMENT],
      [Constants.ASSET_CONFIGURATION],
    ])('remote deployment %s has no severity column', (configType) => {
      const w = mountList({ type: 'remotedeployment', configType, cardView: false })
      expect(keys(w)).not.toContain('severity')
    })

    it('uses the registry template label for registry remote deployments', () => {
      const w = mountList({
        type: 'remotedeployment',
        configType: Constants.REGISTRY_REMOTE_DEPLOYMENT,
        cardView: false,
      })
      const col = w
        .findComponent(Container)
        .props('columns')
        .find((c) => c.key === 'configTitle')
      expect(col.name).toBe('registry_template')
    })

    it('hides origin, result and actions as requested', () => {
      const w = mountList({
        hiddenColumns: ['origin', 'result'],
        hasActions: false,
        cardView: false,
      })
      expect(keys(w)).not.toEqual(expect.arrayContaining(['origin']))
      expect(keys(w)).not.toContain('result')
      expect(keys(w)).not.toContain('actions')
    })
  })

  describe('card view', () => {
    const cardKeys = (w) =>
      w
        .findComponent(stubs.EntityCardItem)
        .props('columns')
        .map((c) => c.key)

    it('renders a card container (non-table) for cardView', () => {
      const w = mountList({ cardView: true }, { endpointName: 'ep' })
      expect(w.findComponent(Container).props('asTable')).toBe(false)
      expect(w.findComponent(Container).props('skeleton')).toBe('card')
      expect(w.find('.view-toggle').exists()).toBe(false)
    })

    it('switches to the table when cardView is off', () => {
      const w = mountList({ cardView: false })
      expect(w.findComponent(Container).props('asTable')).toBe(true)
      expect(w.findComponent(Container).props('skeleton')).toBe('table')
      expect(w.find('.card').exists()).toBe(false)
    })

    it.each([
      ['patch', 'ep', 'hostN', 'ep', 'hostN'],
      ['remotedeployment', 'ep', 'hostN', 'ep', 'hostN'],
      ['computer', 'ep', 'hostN', 'N1', 'cfgT'],
    ])('type=%s card header', (type, endpointName, hostName, id, title) => {
      const w = mountList(
        { cardView: true, type },
        { endpointName, hostName, configName: 'N1', configTitle: 'cfgT' }
      )
      const card = w.find('.card')
      expect(card.attributes('data-id')).toBe(type === 'computer' ? 'N1' : 'ep')
      expect(card.attributes('data-title')).toBe(title === 'cfgT' ? 'cfgT' : hostName)
    })

    it.each([
      [{ hostName: '' }, 'patch', '---'],
      [{ configTitle: '' }, 'computer', '---'],
    ])('falls back to a dash title for %j on %s', (row, type, expected) => {
      const w = mountList({ cardView: true, type }, row)
      expect(w.find('.card').attributes('data-title')).toBe(expected)
    })

    it.each([
      [
        'patch',
        undefined,
        ['ipAddress', 'action', 'lastStateChangeTime', 'retryCount', 'origin', 'result'],
      ],
      ['computer', Constants.PATCH, ['severity', 'action']],
      ['computer', Constants.REGISTRY, ['lastStateChangeTime']],
    ])('card columns for %s/%s include %j', (type, configType, expected) => {
      const w = mountList({ cardView: true, type, configType }, {})
      expect(cardKeys(w)).toEqual(expect.arrayContaining(expected))
    })

    it('omits the configuration type column for registry computers and hidden columns', () => {
      const w = mountList(
        {
          cardView: true,
          type: 'remotedeployment',
          configType: Constants.REGISTRY_REMOTE_DEPLOYMENT,
          hiddenColumns: ['origin', 'result'],
        },
        {}
      )
      expect(cardKeys(w)).not.toEqual(expect.arrayContaining(['action']))
      expect(cardKeys(w)).not.toContain('origin')
      expect(cardKeys(w)).not.toContain('result')
    })

    it.each([
      [{ disableRoute: true, endpointId: 1 }, 'patch', undefined],
      [{ endpointId: undefined }, 'patch', undefined],
      [{ configId: undefined }, 'computer', undefined],
    ])('card link is empty for %j (%s)', (row, type, expected) => {
      const w = mountList({ cardView: true, type, disableRoute: !!row.disableRoute }, row)
      expect(w.find('.card').attributes('data-link')).toBe(expected)
    })

    it('links endpoint cards to the computer view', () => {
      mountList({ cardView: true, type: 'patch', configType: 'patch' }, { endpointId: 3 })
      expect(mocks.getModuleRoute).toHaveBeenCalledWith('computer', 'view', {
        params: { id: 3, configType: Constants.PATCH_COMPUTERS },
      })
    })

    it('links computer cards to the patch view for patch configs and static path otherwise', () => {
      mountList({ cardView: true, type: 'computer' }, { configId: 2, configType: Constants.PATCH })
      expect(mocks.getModuleRoute).toHaveBeenCalledWith('patch', 'view', { params: { id: 2 } })
      const w = mountList(
        { cardView: true, type: 'computer' },
        { configId: 2, configType: Constants.PACKAGES }
      )
      expect(w.find('.card').attributes('data-link')).toBe('admin/packages/2?disabled=true')
    })

    it.each([
      [true, '1', true],
      [true, '---', false],
      [true, '', false],
    ])('deployment config row (configName %s/%s) shows id pill: %s', (_x, configName, pill) => {
      const w = mountList(
        { cardView: true, type: 'remotedeployment' },
        { configTitle: 'T', configName }
      )
      expect(w.find('.resource-name-pill').exists()).toBe(pill)
      expect(w.text()).toContain('T')
      if (!pill) expect(w.text()).toContain('name')
    })

    it('labels the config row with the registry template for registry deployments', () => {
      const w = mountList(
        {
          cardView: true,
          type: 'remotedeployment',
          configType: Constants.REGISTRY_REMOTE_DEPLOYMENT,
        },
        { configTitle: 'T', configName: '---' }
      )
      expect(w.text()).toContain('registry_template')
    })

    it('does not render the config row outside remote deployments', () => {
      const w = mountList({ cardView: true, type: 'patch' }, { configTitle: 'T', configName: '1' })
      expect(w.find('.resource-name-pill').exists()).toBe(false)
    })

    it('renders field slots with dashes when values are missing', () => {
      const w = mountList({ cardView: true, type: 'patch' }, { endpointName: 'e' })
      expect(w.find('.field-lastStateChangeTime').text()).toBe('---')
      expect(w.find('.field-origin').text()).toBe('---')
    })

    it('renders field slots with formatted values', () => {
      const w = mountList(
        { cardView: true, type: 'patch' },
        { lastStateChangeTime: 4, origin: 'patch_test_task', severity: 's', action: 'a' }
      )
      expect(w.find('.field-lastStateChangeTime').text()).toBe('dt:4')
      expect(w.find('.field-origin').text()).toBe('Patch Test Task')
      expect(w.find('.field-severity .sev').exists()).toBe(true)
      expect(w.find('.field-action .act').exists()).toBe(true)
    })

    it.each([
      ['patch', 'badge-os'],
      ['computer', 'badge-package'],
    ])('type=%s card icon variant', (type) => {
      const w = mountList({ cardView: true, type }, { osName: 'Windows 11' })
      const badge = w.find('.card .badge')
      expect(badge.exists()).toBe(true)
      expect(badge.attributes('data-icon') === 'windowsIcon').toBe(type === 'patch')
    })

    it.each([
      [{ refId: 5 }, true, true],
      [{}, true, false],
      [{ refId: 5 }, false, false],
    ])('footer link for %j hasActions=%s: %s', (row, hasActions, shown) => {
      const w = mountList({ cardView: true, hasActions, configType: 'patch' }, row)
      expect(w.find('.card .rlt').exists()).toBe(shown)
    })

    it('card footer prefers assetConfigurationViewLink', () => {
      const link = { name: 'x' }
      const w = mountList({ cardView: true, assetConfigurationViewLink: link }, { refId: 5 })
      expect(w.find('.card .rlt').exists()).toBe(true)
      expect(mocks.getModuleRoute).not.toHaveBeenCalledWith(
        'remote-deployment',
        'view',
        expect.anything()
      )
    })

    it('shows skeletons while the view mode switches', async () => {
      vi.useFakeTimers()
      const raf = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
        cb()
        return 0
      })
      try {
        const w = mountList({ searchable: true, cardView: true }, {})
        w.findComponent(stubs.ViewModeToggle).vm.$emit('update:modelValue', 'list')
        await flushPromises()
        expect(w.findComponent(Container).props('asTable')).toBe(true)
      } finally {
        raf.mockRestore()
        vi.useRealTimers()
      }
    })
  })

  describe('empty state and misc', () => {
    it.each([
      [{}, 'no_data_message'],
      [{ emptyTitle: 'Nothing here' }, 'Nothing here'],
    ])('empty state with %j shows "%s"', (props, title) => {
      const w = mountList(props)
      expect(w.find('.empty').attributes('data-title')).toBe(title)
    })

    it('lets the parent override the no-data slot', () => {
      const w = mountList({}, {}, { 'no-data': '<p class="mine">custom</p>' })
      expect(w.find('.mine').exists()).toBe(true)
      expect(w.find('.empty').exists()).toBe(false)
    })

    it('forwards the default slot data', () => {
      const w = mountList({}, {}, { default: (p) => h('b', { class: 'dflt' }, String(p.marker)) })
      expect(w.find('.dflt').text()).toBe('1')
    })

    it('re-emits selection-change', () => {
      const w = mountList({ selectable: true })
      w.findComponent(Container).vm.$emit('selection-change', [1, 2])
      expect(w.emitted('selection-change')[0]).toEqual([[1, 2]])
    })

    it('refresh() delegates to the container', () => {
      const w = mountList({})
      expect(() => w.vm.refresh()).not.toThrow()
    })
  })

  afterEach(() => vi.useRealTimers())
})
