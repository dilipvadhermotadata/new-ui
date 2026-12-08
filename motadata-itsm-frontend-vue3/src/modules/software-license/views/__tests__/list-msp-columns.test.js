/**
 * Test type: Component
 * Covers: views/list.vue — Company column offered only when MSP is enabled;
 * Location / Department / Vendor always offered in column selection.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
vi.mock('@/composables/usePersistedSearch', () => ({
  usePersistedSearch: vi.fn(() => ({ type: 'FlatQualificationRest', quals: [] })),
}))
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia, defineStore } from 'pinia'
import { h } from 'vue'

vi.mock('@/state/msp-config', async () => {
  const { ref } = await import('vue')
  const enableMsp = ref(false)
  return { __enableMsp: enableMsp, useMspConfigComputed: () => ({ enableMsp }) }
})

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
  getModuleTranslator: () => (k) => k,
  getModulePluaralTranslator: () => (k) => k,
}))

vi.mock('@constants', () => ({ default: { SOFTWARE_LICENSE: 'software_license' } }))
vi.mock('@/api', () => ({ default: { get: vi.fn(), post: vi.fn() } }))
vi.mock('../../software-license-api', () => ({
  searchByQualApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteSoftwareLicenseApi: vi.fn(),
  addSoftwareLicenseApi: vi.fn(),
  updateSoftwareLicenseApi: vi.fn(),
}))
vi.mock('@/modules/asset-management/api/product-catalog-api', () => ({
  getProductCatalogsApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('@/modules/reports/reports-api', () => ({ downloadApi: vi.fn() }))
vi.mock('../../../organization/announcement-api', () => ({ exportDataApi: vi.fn() }))
vi.mock('@/modules/reports/components/export-button.vue', () => ({
  default: { render: () => null },
}))
vi.mock('@/components/export/export-drawer.vue', () => ({ default: { render: () => null } }))
vi.mock('../../components/software-license-form.vue', () => ({ default: { render: () => null } }))
vi.mock('../../components/list-table-row.vue', () => ({ default: { render: () => null } }))
vi.mock('@/modules/users/components/list-table.vue', () => ({ default: { render: () => null } }))
vi.mock('@/components/crud/column-selector.vue', async () => {
  const { h } = await import('vue')
  return {
    default: {
      name: 'ColumnSelector',
      props: ['availableColumns'],
      render() {
        return h(
          'div',
          { class: 'column-selector' },
          (this.availableColumns || []).map((c) => h('span', { class: `col-${c.key}` }, c.key))
        )
      },
    },
  }
})
vi.mock('@/data/qualification', () => ({ buildFlatQualificationStructure: vi.fn() }))
vi.mock('@/data/form', () => ({ flattenFields: vi.fn((f) => f || []) }))
vi.mock('@/utils/password', () => ({ getEncryptedPassword: vi.fn() }))
vi.mock('@/state/preference/helpers', async () => {
  const { ref } = await import('vue')
  return {
    usePreferenceComputed: () => ({
      defaultListingColumns: ref(() => ['name', 'displayName']),
      userPreferences: ref({}),
      attachmentPassword: ref(''),
    }),
    usePreferenceMethods: () => ({ updateModulePreference: vi.fn() }),
  }
})
vi.mock('@/state/form/formStore', () => ({
  useFormStore: defineStore('form', {
    state: () => ({ forms: { software_license: { fields: [] } } }),
    actions: {
      getFormByModule(name) {
        return this.forms[name]
      },
    },
  }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: vi.fn(() => ({})) }),
}))

import { __enableMsp } from '@/state/msp-config'
import ListView from '../list.vue'

const slotHost = (slotName, slotProps = {}) => ({
  render() {
    return h('div', [this.$slots[slotName]?.(slotProps), this.$slots.default?.()])
  },
})
const none = { render: () => null }

// Global Floto*/M* components are app-registered; register the stubs so they resolve here.
const GLOBALS = {
  FlotoCrudContainer: slotHost('add-controls', {
    create: vi.fn(),
    refreshList: vi.fn(),
    items: [],
    sortedColumn: null,
  }),
  FlotoPageHeader: slotHost('after-title'),
  MButton: none,
  MTooltip: none,
  MIcon: none,
  FlotoSearchBar: none,
  FlotoLink: none,
}

const mountList = () =>
  mount(ListView, {
    global: {
      components: GLOBALS,
      stubs: GLOBALS,
      provide: { dashboardModuleName: undefined },
    },
  })

describe('SoftwareLicense list — org field columns', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    __enableMsp.value = false
  })

  it('offers location, department and vendor but not company when MSP is disabled', async () => {
    const wrapper = mountList()
    await flushPromises()
    expect(wrapper.find('.col-locationId').exists()).toBe(true)
    expect(wrapper.find('.col-departmentId').exists()).toBe(true)
    expect(wrapper.find('.col-vendorId').exists()).toBe(true)
    expect(wrapper.find('.col-companyId').exists()).toBe(false)
  })

  it('offers company when MSP is enabled', async () => {
    __enableMsp.value = true
    const wrapper = mountList()
    await flushPromises()
    expect(wrapper.find('.col-companyId').exists()).toBe(true)
  })

  it('adds company when MSP gets enabled after mount', async () => {
    const wrapper = mountList()
    await flushPromises()
    __enableMsp.value = true
    await flushPromises()
    expect(wrapper.find('.col-companyId').exists()).toBe(true)
  })
})
