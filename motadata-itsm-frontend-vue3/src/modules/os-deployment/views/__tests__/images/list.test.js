import { describe, it, expect, vi, beforeEach } from 'vitest'
vi.mock('@/composables/usePersistedSearch', () => ({
  usePersistedSearch: vi.fn(() => ({ type: 'FlatQualificationRest', quals: [] })),
}))
import { flushPromises, mount } from '@vue/test-utils'
import { usePersistedSearch } from '@/composables/usePersistedSearch'

const {
  searchImagesApi,
  deleteImageApi,
  updateImageApi,
  exportDataApi,
  downloadApi,
  getEncryptedPassword,
  bytesToSize,
  getModuleRoute,
  attachmentPasswordRef,
} = vi.hoisted(() => ({
  searchImagesApi: vi.fn(),
  deleteImageApi: vi.fn(),
  updateImageApi: vi.fn(),
  exportDataApi: vi.fn(),
  downloadApi: vi.fn(),
  getEncryptedPassword: vi.fn((p) => `enc(${p})`),
  bytesToSize: vi.fn((b) => `${b}B`),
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
  searchImagesApi: (...a) => searchImagesApi(...a),
  deleteImageApi: (...a) => deleteImageApi(...a),
  updateImageApi: (...a) => updateImageApi(...a),
}))

vi.mock('@/constants', () => ({
  default: { OS_IMAGE: 'os_image' },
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

vi.mock('@/filters/bytes', () => ({
  bytesToSize: (...a) => bytesToSize(...a),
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

vi.mock('@/components/data-picker/architecture-picker.vue', () => ({
  default: { name: 'ArchitecturePicker', template: '<div class="stub-ArchitecturePicker" />' },
}))

const globalStubs = {
  AdminPage: { name: 'AdminPage', template: '<div><slot /></div>' },
  FlotoCrudContainer: {
    name: 'FlotoCrudContainer',
    props: ['fetchFn', 'deleteFn', 'columns'],
    template:
      '<div class="stub-FlotoCrudContainer"><slot name="add-controls" :refreshList="() => {}" :items="[]" /></div>',
  },
  FlotoSearchBar: {
    name: 'FlotoSearchBar',
    props: ['moduleName'],
    template: '<div class="stub-FlotoSearchBar" />',
  },
  FlotoLink: true,
  FlotoDeleteBtn: true,
  FlotoUserDrawer: true,
  MRow: true,
  MCol: true,
  MIcon: true,
  MButton: true,
  MTooltip: true,
}

import ListView from '../../../views/images/list.vue'

describe('views/images/list.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    searchImagesApi.mockResolvedValue({ items: [], total: 0 })
    deleteImageApi.mockResolvedValue({})
    updateImageApi.mockResolvedValue({})
    exportDataApi.mockResolvedValue({})
    downloadApi.mockResolvedValue({})
  })

  it('mounts and renders FlotoCrudContainer', () => {
    const w = mount(ListView, { global: { stubs: globalStubs } })
    expect(w.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
  })

  it('binds the list search bar to the OS_IMAGE module', () => {
    const w = mount(ListView, { global: { stubs: globalStubs } })
    const searchBar = w.findComponent({ name: 'FlotoSearchBar' })
    expect(searchBar.exists()).toBe(true)
    expect(searchBar.props('moduleName')).toBe('os_image')
  })

  it('renders the Name (displayName) cell truncated with a title so it never overflows', () => {
    const stubs = {
      ...globalStubs,
      FlotoCrudContainer: {
        name: 'FlotoCrudContainer',
        props: ['fetchFn', 'deleteFn', 'columns'],
        template:
          '<div class="stub-FlotoCrudContainer"><slot name="displayName" :item="{ displayName: \'DeskTopStoredImage\' }" /></div>',
      },
    }
    const w = mount(ListView, { global: { stubs } })
    const cell = w.find('td.text-ellipsis')
    expect(cell.exists()).toBe(true)
    // Long single-word names truncate instead of spilling into the Size column.
    expect(cell.classes()).toContain('text-ellipsis')
    // Full name still reachable on hover.
    expect(cell.attributes('title')).toBe('DeskTopStoredImage')
    expect(cell.text()).toBe('DeskTopStoredImage')
  })

  it('exposes a Credentials column bound to sharedDriveUsername', () => {
    const w = mount(ListView, { global: { stubs: globalStubs } })
    const col = w.vm.$.setupState.tableColumns.find((c) => c.key === 'sharedDriveUsername')
    expect(col).toBeDefined()
    expect(col.name).toBe('credentials')
  })

  it('includes sharedDriveUsername in Download columns and never a password', () => {
    const w = mount(ListView, { global: { stubs: globalStubs } })
    const keys = w.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toContain('sharedDriveUsername')
    expect(keys).not.toContain('sharedDrivePassword')
    expect(keys).not.toContain('password')
  })

  it('fetchImages delegates to searchImagesApi with current criteria', () => {
    const w = mount(ListView, { global: { stubs: globalStubs } })
    w.vm.$.setupState.fetchImages(20, 5, 'name')
    expect(searchImagesApi).toHaveBeenCalledWith(
      { type: 'FlatQualificationRest', quals: [] },
      20,
      5,
      'name'
    )
  })

  it('deleteImage delegates to deleteImageApi with id', () => {
    const w = mount(ListView, { global: { stubs: globalStubs } })
    w.vm.$.setupState.deleteImage({ id: 123 })
    expect(deleteImageApi).toHaveBeenCalledWith(123)
  })

  it('applyCriteria stores criteria and refreshes', () => {
    const w = mount(ListView, { global: { stubs: globalStubs } })
    const refresh = vi.fn()
    w.vm.$.setupState.applyCriteria([{ field: 'name' }], refresh)
    expect(refresh).toHaveBeenCalled()
  })

  it('handleExportSubmit calls exportDataApi with OS_IMAGE constant', async () => {
    const w = mount(ListView, { global: { stubs: globalStubs } })
    await w.vm.$.setupState.handleExportSubmit({
      columns: ['name', 'osVersion'],
      exportFormat: 'excel',
      enabled: true,
      protectedPassword: 'pwd',
    })
    expect(getEncryptedPassword).toHaveBeenCalledWith('pwd')
    expect(exportDataApi).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'os_image',
        exportFormat: 'excel',
        enabled: true,
        attachmentPassword: 'enc(pwd)',
        columns: [
          { propKey: 'name', orderNumber: 1 },
          { propKey: 'osVersion', orderNumber: 2 },
        ],
      })
    )
  })

  it('handleDownload calls downloadApi with OS_IMAGE constant and no actions column', async () => {
    const w = mount(ListView, { global: { stubs: globalStubs } })
    await w.vm.$.setupState.handleDownload({
      exportFormat: 'csv',
      enabled: false,
    })
    expect(downloadApi).toHaveBeenCalledWith(
      'os_image',
      expect.objectContaining({
        model: 'os_image',
        exportFormat: 'csv',
        enabled: false,
        attachmentPassword: '',
        columns: expect.any(Array),
      })
    )
    const call = downloadApi.mock.calls[0][1]
    expect(call.columns.find((c) => c.propKey === 'actions')).toBeUndefined()
  })

  // FlotoSearchBar already emits transformSearchCriteriasForServer output, so the stored
  // criteria is server-ready and must reach the export APIs untransformed. Re-transforming
  // it silently collapsed quals to [] and exported every row unfiltered.
  describe('export qualification', () => {
    const SEARCH_PAYLOAD = {
      type: 'FlatQualificationRest',
      quals: [{ type: 'RelationalQualificationRest', operator: 'equal' }],
    }

    const applySearch = (w, payload) => w.vm.$.setupState.applyCriteria(payload, () => {})

    it('currentQualification is undefined before any search is applied', () => {
      const w = mount(ListView, { global: { stubs: globalStubs } })
      expect(w.vm.$.setupState.currentQualification()).toBeUndefined()
    })

    it('currentQualification is undefined when the search bar clears to empty quals', () => {
      const w = mount(ListView, { global: { stubs: globalStubs } })
      applySearch(w, { type: 'FlatQualificationRest', quals: [] })
      expect(w.vm.$.setupState.currentQualification()).toBeUndefined()
    })

    it('currentQualification returns the criteria verbatim, preserving the type discriminator', () => {
      const w = mount(ListView, { global: { stubs: globalStubs } })
      applySearch(w, SEARCH_PAYLOAD)
      expect(w.vm.$.setupState.currentQualification()).toEqual(SEARCH_PAYLOAD)
    })

    it('handleExportSubmit forwards the active search filter to exportDataApi', async () => {
      const w = mount(ListView, { global: { stubs: globalStubs } })
      applySearch(w, SEARCH_PAYLOAD)
      await w.vm.$.setupState.handleExportSubmit({ columns: ['name'], exportFormat: 'excel' })
      expect(exportDataApi.mock.calls[0][0].qualification).toEqual(SEARCH_PAYLOAD)
    })

    it('handleDownload forwards the active search filter to downloadApi', async () => {
      const w = mount(ListView, { global: { stubs: globalStubs } })
      applySearch(w, SEARCH_PAYLOAD)
      await w.vm.$.setupState.handleDownload({ exportFormat: 'csv' })
      expect(downloadApi.mock.calls[0][1].qualification).toEqual(SEARCH_PAYLOAD)
    })

    it('omits qualification entirely when no search is active', async () => {
      const w = mount(ListView, { global: { stubs: globalStubs } })
      await w.vm.$.setupState.handleExportSubmit({ columns: ['name'], exportFormat: 'excel' })
      await w.vm.$.setupState.handleDownload({ exportFormat: 'csv' })
      expect(exportDataApi.mock.calls[0][0].qualification).toBeUndefined()
      expect(downloadApi.mock.calls[0][1].qualification).toBeUndefined()
    })
  })

  it('handleExportSubmit with enabled=false produces empty attachmentPassword', async () => {
    const w = mount(ListView, { global: { stubs: globalStubs } })
    await w.vm.$.setupState.handleExportSubmit({
      columns: [],
      exportFormat: 'excel',
      enabled: false,
    })
    expect(exportDataApi).toHaveBeenCalledWith(expect.objectContaining({ attachmentPassword: '' }))
  })
})

/**
 * The stub above renders only add-controls with an empty item list, so every
 * column cell, the edit-drawer form slot and the toolbar export controls were
 * unreachable.
 */
describe('views/images/list.vue cells, actions and edit drawer', () => {
  const refreshList = vi.fn()
  // The view does not forward $attrs to its container, so the stub reads these.
  let cellItem
  let cellItems
  let cellRemove
  let cellEdit
  let formEditingItem
  let formSubmit
  let formCancel

  const cellCrudStub = {
    name: 'FlotoCrudContainer',
    props: ['fetchFn', 'deleteFn', 'updateFn', 'columns'],
    template: `
      <div class="crud">
        <slot name="add-controls" :refresh-list="refreshList" :items="items" />
        <slot name="name" :item="item" />
        <slot name="displayName" :item="item" />
        <slot name="size" :item="item" />
        <slot name="osVersion" :item="item" />
        <slot name="architecture" :item="item" />
        <slot name="imagePath" :item="item" />
        <slot name="pathType" :item="item" />
        <slot name="sharedDriveUsername" :item="item" />
        <slot name="createdBy" :item="item" />
        <slot name="actions" :item="item" :remove="remove" :edit="edit" />
        <slot name="form" :editing-item="editingItem" :submit="submit" :cancel="cancel" />
      </div>
    `,
    setup() {
      return {
        item: cellItem,
        items: cellItems,
        remove: cellRemove,
        edit: cellEdit,
        editingItem: formEditingItem,
        submit: formSubmit,
        cancel: formCancel,
        refreshList,
      }
    },
  }

  const slotStubs = () => ({
    AdminPage: { name: 'AdminPage', template: '<div><slot /></div>' },
    FlotoCrudContainer: cellCrudStub,
    FlotoSearchBar: {
      name: 'FlotoSearchBar',
      props: ['moduleName'],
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
    FlotoUserDrawer: {
      name: 'FlotoUserDrawer',
      props: {
        userId: { type: Number, default: undefined },
        showAvatar: { type: Boolean, default: false },
      },
      template: '<div class="ud" />',
    },
    ImageEditDrawer: {
      name: 'ImageEditDrawer',
      props: {
        open: { type: Boolean, default: false },
        editItem: { type: Object, default: null },
        loading: { type: Boolean, default: false },
      },
      emits: ['close', 'save'],
      template: '<div class="ied" />',
    },
    MIcon: { name: 'MIcon', props: ['name'], template: '<i v-bind="$attrs" />' },
    MButton: { name: 'MButton', template: '<button v-bind="$attrs"><slot /></button>' },
    MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
    MRow: { template: '<div><slot /></div>' },
    MCol: { template: '<div><slot /></div>' },
  })

  const row = {
    id: 4,
    name: 'IMG-4',
    displayName: 'Win11 Gold',
    size: 4096,
    osVersion: 'Windows 11 23H2',
    architecture: 'x64',
    imagePath: '\\\\share\\images\\win11',
    pathType: 'private',
    sharedDriveUsername: 'corp\\deploy',
    createdById: 77,
  }

  const mountCells = (item = {}, opts = {}) => {
    cellItem = { ...row, ...item }
    cellItems = opts.items === undefined ? [{ id: 1 }] : opts.items
    cellRemove = opts.remove || (() => {})
    cellEdit = opts.edit || (() => {})
    formEditingItem = opts.editingItem === undefined ? null : opts.editingItem
    formSubmit = opts.submit || vi.fn().mockResolvedValue({})
    formCancel = opts.cancel || vi.fn()
    return mount(ListView, { global: { stubs: slotStubs() } })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    refreshList.mockClear()
    searchImagesApi.mockResolvedValue({ items: [], total: 0 })
    deleteImageApi.mockResolvedValue({})
    updateImageApi.mockResolvedValue({})
  })

  describe('cells', () => {
    it('shows the id pill and the truncated display name', () => {
      const w = mountCells()
      expect(w.find('.resource-name-pill').text()).toBe('IMG-4')
      expect(w.find('.crud').text()).toContain('Win11 Gold')
    })

    it('formats the image size through the bytes filter', () => {
      const w = mountCells()
      expect(bytesToSize).toHaveBeenCalledWith(4096)
      expect(w.find('.crud').text()).toContain('4096B')
    })

    it('shows the OS version, falling back to a dash', () => {
      expect(mountCells().find('.crud').text()).toContain('Windows 11 23H2')
      const blank = mountCells({ osVersion: '' })
      expect(blank.findAll('td').map((td) => td.text())).toContain('---')
    })

    it('shows the architecture read-only through the picker', () => {
      const w = mountCells()
      expect(w.findComponent({ name: 'ArchitecturePicker' }).exists()).toBe(true)
    })

    it('shows the storage path', () => {
      expect(mountCells().find('.crud').text()).toContain('\\\\share\\images\\win11')
    })

    it('labels a private, a public and an unknown path type', () => {
      expect(mountCells({ pathType: 'private' }).find('.crud').text()).toContain('private')
      expect(mountCells({ pathType: 'public' }).find('.crud').text()).toContain('public')
      expect(mountCells().vm.$.setupState.pathTypeLabel('weird')).toBe('---')
    })

    it('falls back to a dash when the image has no stored credentials', () => {
      const w = mountCells({ sharedDriveUsername: '' })
      expect(w.findAll('td').map((td) => td.text())).toContain('---')
    })

    it('shows who created the image', () => {
      expect(mountCells().findComponent({ name: 'FlotoUserDrawer' }).props('userId')).toBe(77)
    })
  })

  describe('row actions', () => {
    it('starts an edit from the pencil', async () => {
      const edit = vi.fn()
      const w = mountCells({}, { edit })

      await w.find('a[aria-label="edit"]').trigger('click')

      expect(edit).toHaveBeenCalledTimes(1)
    })

    it('deletes the image on confirmation', async () => {
      const remove = vi.fn()
      const w = mountCells({}, { remove })

      await w.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')

      expect(remove).toHaveBeenCalledTimes(1)
      expect(w.findComponent({ name: 'FlotoDeleteBtn' }).props('message')).toBe(
        'confirm_delete_item'
      )
    })

    it('updateImage delegates to updateImageApi', () => {
      const w = mountCells()
      w.vm.$.setupState.updateImage({ id: 4, displayName: 'x' })
      expect(updateImageApi).toHaveBeenCalledWith({ id: 4, displayName: 'x' })
    })
  })

  describe('edit drawer', () => {
    it('stays closed while nothing is being edited', () => {
      const w = mountCells({}, { editingItem: null })
      expect(w.findComponent({ name: 'ImageEditDrawer' }).props('open')).toBe(false)
    })

    it('opens with the row being edited', () => {
      const w = mountCells({}, { editingItem: row })
      const drawer = w.findComponent({ name: 'ImageEditDrawer' })
      expect(drawer.props('open')).toBe(true)
      expect(drawer.props('editItem')).toEqual(row)
    })

    it('cancels the edit when the drawer closes', async () => {
      const cancel = vi.fn()
      const w = mountCells({}, { editingItem: row, cancel })

      await w.findComponent({ name: 'ImageEditDrawer' }).vm.$emit('close')

      expect(cancel).toHaveBeenCalledTimes(1)
    })

    it('submits the drawer payload and clears the saving flag', async () => {
      const submit = vi.fn().mockResolvedValue({})
      const w = mountCells({}, { editingItem: row, submit })
      const payload = { id: 4, displayName: 'Renamed' }

      const pending = w.vm.$.setupState.handleImageSave(payload, submit)
      expect(w.vm.$.setupState.imageSaving).toBe(true)
      await pending

      expect(submit).toHaveBeenCalledWith(payload)
      expect(w.vm.$.setupState.imageSaving).toBe(false)
    })

    it('clears the saving flag even when the save fails', async () => {
      const submit = vi.fn().mockRejectedValue(new Error('save failed'))
      const w = mountCells({}, { editingItem: row, submit })

      await expect(w.vm.$.setupState.handleImageSave({ id: 4 }, submit)).rejects.toThrow(
        'save failed'
      )

      expect(w.vm.$.setupState.imageSaving).toBe(false)
    })

    it('saves through the container when the drawer emits save', async () => {
      const submit = vi.fn().mockResolvedValue({})
      const w = mountCells({}, { editingItem: row, submit })
      const payload = { id: 4, displayName: 'Renamed' }

      await w.findComponent({ name: 'ImageEditDrawer' }).vm.$emit('save', payload)
      await flushPromises()

      expect(submit).toHaveBeenCalledWith(payload)
      expect(w.vm.$.setupState.imageSaving).toBe(false)
    })

    it('reports the saving state to the drawer', async () => {
      const w = mountCells({}, { editingItem: row })
      expect(w.findComponent({ name: 'ImageEditDrawer' }).props('loading')).toBe(false)

      w.vm.$.setupState.imageSaving = true
      await w.vm.$nextTick()

      expect(w.findComponent({ name: 'ImageEditDrawer' }).props('loading')).toBe(true)
    })
  })

  describe('toolbar', () => {
    it('applies criteria emitted by the search bar and refreshes', async () => {
      const w = mountCells()

      await w.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change', { quals: [{ f: 'n' }] })

      expect(refreshList).toHaveBeenCalledTimes(1)
      expect(w.vm.$.setupState.searchCriteria).toEqual({ quals: [{ f: 'n' }] })
    })

    it('refreshes the list from the refresh button', async () => {
      const w = mountCells()

      const syncIcon = w
        .findAllComponents({ name: 'MIcon' })
        .find((i) => i.props('name') === 'sync')
      expect(syncIcon).toBeDefined()
      await syncIcon.element.closest('button').click()

      expect(refreshList).toHaveBeenCalledTimes(1)
    })

    it('links to the add-image page', () => {
      mountCells()
      expect(getModuleRoute).toHaveBeenCalledWith('os-deployment', 'image-add')
    })

    it('hides both export controls while the list is empty', () => {
      const w = mountCells({}, { items: [] })
      expect(w.findComponent({ name: 'ExportDrawer' }).exists()).toBe(false)
      expect(w.findComponent({ name: 'ExportButton' }).exists()).toBe(false)
    })

    it('shows both export controls once the list has rows', () => {
      const w = mountCells()
      expect(w.findComponent({ name: 'ExportDrawer' }).exists()).toBe(true)
      expect(w.findComponent({ name: 'ExportButton' }).exists()).toBe(true)
    })
  })
})

describe('views/images/list.vue export triggers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    searchImagesApi.mockResolvedValue({ items: [], total: 0 })
    exportDataApi.mockResolvedValue({})
    downloadApi.mockResolvedValue({})
  })

  const mountToolbar = (items = [{ id: 1 }]) => {
    const stubs = {
      AdminPage: { name: 'AdminPage', template: '<div><slot /></div>' },
      FlotoCrudContainer: {
        name: 'FlotoCrudContainer',
        props: ['fetchFn', 'deleteFn', 'updateFn', 'columns'],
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
  const restored = { quals: [{ type: 'BinaryQualificationRest', key: 'osVersion' }] }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(usePersistedSearch).mockReturnValue({ type: 'FlatQualificationRest', quals: [] })
    searchImagesApi.mockResolvedValue({ items: [], total: 0 })
  })

  it('reads the persisted search for the OS_IMAGE module', () => {
    mount(ListView, { global: { stubs: globalStubs } })
    expect(usePersistedSearch).toHaveBeenCalledWith('os_image')
  })

  it('fetches the first page with the restored search', () => {
    vi.mocked(usePersistedSearch).mockReturnValue(restored)
    const w = mount(ListView, { global: { stubs: globalStubs } })

    w.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')(10, 0)

    expect(searchImagesApi).toHaveBeenCalledWith(restored, 10, 0, undefined)
  })

  it('turns on criteria persistence for the search bar', () => {
    const w = mount(ListView, { global: { stubs: globalStubs } })
    expect(w.findComponent({ name: 'FlotoSearchBar' }).attributes('persist-criteria')).toBe('true')
  })
})
