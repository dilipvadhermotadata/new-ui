import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('moment', () => {
  const m = vi.fn(() => ({
    subtract: vi.fn().mockReturnThis(),
    startOf: vi.fn().mockReturnThis(),
    unix: vi.fn(() => 1000),
  }))
  m.fn = {}
  return { default: m }
})

vi.mock('@modules/it-infrastructure/api/support-portal-crud-api', () => ({
  getSupportPortalsApi: vi.fn(() => Promise.resolve({ items: [{ id: 1, name: 'Portal1' }], total: 1 })),
  createSupportPortalApi: vi.fn(() => Promise.resolve({ id: 2, name: 'New Portal' })),
  updateSupportPortalApi: vi.fn(() => Promise.resolve({ id: 1, name: 'Updated' })),
}))

vi.mock('../support-portal-form.vue', () => ({
  default: { name: 'SupportPortalForm', template: '<div />' },
}))

vi.mock('@/components/data-picker/company-picker.vue', () => ({
  default: { name: 'CompanyPicker', template: '<div />' },
}))

vi.mock('../branding-drawer.vue', () => ({
  default: { name: 'BrandingDrawer', template: '<div><slot name="trigger" /></div>' },
}))

vi.mock('../support-portal-settings-drawer.vue', () => ({
  default: { name: 'SupportPortalSettingsDrawer', template: '<div><slot name="trigger" /></div>' },
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import SupportPortalList from '../support-portal-list.vue'
import {
  getSupportPortalsApi,
  createSupportPortalApi,
  updateSupportPortalApi,
} from '@modules/it-infrastructure/api/support-portal-crud-api'

const stubs = {
  FlotoCrudContainer: {
    template: '<div>' +
      '<slot name="add-controls" :create="() => {}" />' +
      '<slot name="form-header" :item="formItem" />' +
      '<slot name="form-items" :item="formItem" :resetForm="() => {}" />' +
      '<slot name="form-actions" :submit="() => {}" :cancel="() => {}" :item="formItem" :processing="false" />' +
      '<slot name="name" :item="rowItem" />' +
      '<slot name="companyId" :item="rowItem" :update="() => {}" />' +
      '<slot name="supportPortalUrl" :item="rowItem" />' +
      '<slot name="enabled" :item="rowItem" :update="() => {}" />' +
      '<slot name="actions" :item="rowItem" :edit="() => {}" />' +
      '</div>',
    data() {
      return {
        formItem: { id: 1, name: 'A' },
        rowItem: { id: 1, name: 'A', companyId: 5, supportPortalUrl: 'url', enabled: true, brandingId: 10, supportPortalConfigId: 20 },
      }
    },
  },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MInput: { template: '<input />' },
  MIcon: { template: '<i />' },
  MButton: { template: '<button><slot /></button>' },
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
  MSwitch: { template: '<input type="checkbox" />' },
}

function mountComponent() {
  return shallowMount(SupportPortalList, { global: { stubs } })
}

describe('SupportPortalList', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  describe('rendering', () => {
    it('renders without errors', () => {
      const wrapper = mountComponent()
      expect(wrapper.exists()).toBe(true)
    })

    it('component name is SupportPortalList', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.$options.name).toBe('SupportPortalList')
    })
  })

  describe('tableColumns', () => {
    it('has all expected column keys', () => {
      const wrapper = mountComponent()
      const keys = wrapper.vm.tableColumns.map((c) => c.key)
      expect(keys).toContain('name')
      expect(keys).toContain('companyId')
      expect(keys).toContain('supportPortalUrl')
      expect(keys).toContain('enabled')
      expect(keys).toContain('actions')
    })

    it('has 5 columns total', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.tableColumns).toHaveLength(5)
    })

    it('name column has width and minWidth set', () => {
      const wrapper = mountComponent()
      const nameCol = wrapper.vm.tableColumns.find((c) => c.key === 'name')
      expect(nameCol.width).toBe('150px')
      expect(nameCol.minWidth).toBe('150px')
    })

    it('supportPortalUrl column has width 250px', () => {
      const wrapper = mountComponent()
      const urlCol = wrapper.vm.tableColumns.find((c) => c.key === 'supportPortalUrl')
      expect(urlCol.width).toBe('250px')
    })

    it('actions column has width 100px', () => {
      const wrapper = mountComponent()
      const actionsCol = wrapper.vm.tableColumns.find((c) => c.key === 'actions')
      expect(actionsCol.width).toBe('100px')
    })

    it('enabled column has width 150px', () => {
      const wrapper = mountComponent()
      const enabledCol = wrapper.vm.tableColumns.find((c) => c.key === 'enabled')
      expect(enabledCol.width).toBe('150px')
    })

    it('companyId column has width 150px', () => {
      const wrapper = mountComponent()
      const companyCol = wrapper.vm.tableColumns.find((c) => c.key === 'companyId')
      expect(companyCol.width).toBe('150px')
    })
  })

  describe('getSupportPortals', () => {
    it('calls getSupportPortalsApi with limit and offset', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.getSupportPortals(10, 0)
      expect(getSupportPortalsApi).toHaveBeenCalledWith(10, 0)
    })

    it('calls getSupportPortalsApi with different limit and offset', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.getSupportPortals(25, 50)
      expect(getSupportPortalsApi).toHaveBeenCalledWith(25, 50)
    })

    it('returns the API response', async () => {
      const wrapper = mountComponent()
      const result = await wrapper.vm.getSupportPortals(10, 0)
      expect(result).toEqual({ items: [{ id: 1, name: 'Portal1' }], total: 1 })
    })

    it('calls getSupportPortalsApi exactly once per invocation', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.getSupportPortals(10, 0)
      expect(getSupportPortalsApi).toHaveBeenCalledTimes(1)
    })
  })

  describe('addSupportPortal', () => {
    it('calls createSupportPortalApi with the provided data', async () => {
      const wrapper = mountComponent()
      const data = { name: 'Test Portal', companyId: 1 }
      await wrapper.vm.addSupportPortal(data)
      expect(createSupportPortalApi).toHaveBeenCalledWith(data)
    })

    it('returns the API response', async () => {
      const wrapper = mountComponent()
      const result = await wrapper.vm.addSupportPortal({ name: 'New Portal' })
      expect(result).toEqual({ id: 2, name: 'New Portal' })
    })

    it('calls createSupportPortalApi exactly once', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.addSupportPortal({ name: 'P1' })
      expect(createSupportPortalApi).toHaveBeenCalledTimes(1)
    })

    it('passes all data fields to createSupportPortalApi', async () => {
      const wrapper = mountComponent()
      const data = { name: 'Portal', companyId: 5, enabled: true, supportPortalUrl: 'http://x.com' }
      await wrapper.vm.addSupportPortal(data)
      expect(createSupportPortalApi).toHaveBeenCalledWith(data)
    })
  })

  describe('updateSupportPortal', () => {
    it('calls updateSupportPortalApi with the provided data', async () => {
      const wrapper = mountComponent()
      const data = { id: 1, name: 'Updated Portal' }
      await wrapper.vm.updateSupportPortal(data)
      expect(updateSupportPortalApi).toHaveBeenCalledWith(data)
    })

    it('returns the API response', async () => {
      const wrapper = mountComponent()
      const result = await wrapper.vm.updateSupportPortal({ id: 1, name: 'Updated' })
      expect(result).toEqual({ id: 1, name: 'Updated' })
    })

    it('calls updateSupportPortalApi exactly once', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.updateSupportPortal({ id: 2 })
      expect(updateSupportPortalApi).toHaveBeenCalledTimes(1)
    })

    it('passes full updated data including nested fields', async () => {
      const wrapper = mountComponent()
      const data = { id: 3, name: 'Portal', enabled: false, companyId: 7 }
      await wrapper.vm.updateSupportPortal(data)
      expect(updateSupportPortalApi).toHaveBeenCalledWith(data)
    })
  })
})
