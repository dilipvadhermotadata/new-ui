import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
  isLoggedIn: vi.fn(() => true),
  getCurrentUser: vi.fn(() => ({})),
}))

import { getDetailLinkForModule } from '../get-module-detail-link'
import { isPortalLogin } from '@utils/auth'

// Helper to create a mock modules object
function createMockModules() {
  return {
    getModuleRoute: vi.fn((module, action, options) => ({
      module,
      action,
      ...options,
    })),
  }
}

describe('getDetailLinkForModule', () => {
  let modules

  beforeEach(() => {
    vi.clearAllMocks()
    modules = createMockModules()
    isPortalLogin.mockReturnValue(false)
  })

  describe('approval type', () => {
    it('returns my-approval route for technician', () => {
      const result = getDetailLinkForModule('anything', 42, modules, 'approval')
      expect(result.link).toBeDefined()
      expect(modules.getModuleRoute).toHaveBeenCalledWith('my-approval', 'view', {
        params: { id: 42 },
      })
    })

    it('returns support-portal approval route for portal login', () => {
      isPortalLogin.mockReturnValue(true)
      const result = getDetailLinkForModule('anything', 42, modules, 'approval')
      expect(result.link).toBeDefined()
      expect(modules.getModuleRoute).toHaveBeenCalledWith('support-portal', 'view-approval', {
        params: { id: 42 },
      })
    })
  })

  describe('ticket types (request, problem, change, release)', () => {
    const ticketTypes = ['request', 'problem', 'change', 'release']

    ticketTypes.forEach((model) => {
      it(`returns ticket route for ${model}`, () => {
        const result = getDetailLinkForModule(model, 10, modules)
        expect(result.link).toBeDefined()
        expect(modules.getModuleRoute).toHaveBeenCalledWith('ticket', 'view', {
          params: { id: 10, ticketType: model },
          query: {},
        })
      })

      it(`returns portal route for ${model} on portal login`, () => {
        isPortalLogin.mockReturnValue(true)
        const result = getDetailLinkForModule(model, 10, modules)
        expect(result.link).toBeDefined()
        expect(modules.getModuleRoute).toHaveBeenCalledWith('support-portal', 'view-request', {
          params: { id: 10 },
          query: {},
        })
      })
    })

    it('passes query parameters', () => {
      const query = { tab: 'details' }
      getDetailLinkForModule('request', 10, modules, undefined, query)
      expect(modules.getModuleRoute).toHaveBeenCalledWith('ticket', 'view', {
        params: { id: 10, ticketType: 'request' },
        query: { tab: 'details' },
      })
    })
  })

  describe('asset types', () => {
    const assetTypes = ['asset_hardware', 'asset_software', 'asset_non_it', 'asset_consumable']

    assetTypes.forEach((model) => {
      it(`returns asset route for ${model}`, () => {
        const result = getDetailLinkForModule(model, 5, modules)
        expect(result.link).toBeDefined()
        expect(modules.getModuleRoute).toHaveBeenCalledWith('asset', 'view', {
          params: { id: 5, assetType: model },
          query: {},
        })
      })

      it(`forwards query (activeTab) to asset view route for ${model}`, () => {
        getDetailLinkForModule(model, 5, modules, model, { activeTab: 'task' })
        expect(modules.getModuleRoute).toHaveBeenCalledWith('asset', 'view', {
          params: { id: 5, assetType: model },
          query: { activeTab: 'task' },
        })
      })

      it(`returns portal my-assets route for ${model} on portal login`, () => {
        isPortalLogin.mockReturnValue(true)
        const result = getDetailLinkForModule(model, 5, modules)
        expect(result.link).toBeDefined()
        expect(modules.getModuleRoute).toHaveBeenCalledWith('support-portal', 'my-assets', {
          params: { assetType: 'asset' },
        })
      })
    })
  })

  describe('CMDB', () => {
    it('returns cmdb route', () => {
      const result = getDetailLinkForModule('cmdb', 7, modules)
      expect(result.link).toBeDefined()
      expect(modules.getModuleRoute).toHaveBeenCalledWith('cmdb', 'view', {
        params: { id: 7, ciType: 'cmdb' },
        query: {},
      })
    })

    it('forwards query (activeTab) to cmdb view route', () => {
      getDetailLinkForModule('cmdb', 7, modules, 'cmdb', { activeTab: 'task' })
      expect(modules.getModuleRoute).toHaveBeenCalledWith('cmdb', 'view', {
        params: { id: 7, ciType: 'cmdb' },
        query: { activeTab: 'task' },
      })
    })
  })

  describe('asset movement', () => {
    it('returns asset-management movement-view route', () => {
      const result = getDetailLinkForModule('asset_movement', 11, modules, 'regular')
      expect(result.link).toEqual({
        module: 'asset-management',
        action: 'movement-view',
        params: { id: 11 },
      })
      expect(modules.getModuleRoute).toHaveBeenCalledWith('asset-management', 'movement-view', {
        params: { id: 11 },
      })
    })

    it('still routes approval-type asset movement notifications to my-approval', () => {
      getDetailLinkForModule('asset_movement', 11, modules, 'approval')
      expect(modules.getModuleRoute).toHaveBeenCalledWith('my-approval', 'view', {
        params: { id: 11 },
      })
    })
  })

  describe('software license', () => {
    it('returns software-license route', () => {
      const result = getDetailLinkForModule('software_license', 8, modules)
      expect(result.link).toBeDefined()
      expect(modules.getModuleRoute).toHaveBeenCalledWith('software-license', 'view', {
        params: { id: 8 },
      })
    })
  })

  describe('contract', () => {
    it('returns contract route', () => {
      const result = getDetailLinkForModule('contract', 9, modules)
      expect(result.link).toBeDefined()
      expect(modules.getModuleRoute).toHaveBeenCalledWith('contract', 'view', {
        params: { id: 9 },
      })
    })
  })

  describe('purchase', () => {
    it('returns purchase route', () => {
      const result = getDetailLinkForModule('purchase', 11, modules)
      expect(result.link).toBeDefined()
      expect(modules.getModuleRoute).toHaveBeenCalledWith('purchase', 'view', {
        params: { id: 11 },
      })
    })
  })

  describe('task', () => {
    it('returns my-tasks route', () => {
      const result = getDetailLinkForModule('task', 12, modules)
      expect(result.link).toBeDefined()
      expect(modules.getModuleRoute).toHaveBeenCalledWith('my-tasks', 'view', {
        params: { id: 12 },
      })
    })
  })

  describe('project', () => {
    it('returns project route', () => {
      const result = getDetailLinkForModule('project', 13, modules)
      expect(result.link).toBeDefined()
      expect(modules.getModuleRoute).toHaveBeenCalledWith('project', 'view', {
        params: { id: 13 },
      })
    })
  })

  describe('knowledge', () => {
    it('returns knowledge read route for technician', () => {
      const result = getDetailLinkForModule('knowledge', 14, modules)
      expect(result.link).toBeDefined()
      expect(modules.getModuleRoute).toHaveBeenCalledWith('knowledge', 'read', {
        params: { id: 14 },
      })
    })

    it('returns portal read route for portal login', () => {
      isPortalLogin.mockReturnValue(true)
      const result = getDetailLinkForModule('knowledge', 14, modules)
      expect(result.link).toBeDefined()
      expect(modules.getModuleRoute).toHaveBeenCalledWith('support-portal', 'read', {
        params: { id: 14 },
      })
    })
  })

  describe('service catalog', () => {
    it('returns service-catalog edit route', () => {
      const result = getDetailLinkForModule('service_catalog', 15, modules)
      expect(result.link).toBeDefined()
      expect(modules.getModuleRoute).toHaveBeenCalledWith('service-catalog', 'edit', {
        params: { id: 15 },
        query: {},
      })
    })
  })

  describe('unknown model', () => {
    it('returns empty object for unknown model', () => {
      const result = getDetailLinkForModule('unknown_model', 99, modules)
      expect(result).toEqual({})
    })

    it('returns empty object for null model', () => {
      const result = getDetailLinkForModule(null, 99, modules)
      expect(result).toEqual({})
    })
  })

  describe('service catalog — portal login', () => {
    it('returns service-catalog edit route for portal login', () => {
      isPortalLogin.mockReturnValue(true)
      const result = getDetailLinkForModule('service_catalog', 15, modules)
      expect(result.link).toBeDefined()
      expect(modules.getModuleRoute).toHaveBeenCalledWith('service-catalog', 'edit', {
        params: { id: 15 },
        query: {},
      })
    })

    it('passes query to service-catalog', () => {
      const query = { fromNotification: true }
      getDetailLinkForModule('service_catalog', 15, modules, undefined, query)
      expect(modules.getModuleRoute).toHaveBeenCalledWith('service-catalog', 'edit', {
        params: { id: 15 },
        query: { fromNotification: true },
      })
    })
  })

  describe('default query parameter', () => {
    it('defaults query to empty object when not provided', () => {
      getDetailLinkForModule('request', 10, modules)
      expect(modules.getModuleRoute).toHaveBeenCalledWith('ticket', 'view', {
        params: { id: 10, ticketType: 'request' },
        query: {},
      })
    })
  })
})
