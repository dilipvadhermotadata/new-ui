import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockReplace = vi.fn()
const mockPush = vi.fn()
const mockBack = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
    back: mockBack,
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({
    params: { assetType: '', ciType: '' },
    query: {},
    meta: {},
    name: '',
    path: '/',
  }),
}))

vi.mock('lodash/pick', () => ({ default: vi.fn() }))
vi.mock('@state/form/helpers', () => ({
  useFormComputed: () => ({
    assetForm: { value: { fields: [] } },
  }),
}))
vi.mock('@data/form', () => ({
  flattenFields: vi.fn(() => []),
}))
vi.mock('@modules/ticket/ticket-api', () => ({
  exportDataApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@state/asset-type/helpers', () => ({
  useAssetTypeComputed: () => ({
    assetTypes: { value: [] },
  }),
}))
vi.mock('../../../asset/asset-api', () => ({
  getMyAssetListApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))
vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    userPreferences: { value: {} },
    defaultListingColumnsForSupportPortal: { value: () => [] },
    attachmentPassword: { value: '' },
  }),
  usePreferenceMethods: () => ({
    updateModulePreference: vi.fn().mockResolvedValue(),
    fetchPreferences: vi.fn(),
  }),
}))
vi.mock('@state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({}),
}))
vi.mock('@components/crud/column-selector.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@components/export/export-drawer.vue', () => ({
  default: {
    name: 'ExportDrawer',
    props: ['moduleName', 'title', 'additionalParams', 'defaultSelectedColumns'],
    template: '<div />',
  },
}))
vi.mock('@data/recursive', () => ({
  findValueObject: vi.fn(),
}))
vi.mock('@components/table/list-table.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@components/providers/active-technicians-provider.vue', () => ({
  default: { template: '<div><slot /></div>' },
}))
vi.mock('@state/msp-config/helpers', () => ({
  useMspConfigComputed: () => ({}),
}))
vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((p) => p),
}))
vi.mock('@state/support-portal-config/helpers', () => ({
  useSupportPortalConfigComputed: () =>
    new Proxy({}, { get: (t, p) => (typeof p === 'symbol' ? undefined : { value: true }) }),
}))
vi.mock('@composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@composables/useConstants', () => ({
  useConstants: () => ({
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_NON_IT: 'asset_non_it',
    CMDB: 'cmdb',
  }),
}))

import MyAssetsList from '../../views/my-assets-list.vue'
import { flattenFields } from '@data/form'
import { exportDataApi } from '@modules/ticket/ticket-api'
import { getEncryptedPassword } from '@utils/password'

describe('AssetListPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  const mountComponent = (options = {}) => {
    return shallowMount(MyAssetsList, {
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoCrudContainer: {
            template:
              '<div><slot /><slot name="add-controls" :refreshList="() => {}" :items="[]" /><slot name="form" /><slot name="list-items" v-bind="{items: [], update: () => {}, activateItem: () => {}}" /></div>',
            methods: { refresh: vi.fn() },
          },
          FlotoPageHeader: {
            template: '<div><slot /><slot name="title" /><slot name="after-title" /></div>',
          },
          FlotoFixedView: { template: '<div><slot /></div>' },
          FlotoScrollView: { template: '<div><slot /></div>' },
          FlotoSearchBar: { template: '<div />' },
          ActiveTechniciansProvider: { template: '<div><slot /></div>' },
          ListTable: { template: '<div />' },
          TableRow: { template: '<div />' },
          ColumnSelector: { template: '<div />' },
          MButton: { template: '<button><slot /></button>' },
          MRow: { template: '<div><slot /></div>', props: ['gutter'] },
          MCol: { template: '<div><slot /></div>', props: ['size'] },
          MIcon: { template: '<i />' },
          MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
        },
      },
      ...options,
    })
  }

  it('renders component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(MyAssetsList.name || MyAssetsList.__name).toBe('AssetListPage')
  })

  describe('fetchData', () => {
    it('returns data from the API', async () => {
      const wrapper = mountComponent()
      const result = await wrapper.vm.fetchData(10, 0, null)
      expect(result).toHaveProperty('items')
    })

    it('can be called with sort column', async () => {
      const wrapper = mountComponent()
      const result = await wrapper.vm.fetchData(20, 5, { key: 'name', order: 'asc' })
      expect(result).toHaveProperty('items')
    })
  })

  describe('applyCriteria', () => {
    it('sets search criterias and calls refreshList', () => {
      const wrapper = mountComponent()
      const mockRefresh = vi.fn()
      const criteria = { type: 'FlatQualificationRest', quals: [{ field: 'name' }] }
      wrapper.vm.applyCriteria(criteria, mockRefresh)
      expect(wrapper.vm.searchCriterias).toEqual(criteria)
      expect(mockRefresh).toHaveBeenCalled()
    })
  })

  describe('updateColumnPreferences', () => {
    it('calls updateModulePreference and then refreshFn', async () => {
      const wrapper = mountComponent()
      const mockRefreshFn = vi.fn()
      const columns = [{ key: 'name' }, { key: 'status' }]
      await wrapper.vm.updateColumnPreferences(columns, mockRefreshFn)
      // The promise resolves and refreshFn is called
      await vi.dynamicImportSettled()
      expect(mockRefreshFn).toHaveBeenCalled()
    })
  })

  describe('handleExportSubmit', () => {
    it('calls exportDataApi with correct request data', async () => {
      const wrapper = mountComponent()
      const exportData = {
        exportFormat: 'csv',
        enabled: false,
        protectedPassword: '',
        columns: ['name', 'statusId'],
      }
      await wrapper.vm.handleExportSubmit(exportData)
      expect(exportDataApi).toHaveBeenCalledWith(
        expect.objectContaining({
          exportFormat: 'csv',
          enabled: false,
          columns: [
            { propKey: 'name', orderNumber: 1 },
            { propKey: 'statusId', orderNumber: 2 },
          ],
        }),
        undefined
      )
    })

    it('includes encrypted password when enabled', async () => {
      const wrapper = mountComponent()
      const exportData = {
        exportFormat: 'csv',
        enabled: true,
        protectedPassword: 'secret123',
        columns: ['name'],
      }
      await wrapper.vm.handleExportSubmit(exportData)
      expect(getEncryptedPassword).toHaveBeenCalledWith('secret123')
      expect(exportDataApi).toHaveBeenCalledWith(
        expect.objectContaining({
          enabled: true,
          attachmentPassword: 'secret123',
        }),
        undefined
      )
    })

    it('uses empty attachmentPassword when not enabled', async () => {
      const wrapper = mountComponent()
      const exportData = {
        exportFormat: 'xlsx',
        enabled: false,
        protectedPassword: '',
        columns: ['name'],
      }
      await wrapper.vm.handleExportSubmit(exportData)
      expect(exportDataApi).toHaveBeenCalledWith(
        expect.objectContaining({
          attachmentPassword: '',
        }),
        undefined
      )
    })
  })

  describe('export model', () => {
    const exportData = {
      exportFormat: 'csv',
      enabled: false,
      protectedPassword: '',
      columns: ['allocationDetailAssetId'],
    }
    const mountFor = async (assetType) => {
      const wrapper = mountComponent()
      wrapper.vm.moduleName = assetType
      await wrapper.vm.$nextTick()
      return wrapper
    }
    // The drawer only renders once the list has rows.
    const findDrawer = async (assetType) => {
      const wrapper = mountComponent({
        global: {
          stubs: {
            FlotoCrudContainer: {
              template:
                '<div><slot name="add-controls" :refreshList="() => {}" :items="[1]" /></div>',
            },
            FlotoPageHeader: { template: '<div><slot name="after-title" /></div>' },
          },
        },
      })
      wrapper.vm.moduleName = assetType
      await wrapper.vm.$nextTick()
      return wrapper.findComponent({ name: 'ExportDrawer' })
    }

    it('exports Consumable as allocation rows with its own success message', async () => {
      const wrapper = await mountFor('asset_consumable')
      await wrapper.vm.handleExportSubmit(exportData)
      expect(exportDataApi).toHaveBeenCalledWith(
        expect.objectContaining({ model: 'allocation_detail' }),
        'export_successfully'
      )
    })

    it.each(['asset_hardware', 'asset_non_it', 'cmdb'])(
      'keeps %s as the export model',
      async (assetType) => {
        const wrapper = await mountFor(assetType)
        await wrapper.vm.handleExportSubmit(exportData)
        expect(exportDataApi).toHaveBeenCalledWith(
          expect.objectContaining({ model: assetType }),
          undefined
        )
      }
    )

    it('maps Consumable list keys to the segments ExportDrawer matches, dropping unmapped keys', async () => {
      const wrapper = await mountFor('asset_consumable')
      wrapper.vm.columns = [
        'name',
        'displayName',
        'assetTypeId',
        'allocationStatusId',
        'allocationLocationId',
        'allocationDepartmentId',
        'allocatedQuantityForUser',
        'allocatedOn',
        'categoryId',
      ].map((key) => ({ key }))
      expect(wrapper.vm.exportDefaultSelectedColumns).toEqual([
        'allocationDetailAssetId',
        'allocationDetailAssetName',
        'allocationDetailAssetType',
        'statusId',
        'locationId',
        'departmentId',
        'quantity',
        'issuedDate',
      ])
    })

    it('passes list keys through for other asset types', async () => {
      const wrapper = await mountFor('asset_hardware')
      wrapper.vm.columns = [{ key: 'name' }, { key: 'categoryId' }]
      expect(wrapper.vm.exportDefaultSelectedColumns).toEqual(['name', 'categoryId'])
    })

    it('points ExportDrawer at the allocation model without childModel for Consumable', async () => {
      const drawer = await findDrawer('asset_consumable')
      expect(drawer.props('moduleName')).toBe('allocation_detail')
      expect(drawer.props('title')).toBe('asset_consumable')
      expect(drawer.props('additionalParams')).toEqual({})
    })

    it('keeps childModel on ExportDrawer for other asset types', async () => {
      const drawer = await findDrawer('asset_hardware')
      expect(drawer.props('moduleName')).toBe('asset_hardware')
      expect(drawer.props('title')).toBe('')
      expect(drawer.props('additionalParams')).toEqual({ childModel: 'asset_hardware' })
    })
  })

  describe('getAvailableAttachmentPassword', () => {
    it('returns encrypted protectedPassword when provided and enabled', () => {
      const wrapper = mountComponent()
      const result = wrapper.vm.getAvailableAttachmentPassword({
        protectedPassword: 'mypass',
        enabled: true,
      })
      expect(getEncryptedPassword).toHaveBeenCalledWith('mypass')
      expect(result).toBe('mypass')
    })

    it('returns empty string when not enabled', () => {
      const wrapper = mountComponent()
      const result = wrapper.vm.getAvailableAttachmentPassword({
        protectedPassword: 'mypass',
        enabled: false,
      })
      expect(result).toBe('')
    })

    it('falls back to attachmentPassword preference when no protectedPassword', () => {
      const wrapper = mountComponent()
      const result = wrapper.vm.getAvailableAttachmentPassword({
        protectedPassword: '',
        enabled: true,
      })
      expect(getEncryptedPassword).toHaveBeenCalledWith('')
      expect(result).toBe('')
    })
  })

  describe('defaultSelectedColumns computed', () => {
    it('returns keys of current columns', () => {
      const wrapper = mountComponent()
      // columns starts empty from mocked preferences
      expect(wrapper.vm.defaultSelectedColumns).toEqual([])
    })
  })

  describe('handleNewItemsReceived', () => {
    it('does not throw when custom rules setListIds is not defined', () => {
      const wrapper = mountComponent()
      expect(() => wrapper.vm.handleNewItemsReceived([{ id: 1 }, { id: 2 }])).not.toThrow()
    })
  })

  describe('refresh', () => {
    it('does not throw when crudContainerRef is null', () => {
      const wrapper = mountComponent()
      expect(() => wrapper.vm.refresh()).not.toThrow()
    })

    it('calls crudContainerRef.refresh when ref exists', () => {
      const wrapper = mountComponent()
      const mockRefresh = vi.fn()
      wrapper.vm.crudContainerRef = { refresh: mockRefresh }
      wrapper.vm.refresh()
      expect(mockRefresh).toHaveBeenCalled()
    })
  })

  describe('setItemIds', () => {
    it('does not throw when custom rules setListIds is undefined', () => {
      const wrapper = mountComponent()
      expect(() => wrapper.vm.setItemIds([1, 2, 3])).not.toThrow()
    })
  })

  describe('handleExportSubmit with defaultQualifications prop', () => {
    it('uses defaultQualifications when provided', async () => {
      const defaultQuals = { type: 'FlatQualificationRest', quals: [{ field: 'custom' }] }
      const wrapper = mountComponent({ props: { defaultQualifications: defaultQuals } })
      const exportData = {
        exportFormat: 'csv',
        enabled: false,
        protectedPassword: '',
        columns: ['name'],
      }
      await wrapper.vm.handleExportSubmit(exportData)
      expect(exportDataApi).toHaveBeenCalledWith(
        expect.objectContaining({
          qualification: defaultQuals,
        }),
        undefined
      )
    })
  })

  describe('isSearchDirty computed', () => {
    it('returns undefined when custom rules have no search dirty', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.isSearchDirty).toBeUndefined()
    })
  })

  describe('isValidRoute computed', () => {
    it('returns true when moduleName resolves to a valid route type', () => {
      const wrapper = mountComponent()
      // Default moduleName resolves to cmdb because route.path.indexOf('ci') returns -1 which is truthy
      expect(wrapper.vm.isValidRoute).toBe(true)
    })

    it('accepts asset_consumable as a valid route type', () => {
      const wrapper = mountComponent()
      wrapper.vm.moduleName = 'asset_consumable'
      expect(wrapper.vm.isValidRoute).toBe(true)
    })
  })

  // Support Portal keeps the column picker for every asset type, Consumable included.
  describe('Consumable column selection — same picker as Hardware/Non-IT', () => {
    it('reads the stored support-portal preference for Consumable, same as any other module', () => {
      const wrapper = mountComponent()
      wrapper.vm.moduleName = 'asset_consumable'
      wrapper.vm.allAvailableColumns = [
        { key: 'allocationStatusId' },
        { key: 'allocatedQuantityForUser' },
      ]
      wrapper.vm.changeOrderedColumns()
      // mock returns [] for every module, so no consumable-only special case exists
      expect(wrapper.vm.orderedColumns).toEqual([])
    })
  })

  describe('changeOrderedColumns', () => {
    it('filters columns by available columns', () => {
      const wrapper = mountComponent()
      wrapper.vm.allAvailableColumns = [{ key: 'name' }, { key: 'status' }]
      wrapper.vm.changeOrderedColumns()
      expect(Array.isArray(wrapper.vm.columns)).toBe(true)
    })
  })

  describe('prepareAvailableColumns', () => {
    it('sets allAvailableColumns excluding companyId', () => {
      const wrapper = mountComponent()
      wrapper.vm.prepareAvailableColumns()
      const keys = wrapper.vm.allAvailableColumns.map((c) => c.key)
      expect(keys).not.toContain('companyId')
    })
  })

  describe('custom field columns', () => {
    // The asset helpers here are the real ones, so this runs end to end: a url and a
    // currency custom field have to clear the field-type filter and come out as columns.
    // The page defaults to the cmdb module, so the fixtures carry that model.
    it('offers url and currency custom fields as columns', () => {
      flattenFields.mockReturnValue([
        { id: 101, title: 'Manual', type: 'url', inputType: 'url', attributes: { model: 'cmdb' } },
        {
          id: 102,
          title: 'Purchase Cost',
          type: 'currency',
          inputType: 'currency',
          attributes: { model: 'cmdb' },
        },
        {
          id: 103,
          title: 'Notes',
          type: 'richtextarea',
          inputType: 'richtextarea',
          attributes: { model: 'cmdb' },
        },
      ])
      const keys = mountComponent().vm.allAvailableColumns.map((c) => c.key)
      expect(keys).toContain('101')
      expect(keys).toContain('102')
      expect(keys).not.toContain('103')
    })
  })
})
