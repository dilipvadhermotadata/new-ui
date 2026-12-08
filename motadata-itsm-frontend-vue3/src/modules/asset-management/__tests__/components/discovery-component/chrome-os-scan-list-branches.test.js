import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const h = await vi.hoisted(async () => {
  const { vi } = await import('vitest')
  return {
    modules: { value: [] },
    item: {},
    getApi: vi.fn(),
    createApi: vi.fn(),
    updateApi: vi.fn(),
    deleteApi: vi.fn(),
    runNow: vi.fn(),
    title: vi.fn(() => 'Asset/CI'),
    slots: {
      edit: vi.fn(),
      update: vi.fn(),
      remove: vi.fn(),
      refreshList: vi.fn(),
      create: vi.fn(),
      submit: vi.fn(),
      cancel: vi.fn(),
      resetForm: vi.fn(),
    },
    listRefresh: vi.fn(),
  }
})

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}(${Object.values(p).join(',')})` : k),
    tc: (k, n) => (n ? `${k}#${n}` : k),
    __t: (k) => `__${k}`,
    __tc: (k) => `__${k}`,
  }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    get availableModules() {
      return h.modules
    },
  }),
}))
vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', CMDB: 'cmdb', ASSET_HARDWARE: 'asset_hardware' },
}))
vi.mock('@/filters/datetime.js', () => ({ default: (v, _a, b) => `dt:${v}${b ? ':b' : ''}` }))
vi.mock('../../../api/chrome-os-scan-api', () => ({
  createChromeOsScanApi: h.createApi,
  runNowDiscoveryApi: h.runNow,
  getChromeOsScanApi: h.getApi,
  updateChromeOsScanApi: h.updateApi,
  deleteChromeOsScanApi: h.deleteApi,
}))
vi.mock('../../../helpers/asset-ci-label', () => ({ assetCiTitle: h.title }))

import ChromeOsScanList from '../../../components/discovery-component/chrome-os-scan-list.vue'

const stub = (name, props = [], extra = {}) => ({
  name,
  props,
  template: '<div><slot /></div>',
  ...extra,
})
const stubs = {
  FlotoCrudContainer: {
    name: 'FlotoCrudContainer',
    props: ['fetchFn', 'deleteFn', 'createFn', 'updateFn', 'columns', 'defaultItem'],
    emits: ['pageChange'],
    setup: () => ({ h }),
    methods: { refresh: () => h.listRefresh() },
    template: `<div>
      <slot name="add-controls" :refreshList="h.slots.refreshList" :create="h.slots.create" />
      <slot name="form-header" :item="h.item" />
      <slot name="before-list" />
      <slot name="form-items" :item="h.item" :resetForm="h.slots.resetForm" />
      <slot name="form-actions" :submit="h.slots.submit" :cancel="h.slots.cancel" :item="h.item" :processing="true" />
      <slot name="name" :item="h.item" :edit="h.slots.edit" />
      <slot name="discoveryScan" :item="h.item" :update="h.slots.update" />
      <slot name="pollingScan" :item="h.item" :update="h.slots.update" />
      <slot name="createdBy" :item="h.item" />
      <slot name="actions" :item="h.item" :remove="h.slots.remove" :edit="h.slots.edit" :refreshList="h.slots.refreshList" />
    </div>`,
  },
  MRow: stub('MRow'),
  MCol: stub('MCol'),
  MIcon: { name: 'MIcon', emits: ['click'], template: '<i @click="$emit(\'click\')" />' },
  MInput: {
    name: 'MInput',
    props: ['modelValue'],
    emits: ['update:modelValue', 'enterKey'],
    template: '<div><slot name="prefix" /></div>',
  },
  MButton: {
    name: 'MButton',
    props: ['loading'],
    emits: ['click'],
    template: '<button :data-id="$attrs.id" @click="$emit(\'click\')"><slot /></button>',
  },
  MAlert: { name: 'MAlert', template: '<div><slot /><slot name="close-btn" /></div>' },
  MSwitch: {
    name: 'MSwitch',
    props: ['checked'],
    emits: ['change'],
    template: '<i />',
  },
  FlotoAnchorLink: {
    name: 'FlotoAnchorLink',
    emits: ['click'],
    template: '<a @click="$emit(\'click\')"><slot /></a>',
  },
  FlotoTechnicianPicker: {
    name: 'FlotoTechnicianPicker',
    props: { modelValue: null, disabled: Boolean },
    template: '<div />',
  },
  BulkUpdateErrorDrawer: stub('BulkUpdateErrorDrawer', ['moduleName', 'errors']),
  ChromeOsScanForm: stub('ChromeOsScanForm', ['formData', 'resetForm']),
  ScheduleDrawer: {
    name: 'ScheduleDrawer',
    props: ['item', 'updateFn'],
    emits: ['refresh'],
    template: '<i />',
  },
  DiscoverNewAsset: stub('DiscoverNewAsset', ['handleScanNewAsset', 'confirmMessage']),
  PollingExistingAsset: stub('PollingExistingAsset', [
    'handleScanExistingAsset',
    'confirmMessage',
    'scanType',
    'scanTypeIcon',
  ]),
  ActionMenu: {
    name: 'ActionMenu',
    props: ['item', 'updateFn', 'deleteFn', 'resourceId', 'moduleName'],
    emits: ['refresh', 'bulk-update-error'],
    template: '<i />',
  },
}

const mountList = (item = {}) => {
  h.item = { discoverySchedule: {}, pollingSchedule: {}, ...item }
  return shallowMount(ChromeOsScanList, { global: { stubs } })
}
const crud = (w) => w.findComponent({ name: 'FlotoCrudContainer' })

describe('chrome-os-scan-list', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    h.modules = { value: [] }
    h.getApi.mockResolvedValue({ items: [], total: 0 })
    h.createApi.mockResolvedValue({})
    h.updateApi.mockResolvedValue({})
    h.deleteApi.mockResolvedValue()
    h.runNow.mockResolvedValue()
  })

  describe('crud wiring', () => {
    it('lists columns with the actions column narrow', () => {
      const cols = crud(mountList()).props('columns')
      expect(cols.map((c) => c.key)).toEqual([
        'name',
        'discoveryScan',
        'pollingScan',
        'createdBy',
        'actions',
      ])
      expect(cols.at(-1).width).toBe('120px')
    })

    it('fetch uses no filter without a search term', async () => {
      await crud(mountList()).props('fetchFn')(10, 20)
      expect(h.getApi).toHaveBeenCalledWith({}, 10, 20)
    })

    it('fetch filters by the typed name and enter refreshes', async () => {
      const w = mountList()
      w.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'lab')
      await flushPromises()
      await crud(w).props('fetchFn')(5, 0)
      expect(h.getApi).toHaveBeenCalledWith({ name: 'lab' }, 5, 0)
      w.findComponent({ name: 'MInput' }).vm.$emit('enterKey')
      expect(h.slots.refreshList).toHaveBeenCalledTimes(1)
    })

    it('create button starts the create flow', async () => {
      await mountList().findAll('button')[0].trigger('click')
      expect(h.slots.create).toHaveBeenCalledTimes(1)
    })

    it('create always enables the scan', async () => {
      await crud(mountList()).props('createFn')({ name: 'n' })
      expect(h.createApi).toHaveBeenCalledWith({ name: 'n', enabled: true })
    })

    it('update and delete delegate to the api', async () => {
      const w = mountList()
      await crud(w).props('updateFn')({ id: 1 })
      expect(h.updateApi).toHaveBeenCalledWith({ id: 1 })
      await crud(w).props('deleteFn')({ id: 9, name: 'ignored' })
      expect(h.deleteApi).toHaveBeenCalledWith(9)
    })

    it('exposed refresh refreshes the list', () => {
      mountList().vm.refresh()
      expect(h.listRefresh).toHaveBeenCalledTimes(1)
    })
  })

  describe('form', () => {
    it.each([
      [{}, 'value_chromeos_scan(create)', 'save'],
      [{ id: 3 }, 'value_chromeos_scan(edit)', 'update'],
    ])('%j', (item, header, label) => {
      const w = mountList(item)
      expect(w.text()).toContain(header)
      expect(w.find('[data-id="update-save-btn"]').text()).toBe(label)
    })

    it('save shows loading and submits; cancel cancels', async () => {
      const w = mountList()
      const save = w.find('[data-id="update-save-btn"]')
      expect(
        w
          .findAllComponents({ name: 'MButton' })
          .find((b) => b.attributes('data-id') === 'update-save-btn')
          .props('loading')
      ).toBe(true)
      await save.trigger('click')
      await w.find('[data-id="cancel-btn"]').trigger('click')
      expect(h.slots.submit).toHaveBeenCalledTimes(1)
      expect(h.slots.cancel).toHaveBeenCalledTimes(1)
    })

    it('form body receives the item and reset handler', () => {
      const w = mountList({ id: 1 })
      const f = w.findComponent({ name: 'ChromeOsScanForm' })
      expect(f.props('formData')).toMatchObject({ id: 1 })
      expect(f.props('resetForm')).toBe(h.slots.resetForm)
    })
  })

  describe('bulk update errors', () => {
    it('hidden by default', () => {
      expect(mountList().findComponent({ name: 'MAlert' }).exists()).toBe(false)
    })

    it('an empty error list stays hidden', async () => {
      const w = mountList()
      w.findComponent({ name: 'ActionMenu' }).vm.$emit('bulk-update-error', [])
      await flushPromises()
      expect(w.findComponent({ name: 'MAlert' }).exists()).toBe(false)
    })

    it('shows a count message and details drawer, closable, cleared on page change', async () => {
      const w = mountList()
      const errors = [{ id: 1 }, { id: 2 }]
      w.findComponent({ name: 'ActionMenu' }).vm.$emit('bulk-update-error', errors)
      await flushPromises()
      expect(w.text()).toContain('bulk_update_error(asset_hardware#2)')
      const drawer = w.findComponent({ name: 'BulkUpdateErrorDrawer' })
      expect(drawer.props('errors')).toEqual(errors)
      expect(drawer.props('moduleName')).toBe('asset_hardware')
      const close = w.findAllComponents({ name: 'MIcon' }).at(-1)
      close.vm.$emit('click')
      await flushPromises()
      expect(w.findComponent({ name: 'MAlert' }).exists()).toBe(false)

      w.findComponent({ name: 'ActionMenu' }).vm.$emit('bulk-update-error', errors)
      await flushPromises()
      crud(w).vm.$emit('pageChange')
      await flushPromises()
      expect(w.findComponent({ name: 'MAlert' }).exists()).toBe(false)
    })
  })

  describe('name and creator', () => {
    it('name link opens the editor', async () => {
      const w = mountList({ name: 'Scan A' })
      const a = w.find('a')
      expect(a.text()).toBe('Scan A')
      await a.trigger('click')
      expect(h.slots.edit).toHaveBeenCalledTimes(1)
    })

    it('creator is read-only and shows the creation time', () => {
      const w = mountList({ createdBy: 4, createdAt: 99 })
      const p = w.findComponent({ name: 'FlotoTechnicianPicker' })
      expect(p.props('modelValue')).toBe(4)
      expect(p.props('disabled')).toBe(true)
      expect(w.text()).toContain('dt:99:b')
    })
  })

  describe.each([
    ['discovery', 'discoverySchedule', 'lastRunDate', 'nextRunDate', 'discoveryDisabled', 0],
    [
      'polling',
      'pollingSchedule',
      'pollingLastRunDate',
      'pollingNextRunDate',
      'pollingDisabled',
      1,
    ],
  ])('%s schedule column', (_, scheduleKey, lastKey, nextKey, disabledKey, switchIndex) => {
    it('says not scheduled without a frequency', () => {
      const w = mountList({ [scheduleKey]: {} })
      expect(w.text()).toContain('__not_scheduled')
      expect(w.findAllComponents({ name: 'MSwitch' })).toHaveLength(0)
    })

    it.each([
      ['both dates', { [lastKey]: 10, [nextKey]: 20 }, true, true],
      ['last only', { [lastKey]: 10 }, true, false],
      ['next only', { [nextKey]: 20 }, false, true],
      ['no dates', {}, false, false],
    ])('scheduled with %s', (__, dates, hasLast, hasNext) => {
      const w = mountList({ [scheduleKey]: { frequency: 'daily' }, ...dates })
      const text = w.text()
      expect(text).toContain('daily')
      expect(text.includes('dt:10')).toBe(hasLast)
      expect(text.includes('dt:20')).toBe(hasNext)
    })

    it.each([
      [false, true],
      [undefined, true],
      [true, false],
    ])('%s=%s shows the switch as checked=%s', (disabled, checked) => {
      const w = mountList({ [scheduleKey]: { frequency: 'daily' }, [disabledKey]: disabled })
      const sw = w.findAllComponents({ name: 'MSwitch' })
      expect(sw.at(sw.length === 2 ? switchIndex : 0).props('checked')).toBe(checked)
    })

    it.each([
      [true, false],
      [false, true],
    ])('toggling to %s saves %s=%s', (value, saved) => {
      const item = {
        id: 1,
        [scheduleKey]: { frequency: 'daily' },
        discoveryDisabled: false,
        pollingDisabled: false,
      }
      const w = mountList(item)
      const sw = w.findAllComponents({ name: 'MSwitch' })
      sw.at(sw.length === 2 ? switchIndex : 0).vm.$emit('change', value)
      expect(h.slots.update).toHaveBeenCalledWith(
        expect.objectContaining({ id: 1, [disabledKey]: saved })
      )
    })
  })

  describe('row actions', () => {
    it('schedule drawer edits through updateFn and refreshes the list', async () => {
      const w = mountList({ id: 6 })
      const d = w.findComponent({ name: 'ScheduleDrawer' })
      expect(d.props('item')).toMatchObject({ id: 6 })
      await d.props('updateFn')({ id: 6 })
      expect(h.updateApi).toHaveBeenCalledWith({ id: 6 })
      d.vm.$emit('refresh')
      expect(h.slots.refreshList).toHaveBeenCalled()
    })

    it('discover new asset runs a scan with the chosen purpose', () => {
      const w = mountList({ id: 6 })
      w.findComponent({ name: 'DiscoverNewAsset' }).props('handleScanNewAsset')('purpose')
      expect(h.runNow).toHaveBeenCalledWith(6, 'scan_new_asset', 'purpose')
    })

    it('polling existing assets runs an update scan', () => {
      const w = mountList({ id: 6 })
      const p = w.findComponent({ name: 'PollingExistingAsset' })
      p.props('handleScanExistingAsset')('ignored')
      expect(h.runNow).toHaveBeenCalledWith(6, 'update_existing_asset')
      expect(p.props('scanType')).toBe('__poll_existing_asset')
      expect(p.props('scanTypeIcon')).toBe('search')
    })

    it.each([
      [[], false, false],
      [['asset'], true, false],
      [['cmdb'], false, true],
      [['asset', 'cmdb'], true, true],
    ])('licenses %j label the confirmations from %s/%s', (modules, asset, cmdb) => {
      h.modules = { value: modules }
      const w = mountList()
      expect(h.title).toHaveBeenCalledWith(asset, cmdb)
      expect(w.findComponent({ name: 'DiscoverNewAsset' }).props('confirmMessage')).toBe(
        'ask_newly_scanned_asset(Asset/CI)'
      )
      expect(w.findComponent({ name: 'PollingExistingAsset' }).props('confirmMessage')).toBe(
        'confirm_existing_asset(Asset/CI)'
      )
    })

    it('treats missing license data as no modules', () => {
      h.modules = { value: undefined }
      mountList()
      expect(h.title).toHaveBeenCalledWith(false, false)
    })

    it('action menu is wired for this item', () => {
      const w = mountList({ id: 6 })
      const m = w.findComponent({ name: 'ActionMenu' })
      expect(m.props('resourceId')).toBe(6)
      expect(m.props('moduleName')).toBe('chromeos_scan')
      expect(m.props('updateFn')).toBe(h.slots.edit)
      expect(m.props('deleteFn')).toBe(h.slots.remove)
      m.vm.$emit('refresh')
      expect(h.slots.refreshList).toHaveBeenCalled()
    })
  })
})
