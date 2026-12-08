import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(),
}))

import { usePreferenceComputed } from '@/state/preference/helpers'
import { useDashboardPermissions } from '../useDashboardPermissions'

const withModules = (modules) => {
  vi.mocked(usePreferenceComputed).mockReturnValue({ myAllowedModules: ref(modules) })
  return useDashboardPermissions()
}

describe('useDashboardPermissions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('view-only role gets no create and no write surface', () => {
    const { dashboardCanCreate, dashboardHasAnyWrite } = withModules([
      'dashboard.dashboard_can_view',
    ])
    expect(dashboardCanCreate.value).toBe(false)
    expect(dashboardHasAnyWrite.value).toBe(false)
  })

  it('update-only role gets a write surface but no create', () => {
    const { dashboardCanCreate, dashboardHasAnyWrite } = withModules(['dashboard.update'])
    expect(dashboardCanCreate.value).toBe(false)
    expect(dashboardHasAnyWrite.value).toBe(true)
  })

  it('delete-only role gets no write surface (history endpoint returns 403)', () => {
    const { dashboardCanCreate, dashboardHasAnyWrite } = withModules(['dashboard.delete'])
    expect(dashboardCanCreate.value).toBe(false)
    expect(dashboardHasAnyWrite.value).toBe(false)
  })

  it('any of create, update or delete can open management; view-only cannot', () => {
    for (const permission of ['dashboard.create', 'dashboard.update', 'dashboard.delete']) {
      expect(withModules([permission]).dashboardCanOpenManagement.value).toBe(true)
    }
    expect(withModules(['dashboard.dashboard_can_view']).dashboardCanOpenManagement.value).toBe(
      false
    )
  })

  it('create role gets create and a write surface', () => {
    const { dashboardCanCreate, dashboardHasAnyWrite } = withModules(['dashboard.create'])
    expect(dashboardCanCreate.value).toBe(true)
    expect(dashboardHasAnyWrite.value).toBe(true)
  })

  it('all three permissions together get create and a write surface', () => {
    const { dashboardCanCreate, dashboardHasAnyWrite } = withModules([
      'dashboard.create',
      'dashboard.update',
      'dashboard.delete',
    ])
    expect(dashboardCanCreate.value).toBe(true)
    expect(dashboardHasAnyWrite.value).toBe(true)
  })

  it('the retired dashboard.manage key grants nothing', () => {
    const { dashboardCanCreate, dashboardHasAnyWrite } = withModules(['dashboard.manage'])
    expect(dashboardCanCreate.value).toBe(false)
    expect(dashboardHasAnyWrite.value).toBe(false)
  })

  it('an absent myAllowedModules value is treated as no permissions', () => {
    vi.mocked(usePreferenceComputed).mockReturnValue({ myAllowedModules: ref(undefined) })
    const { dashboardCanCreate, dashboardHasAnyWrite } = useDashboardPermissions()
    expect(dashboardCanCreate.value).toBe(false)
    expect(dashboardHasAnyWrite.value).toBe(false)
  })

  it('reacts when permissions change on the same session', () => {
    const modules = ref([])
    vi.mocked(usePreferenceComputed).mockReturnValue({ myAllowedModules: modules })
    const { dashboardCanCreate } = useDashboardPermissions()
    expect(dashboardCanCreate.value).toBe(false)
    modules.value = ['dashboard.create']
    expect(dashboardCanCreate.value).toBe(true)
  })
})
