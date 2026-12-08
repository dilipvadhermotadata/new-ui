import { describe, it, expect, vi } from 'vitest'

vi.mock('@api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({ id: 1 }),
    patch: vi.fn().mockResolvedValue({ id: 1 }),
  },
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
}))

vi.mock('@components/layouts/hierarchy-config/hierarchy-config', () => ({
  transformHierarchyConfig: (d) => d,
  transformHierarchyConfigForServer: (d) => d,
}))

const auth = vi.hoisted(() => ({ loggedIn: true, portal: false }))
vi.mock('@utils/auth', () => ({
  isLoggedIn: () => auth.loggedIn,
  isPortalLogin: () => auth.portal,
}))

import { updateHierarchyConfigApi, getHierarchyConfigApi } from '../hierarchy-api'
import api from '@api'

describe('hierarchy-api', () => {
  it('updateHierarchyConfigApi calls api.patch', async () => {
    await updateHierarchyConfigApi('request', { id: 1 })
    expect(api.patch).toHaveBeenCalled()
  })

  it('getHierarchyConfigApi uses the technician path for a technician', async () => {
    Object.assign(auth, { loggedIn: true, portal: false })
    await getHierarchyConfigApi('request')
    expect(api.get).toHaveBeenLastCalledWith('/request/hierarchyManagement', expect.any(Object))
  })

  it('getHierarchyConfigApi uses /cportal for a logged-in requester', async () => {
    Object.assign(auth, { loggedIn: true, portal: true })
    await getHierarchyConfigApi('category')
    expect(api.get).toHaveBeenLastCalledWith(
      '/cportal/category/hierarchyManagement',
      expect.any(Object)
    )
  })

  it('getHierarchyConfigApi keeps /public for a logged-out portal visitor', async () => {
    Object.assign(auth, { loggedIn: false, portal: true })
    await getHierarchyConfigApi('category')
    expect(api.get).toHaveBeenLastCalledWith(
      '/public/category/hierarchyManagement',
      expect.any(Object)
    )
  })
})
