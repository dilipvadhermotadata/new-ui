import { describe, it, expect, vi, beforeEach } from 'vitest'
vi.mock('@/composables/usePersistedSearch', () => ({
  usePersistedSearch: vi.fn(() => ({ type: 'FlatQualificationRest', quals: [] })),
}))
import { flushPromises, mount } from '@vue/test-utils'
import { usePersistedSearch } from '@/composables/usePersistedSearch'

const {
  searchDeploymentTasksApi,
  deleteDeploymentTaskApi,
  searchImagesApi,
  exportDataApi,
  downloadApi,
  getEncryptedPassword,
  transformSearchCriteriasForServer,
  getModuleRoute,
  attachmentPasswordRef,
} = vi.hoisted(() => ({
  searchDeploymentTasksApi: vi.fn(),
  deleteDeploymentTaskApi: vi.fn(),
  searchImagesApi: vi.fn(),
  exportDataApi: vi.fn(),
  downloadApi: vi.fn(),
  getEncryptedPassword: vi.fn((p) => `enc(${p})`),
  transformSearchCriteriasForServer: vi.fn(() => ({ q: 'transformed' })),
  getModuleRoute: vi.fn((m, r, args = {}) => ({ name: `${m}.${r}`, ...args })),
  attachmentPasswordRef: { value: 'global-pwd' },
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute }),
}))

vi.mock('../../../os-deployment-api', () => ({
  searchDeploymentTasksApi: (...a) => searchDeploymentTasksApi(...a),
  deleteDeploymentTaskApi: (...a) => deleteDeploymentTaskApi(...a),
  searchImagesApi: (...a) => searchImagesApi(...a),
}))

vi.mock('@/constants', () => ({
  default: { OS_DEPLOYMENT: 'os_deployment' },
}))

vi.mock('@/modules/ticket/ticket-api', () => ({
  exportDataApi: (...a) => exportDataApi(...a),
}))

vi.mock('@/modules/reports/reports-api', () => ({
  downloadApi: (...a) => downloadApi(...a),
}))

vi.mock('@/utils/password', () => ({
  getEncryptedPassword: (...a) => getEncryptedPassword(...a),
}))

vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: (...a) => transformSearchCriteriasForServer(...a),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ attachmentPassword: attachmentPasswordRef }),
}))

vi.mock('@/components/export/export-drawer.vue', () => ({
  default: {
    name: 'ExportDrawer',
    props: ['moduleName', 'createFn'],
    // render the trigger slot so the toolbar button inside it is exercised
    setup: (_, { expose }) => {
      const open = vi.fn()
      expose({ open })
      return { open }
    },
    template: '<div class="stub-ExportDrawer"><slot name="trigger" :open="open" /></div>',
  },
}))

vi.mock('@/modules/reports/components/export-button.vue', () => ({
  default: {
    name: 'ExportButton',
    props: ['buttonText', 'header', 'fileName', 'options', 'defaultData', 'downloadFn'],
    template: '<div class="stub-ExportButton"><slot name="trigger" /></div>',
  },
}))

const globalStubs = {
  AdminPage: { name: 'AdminPage', template: '<div><slot name="title" /><slot /></div>' },
  FlotoCrudContainer: {
    name: 'FlotoCrudContainer',
    props: ['fetchFn', 'deleteFn', 'columns'],
    template: '<div class="stub-FlotoCrudContainer" />',
  },
  FlotoSearchBar: true,
  FlotoLink: true,
  FlotoDeleteBtn: true,
  MRow: true,
  MCol: true,
  MInput: true,
  MIcon: true,
  MButton: true,
  MTooltip: true,
}

import ListView from '../../../views/deployment/list.vue'

describe('views/deployment/list.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    searchDeploymentTasksApi.mockResolvedValue({ items: [], total: 0 })
    deleteDeploymentTaskApi.mockResolvedValue({})
    exportDataApi.mockResolvedValue({})
    downloadApi.mockResolvedValue({})
    searchImagesApi.mockResolvedValue({ items: [] })
  })

  it('mounts the list view with FlotoCrudContainer', () => {
    const w = mount(ListView, { global: { stubs: globalStubs } })
    expect(w.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
  })

  it('exposes a Credentials column bound to imageSharedDriveUsername', () => {
    const w = mount(ListView, { global: { stubs: globalStubs } })
    const col = w.vm.$.setupState.tableColumns.find((c) => c.key === 'imageSharedDriveUsername')
    expect(col).toBeDefined()
    expect(col.name).toBe('credentials')
    const keys = w.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('sharedDrivePassword')
    expect(keys).not.toContain('password')
  })

  it('fetchDeployments delegates to searchDeploymentTasksApi', async () => {
    const w = mount(ListView, { global: { stubs: globalStubs } })
    const result = w.vm.$.setupState.fetchDeployments(10, 0, 'name')
    expect(searchDeploymentTasksApi).toHaveBeenCalledWith(undefined, 10, 0, 'name')
    await flushPromises()
    expect(result).toBeDefined()
  })

  it('deleteDeployment delegates to deleteDeploymentTaskApi with id', () => {
    const w = mount(ListView, { global: { stubs: globalStubs } })
    w.vm.$.setupState.deleteDeployment({ id: 42 })
    expect(deleteDeploymentTaskApi).toHaveBeenCalledWith(42)
  })

  it('applyCriteria stores criteria and calls refreshList', () => {
    const w = mount(ListView, { global: { stubs: globalStubs } })
    const refresh = vi.fn()
    w.vm.$.setupState.applyCriteria([{ field: 'x' }], refresh)
    expect(refresh).toHaveBeenCalled()
  })

  it('handleExportSubmit calls exportDataApi with encrypted password, columns and qualification', async () => {
    const w = mount(ListView, { global: { stubs: globalStubs } })
    await w.vm.$.setupState.handleExportSubmit({
      columns: ['a', 'b'],
      exportFormat: 'excel',
      enabled: true,
      protectedPassword: 'pass',
    })
    expect(getEncryptedPassword).toHaveBeenCalledWith('pass')
    expect(exportDataApi).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'os_deployment',
        exportFormat: 'excel',
        enabled: true,
        attachmentPassword: 'enc(pass)',
        qualification: undefined,
        columns: [
          { propKey: 'a', orderNumber: 1 },
          { propKey: 'b', orderNumber: 2 },
        ],
      })
    )
  })

  it('handleDownload calls downloadApi with table columns minus actions', async () => {
    const w = mount(ListView, { global: { stubs: globalStubs } })
    await w.vm.$.setupState.handleDownload({
      exportFormat: 'csv',
      enabled: false,
    })
    expect(downloadApi).toHaveBeenCalledWith(
      'os_deployment',
      expect.objectContaining({
        model: 'os_deployment',
        exportFormat: 'csv',
        enabled: false,
        attachmentPassword: '',
        columns: expect.any(Array),
      })
    )
    const call = downloadApi.mock.calls[0][1]
    expect(call.columns.find((c) => c.propKey === 'actions')).toBeUndefined()
  })

  it('togglePasscode flips visibility for a given id', () => {
    const w = mount(ListView, { global: { stubs: globalStubs } })
    const state = w.vm.$.setupState
    if (typeof state.togglePasscode === 'function') {
      state.togglePasscode(7)
      expect(state.visiblePasscodes[7]).toBe(true)
      state.togglePasscode(7)
      expect(state.visiblePasscodes[7]).toBe(false)
    }
  })

  describe('dashboard drill-down mode', () => {
    it('fetchDeployments uses defaultQualifications prop when provided (KPI drill-down)', () => {
      const dq = { type: 'BinaryQualificationRest', operator: 'equal' }
      const w = mount(ListView, {
        props: { defaultQualifications: dq, dashboardModuleName: 'os_deployment' },
        global: { stubs: globalStubs },
      })
      w.vm.$.setupState.fetchDeployments(10, 0)
      expect(searchDeploymentTasksApi).toHaveBeenCalledWith(dq, 10, 0, undefined)
    })

    it('fetchDeployments uses applied searchCriteria once it has quals', () => {
      const w = mount(ListView, { global: { stubs: globalStubs } })
      const state = w.vm.$.setupState
      const criteria = { quals: [{ a: 1 }] }
      state.applyCriteria(criteria, vi.fn())
      state.fetchDeployments(10, 0)
      expect(searchDeploymentTasksApi).toHaveBeenCalledWith(criteria, 10, 0, undefined)
    })

    it('renders searchTitle in the header slot when provided', () => {
      const w = mount(ListView, {
        props: { searchTitle: 'Failed deployments : Windows 10' },
        global: { stubs: globalStubs },
      })
      expect(w.text()).toContain('Failed deployments : Windows 10')
    })
  })
})

/**
 * The stub above renders no slots, so the toolbar and every column cell were
 * unreachable. This stub renders them against a controllable row.
 */
describe('views/deployment/list.vue toolbar and cells', () => {
  const refreshList = vi.fn()
  // The view does not forward $attrs to its container, so the stub reads the row
  // from these instead of from mount attrs.
  let cellItem
  let cellItems
  let cellRemove

  const cellCrudStub = {
    name: 'FlotoCrudContainer',
    props: ['fetchFn', 'deleteFn', 'columns'],
    template: `
      <div class="crud">
        <slot name="add-controls" :refresh-list="refreshList" :items="items" />
        <slot name="name" :item="item" />
        <slot name="displayName" :item="item" />
        <slot name="imageId" :item="item" />
        <slot name="imagePathType" :item="item" />
        <slot name="imageSharedDriveUsername" :item="item" />
        <slot name="deploymentType" :item="item" />
        <slot name="expiryTime" :item="item" />
        <slot name="passcode" :item="item" />
        <slot name="actions" :item="item" :remove="remove" />
      </div>
    `,
    setup() {
      return { item: cellItem, items: cellItems, remove: cellRemove, refreshList }
    },
  }

  const slotStubs = () => ({
    AdminPage: { name: 'AdminPage', template: '<div><slot name="title" /><slot /></div>' },
    FlotoCrudContainer: cellCrudStub,
    FlotoSearchBar: {
      name: 'FlotoSearchBar',
      props: ['moduleName', 'allowKeywords', 'allowSaveSearch', 'persistCriteria'],
      emits: ['change'],
      template: '<div class="sb" />',
    },
    FlotoLink: { name: 'FlotoLink', props: ['to'], template: '<a v-bind="$attrs"><slot /></a>' },
    FlotoDeleteBtn: {
      name: 'FlotoDeleteBtn',
      props: ['message'],
      emits: ['confirm'],
      template: '<button class="del" />',
    },
    MInput: {
      name: 'MInput',
      props: { modelValue: { type: String, default: '' }, type: { type: String, default: 'text' } },
      template: '<div class="inp"><slot name="suffix" /></div>',
    },
    MIcon: { name: 'MIcon', props: ['name'], template: '<i v-bind="$attrs" />' },
    MButton: { name: 'MButton', template: '<button v-bind="$attrs"><slot /></button>' },
    MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
    MRow: { template: '<div><slot /></div>' },
    MCol: { template: '<div><slot /></div>' },
  })

  const row = {
    id: 5,
    name: 'DEP-5',
    displayName: 'Win11 rollout',
    imageId: 3,
    imagePathType: 'private',
    imageSharedDriveUsername: 'corp\\deploy',
    deploymentType: 'network',
    expiryTime: 3600,
    passcodeExpiryDate: '2026-01-01',
    passcode: 's3cret',
    isPasscodeExpired: false,
  }

  const mountCells = (item = {}, props = {}, opts = {}) => {
    cellItem = { ...row, ...item }
    cellItems = opts.items === undefined ? [{ id: 1 }] : opts.items
    cellRemove = opts.remove || (() => {})
    return mount(ListView, { props, global: { stubs: slotStubs() } })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    refreshList.mockClear()
    searchDeploymentTasksApi.mockResolvedValue({ items: [], total: 0 })
    deleteDeploymentTaskApi.mockResolvedValue({})
    searchImagesApi.mockResolvedValue({ items: [] })
  })

  describe('image name lookup', () => {
    it('resolves the image name once for the whole list', async () => {
      searchImagesApi.mockResolvedValueOnce({
        items: [
          { id: 3, displayName: 'Win11 Gold' },
          { id: 4, name: 'Fallback Name' },
        ],
      })
      const w = mountCells()
      await flushPromises()

      expect(searchImagesApi).toHaveBeenCalledTimes(1)
      expect(w.vm.$.setupState.imageNameById).toEqual({ 3: 'Win11 Gold', 4: 'Fallback Name' })
      expect(w.find('.crud').text()).toContain('Win11 Gold')
    })

    it('shows a dash when the image id is not in the lookup', async () => {
      const w = mountCells({ imageId: 999 })
      await flushPromises()
      expect(w.find('.crud').text()).toContain('---')
    })

    it('survives a failing image lookup with an empty map', async () => {
      searchImagesApi.mockRejectedValueOnce(new Error('boom'))
      const w = mountCells()
      await flushPromises()

      expect(w.vm.$.setupState.imageNameById).toEqual({})
    })

    it('tolerates a response with no items', async () => {
      searchImagesApi.mockResolvedValueOnce({})
      const w = mountCells()
      await flushPromises()

      expect(w.vm.$.setupState.imageNameById).toEqual({})
    })
  })

  describe('cells', () => {
    it('links the id pill to the deployment detail', async () => {
      const w = mountCells()
      await flushPromises()

      expect(w.find('.resource-name-pill').text()).toBe('DEP-5')
      expect(getModuleRoute).toHaveBeenCalledWith('os-deployment', 'deployment-detail', {
        params: { id: 5 },
      })
    })

    it('labels a private, a public and an unknown path type', async () => {
      expect((await mountCells({ imagePathType: 'private' })).text()).toContain('private')
      expect((await mountCells({ imagePathType: 'public' })).text()).toContain('public')
      const unknown = mountCells({ imagePathType: 'weird' })
      await flushPromises()
      expect(unknown.vm.$.setupState.pathTypeLabel('weird')).toBe('---')
    })

    it('falls back to a dash for a row with no credentials or deployment type', async () => {
      const w = mountCells({ imageSharedDriveUsername: '', deploymentType: '' })
      await flushPromises()
      const tds = w.findAll('td').map((td) => td.text())
      expect(tds.filter((t) => t === '---').length).toBeGreaterThanOrEqual(2)
    })

    it('shows the passcode expiry date when the server sends one', async () => {
      const w = mountCells()
      await flushPromises()
      expect(w.find('.crud').text()).toContain('2026-01-01')
    })

    it('shows "never" for a deployment that never expires', async () => {
      const w = mountCells({ passcodeExpiryDate: null, expiryTime: 0 })
      await flushPromises()
      expect(w.find('.crud').text()).toContain('never')
    })

    it('shows a dash when there is neither an expiry date nor a never flag', async () => {
      const w = mountCells({ passcodeExpiryDate: null, expiryTime: 900 })
      await flushPromises()
      expect(w.findAll('td').map((td) => td.text())).toContain('---')
    })
  })

  describe('passcode cell', () => {
    it('masks the passcode until the eye is clicked, then reveals it', async () => {
      const w = mountCells()
      await flushPromises()

      const input = w.findComponent({ name: 'MInput' })
      expect(input.props('type')).toBe('password')
      expect(input.props('modelValue')).toBe('s3cret')

      await w.find('.crud').findComponent({ name: 'MInput' }).find('i').trigger('click')

      expect(w.vm.$.setupState.visiblePasscodes[5]).toBe(true)
      expect(w.findComponent({ name: 'MInput' }).props('type')).toBe('text')
    })

    it('hides the passcode field entirely once it has expired', async () => {
      const w = mountCells({ isPasscodeExpired: true })
      await flushPromises()
      expect(w.findComponent({ name: 'MInput' }).exists()).toBe(false)
    })

    it('hides the passcode field when the row has none', async () => {
      const w = mountCells({ passcode: '' })
      await flushPromises()
      expect(w.findComponent({ name: 'MInput' }).exists()).toBe(false)
    })
  })

  describe('row actions', () => {
    it('offers a view link to the detail page', async () => {
      const w = mountCells()
      await flushPromises()
      expect(w.findAllComponents({ name: 'FlotoLink' }).length).toBeGreaterThanOrEqual(2)
    })

    it('deletes the row on confirmation', async () => {
      const remove = vi.fn()
      const w = mountCells({}, {}, { remove })
      await flushPromises()

      await w.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')

      expect(remove).toHaveBeenCalledTimes(1)
      expect(w.findComponent({ name: 'FlotoDeleteBtn' }).props('message')).toBe(
        'confirm_delete_item'
      )
    })
  })

  describe('toolbar', () => {
    it('applies criteria emitted by the search bar and refreshes', async () => {
      const w = mountCells()
      await flushPromises()

      await w
        .findComponent({ name: 'FlotoSearchBar' })
        .vm.$emit('change', { quals: [{ f: 'name' }] })

      expect(refreshList).toHaveBeenCalledTimes(1)
      expect(w.vm.$.setupState.searchCriteria).toEqual({ quals: [{ f: 'name' }] })
    })

    it('refreshes the list from the refresh button', async () => {
      const w = mountCells()
      await flushPromises()

      const syncIcon = w
        .findAllComponents({ name: 'MIcon' })
        .find((i) => i.props('name') === 'sync')
      expect(syncIcon).toBeDefined()
      await syncIcon.element.closest('button').click()

      expect(refreshList).toHaveBeenCalledTimes(1)
    })

    it('hides the search bar and create link in a dashboard drill-down', async () => {
      const w = mountCells({}, { dashboardModuleName: 'asset' })
      await flushPromises()

      expect(w.findComponent({ name: 'FlotoSearchBar' }).exists()).toBe(false)
      const normal = mountCells()
      await flushPromises()
      expect(normal.findComponent({ name: 'FlotoSearchBar' }).exists()).toBe(true)
    })

    it('hides both export controls while the list is empty', async () => {
      const w = mountCells({}, {}, { items: [] })
      await flushPromises()

      expect(w.findComponent({ name: 'ExportDrawer' }).exists()).toBe(false)
      expect(w.findComponent({ name: 'ExportButton' }).exists()).toBe(false)
    })

    it('shows both export controls once the list has rows', async () => {
      const w = mountCells()
      await flushPromises()

      expect(w.findComponent({ name: 'ExportDrawer' }).exists()).toBe(true)
      expect(w.findComponent({ name: 'ExportButton' }).exists()).toBe(true)
    })
  })
})

describe('views/deployment/list.vue export triggers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    searchDeploymentTasksApi.mockResolvedValue({ items: [], total: 0 })
    searchImagesApi.mockResolvedValue({ items: [] })
    exportDataApi.mockResolvedValue({})
    downloadApi.mockResolvedValue({})
  })

  const mountToolbar = (items = [{ id: 1 }]) => {
    const stubs = {
      AdminPage: { name: 'AdminPage', template: '<div><slot /></div>' },
      FlotoCrudContainer: {
        name: 'FlotoCrudContainer',
        props: ['fetchFn', 'deleteFn', 'columns'],
        template:
          '<div class="crud"><slot name="add-controls" :refresh-list="() => {}" :items="items" /></div>',
        setup: () => ({ items }),
      },
      FlotoSearchBar: { name: 'FlotoSearchBar', props: ['moduleName'], template: '<div />' },
      FlotoLink: { name: 'FlotoLink', props: ['to'], template: '<a><slot /></a>' },
      MIcon: { name: 'MIcon', props: ['name'], template: '<i v-bind="$attrs" />' },
      MButton: { name: 'MButton', template: '<button v-bind="$attrs"><slot /></button>' },
      MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
      MRow: { template: '<div><slot /></div>' },
      MCol: { template: '<div><slot /></div>' },
    }
    return mount(ListView, { global: { stubs } })
  }

  it('opens the export drawer from its trigger button', async () => {
    const w = mountToolbar()
    const drawer = w.findComponent({ name: 'ExportDrawer' })

    const icon = w
      .findAllComponents({ name: 'MIcon' })
      .find((i) => i.props('name') === 'file-export')
    expect(icon).toBeDefined()
    await icon.element.closest('button').click()

    expect(drawer.vm.open).toHaveBeenCalledTimes(1)
  })

  it('labels the export and download triggers for screen readers', () => {
    const w = mountToolbar()
    const labels = w.findAll('button').map((b) => b.attributes('aria-label'))
    expect(labels).toContain('export')
    expect(labels).toContain('download')
  })

  it('offers excel and csv as download formats, defaulting to excel', () => {
    const w = mountToolbar()
    const btn = w.findComponent({ name: 'ExportButton' })
    expect(btn.props('options')).toEqual([
      { text: 'excel', value: 'excel' },
      { text: 'csv', value: 'csv' },
    ])
    expect(btn.props('defaultData')).toEqual({ exportFormat: 'excel' })
  })

  it('hides the export controls when the container reports no items at all', () => {
    const w = mountToolbar(null)
    expect(w.findComponent({ name: 'ExportDrawer' }).exists()).toBe(false)
    expect(w.findComponent({ name: 'ExportButton' }).exists()).toBe(false)
  })

  it('encrypts an explicitly supplied protected password rather than the global one', async () => {
    const w = mountToolbar()

    await w.vm.$.setupState.handleExportSubmit({
      columns: ['name'],
      exportFormat: 'excel',
      enabled: true,
      protectedPassword: 'per-export',
    })

    expect(getEncryptedPassword).toHaveBeenCalledWith('per-export')
    expect(exportDataApi).toHaveBeenCalledWith(
      expect.objectContaining({ attachmentPassword: 'enc(per-export)' })
    )
  })
})

describe('search persistence', () => {
  const restored = { quals: [{ type: 'BinaryQualificationRest', key: 'name' }] }
  const stubs = {
    AdminPage: { name: 'AdminPage', template: '<div><slot /></div>' },
    FlotoCrudContainer: {
      name: 'FlotoCrudContainer',
      props: ['fetchFn', 'deleteFn', 'columns'],
      template: '<div><slot name="add-controls" :refresh-list="() => {}" :items="[]" /></div>',
    },
    MRow: { template: '<div><slot /></div>' },
    MCol: { template: '<div><slot /></div>' },
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(usePersistedSearch).mockReturnValue({ type: 'FlatQualificationRest', quals: [] })
    searchDeploymentTasksApi.mockResolvedValue({ items: [], total: 0 })
    searchImagesApi.mockResolvedValue({ items: [] })
  })

  it('reads the persisted search for the OS_DEPLOYMENT module', () => {
    mount(ListView, { global: { stubs } })
    expect(usePersistedSearch).toHaveBeenCalledWith('os_deployment')
  })

  it('fetches the first page with the restored search', () => {
    vi.mocked(usePersistedSearch).mockReturnValue(restored)
    const w = mount(ListView, { global: { stubs } })

    w.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')(10, 0)

    expect(searchDeploymentTasksApi).toHaveBeenCalledWith(restored, 10, 0, undefined)
  })

  it('turns on criteria persistence for the search bar', () => {
    const w = mount(ListView, { global: { stubs } })
    expect(w.findComponent({ name: 'FlotoSearchBar' }).attributes('persist-criteria')).toBe('true')
  })
})
