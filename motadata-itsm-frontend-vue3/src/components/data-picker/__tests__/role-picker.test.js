import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/modules/roles/roles-api', () => ({
  getRolesApi: vi.fn().mockResolvedValue({
    items: [
      { id: 1, name: 'Admin', roleType: 'super_admin', isDefault: false },
      { id: 2, name: 'Technician', roleType: 'technician', isDefault: true },
      { id: 3, name: 'Dashboard Viewer', roleType: 'viewer', isDefault: false },
      { id: 4, name: 'Report Viewer', roleType: 'viewer', isDefault: false },
    ],
  }),
}))

import RolePicker from '@components/data-picker/_base-role-picker.vue'

describe('RolePicker', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount(RolePicker).exists()).toBe(true)
  })

  it('fetches roles on mount', async () => {
    const { getRolesApi } = await import('@/modules/roles/roles-api')
    mount(RolePicker)
    await flushPromises()
    expect(getRolesApi).toHaveBeenCalled()
  })

  it('maps items with key=id', async () => {
    const w = mount(RolePicker)
    await flushPromises()
    expect(w.vm.$.setupState.options[0]).toMatchObject({ key: 1 })
  })

  it('prepends default option when keepUnassigned is true', async () => {
    const w = mount(RolePicker, { props: { keepUnassigned: true } })
    await flushPromises()
    expect(w.vm.$.setupState.options[0].key).toBe(0)
    expect(w.vm.$.setupState.options[0].text).toBe('default')
  })

  it('emits super-admin-role on load', async () => {
    const w = mount(RolePicker)
    await flushPromises()
    const emitted = w.emitted('super-admin-role')
    expect(emitted).toBeDefined()
    expect(emitted[0][0]).toHaveLength(1)
  })

  it('emits update:modelValue on handleUpdate', async () => {
    const w = mount(RolePicker)
    await flushPromises()
    w.vm.$.setupState.handleUpdate(2)
    expect(w.emitted('update:modelValue')).toBeDefined()
  })

  it('uses roles prop instead of API when provided', async () => {
    const { getRolesApi } = await import('@/modules/roles/roles-api')
    const customRoles = [{ id: 10, name: 'Custom', key: 10 }]
    const w = mount(RolePicker, { props: { roles: customRoles } })
    await flushPromises()
    expect(getRolesApi).not.toHaveBeenCalled()
  })
})
