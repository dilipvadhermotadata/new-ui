import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'

const mockIsPortal = ref(false)
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: mockIsPortal }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: (mod, action, opts) => ({ name: `${mod}.${action}`, ...opts }),
  }),
}))

import { useTaskReferenceLink } from '../useTaskReferenceLink'

describe('useTaskReferenceLink', () => {
  beforeEach(() => {
    mockIsPortal.value = false
  })

  it('links a project task to the project view', () => {
    const link = useTaskReferenceLink({ moduleName: 'project', parentId: 4 })
    expect(link.value).toEqual({ name: 'project.view', params: { id: 4 } })
  })

  it.each(['request', 'problem', 'change', 'release'])(
    'links a %s task to the ticket view',
    (m) => {
      const link = useTaskReferenceLink({ moduleName: m, parentId: 7 })
      expect(link.value).toEqual({ name: 'ticket.view', params: { ticketType: m, id: 7 } })
    }
  )

  it('is undefined for a module without a detail page', () => {
    expect(useTaskReferenceLink({ moduleName: 'asset', parentId: 7 }).value).toBeUndefined()
  })

  it('is undefined without a parent', () => {
    expect(useTaskReferenceLink({ moduleName: 'request' }).value).toBeUndefined()
  })

  it('is undefined on the portal', () => {
    mockIsPortal.value = true
    expect(useTaskReferenceLink({ moduleName: 'request', parentId: 7 }).value).toBeUndefined()
  })

  it('follows a reactive source', () => {
    const task = ref({ moduleName: 'request', parentId: 1 })
    const link = useTaskReferenceLink(task)
    task.value = { moduleName: 'project', parentId: 2 }
    expect(link.value.name).toBe('project.view')
  })
})
