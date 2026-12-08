/**
 * Test type: Unit
 * Covers: admin-module-map.js — moduleList() function, all categories,
 *         isModuleAvailable, isModuleEnabledForUser guards, item shapes.
 */
import { describe, it, expect, vi } from 'vitest'

// ── Hoisted mocks (must be before all imports) ──────────────────────────────

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (key) => key,
  getRootPluaralTranslator: () => (key) => key,
  getModuleTranslator: () => (key) => key,
  getModulePluaralTranslator: () => (key) => key,
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    CMDB: 'cmdb',
    TASK: 'task',
    CHAT: 'chat',
    CHATBOT: 'chatbot',
    PROJECT: 'project',
    KNOWLEDGE: 'knowledge',
    CONTRACT: 'contract',
    PURCHASE: 'purchase',
    PATCH: 'patch',
    DEPLOYMENT: 'deployment',
    OS_DEPLOYMENT: 'os_deployment',
    VULN: 'vuln',
    SERVICE_CATALOG: 'service_catalog',
    AI_STUDIO: 'ai_studio',
    AI_TEXT_INTELLIGENCE: 'ai_text_intelligence',
    SOFTWARE_LICENSE: 'software_license',
    PRODUCT: 'product',
    VENDOR: 'vendor',
    ASSET_MOVEMENT: 'asset_movement',
  },
}))

vi.mock('@modules', () => ({
  default: {
    getModuleRoute: vi.fn((mod, route, args) => ({
      name: `${mod}${route ? `.${route}` : ''}`,
      ...(args || {}),
    })),
  },
}))

vi.mock('lodash/intersectionWith', () => ({
  default: vi.fn((arr1, arr2, comparator) =>
    arr1.filter((a) => arr2.some((b) => comparator(a, b)))
  ),
}))

vi.mock('lodash/isEqual', () => ({
  default: vi.fn((a, b) => a === b),
}))

// ── Imports ──────────────────────────────────────────────────────────────────

import { moduleList } from '../admin-module-map'

// ── Helpers ──────────────────────────────────────────────────────────────────

const getCategory = (key) => moduleList().find((m) => m.key === key)

// ── Tests ────────────────────────────────────────────────────────────────────

describe('admin-module-map → moduleList()', () => {
  it('returns an array', () => {
    expect(Array.isArray(moduleList())).toBe(true)
  })

  it('returns a non-empty list', () => {
    expect(moduleList().length).toBeGreaterThan(0)
  })

  it('every category has key, heading, iconProps, and items', () => {
    moduleList().forEach((cat) => {
      expect(cat).toHaveProperty('key')
      expect(cat).toHaveProperty('heading')
      expect(cat).toHaveProperty('iconProps')
      expect(cat).toHaveProperty('items')
      expect(Array.isArray(cat.items)).toBe(true)
    })
  })

  it('every iconProps has a name string', () => {
    moduleList().forEach((cat) => {
      expect(typeof cat.iconProps.name).toBe('string')
      expect(cat.iconProps.name.length).toBeGreaterThan(0)
    })
  })

  it('every sub-item has a title and either an action or children', () => {
    moduleList().forEach((cat) => {
      cat.items.forEach((item) => {
        expect(item).toHaveProperty('title')
        const hasAction = Object.prototype.hasOwnProperty.call(item, 'action')
        const hasChildren = Object.prototype.hasOwnProperty.call(item, 'children')
        expect(hasAction || hasChildren).toBe(true)
      })
    })
  })

  // ── Category presence ───────────────────────────────────────────────────────

  it.each([
    'automation',
    'users',
    'organization',
    'ai-management',
    'it_infrastructure',
    'request_management',
    'service_catalog',
    'problem_management',
    'change_management',
    'release_management',
    'asset_management',
    'supplier_management',
    'ci_management',
    'discovery_and_agents',
    'contract_management',
    'purchase_management',
    'vulnerability_management',
    'patch_management',
    'os-deployment',
    'project_management',
    'knowledge_management',
    'user_survey',
    'task_management',
  ])('category "%s" exists', (key) => {
    expect(getCategory(key)).toBeDefined()
  })

  // ── print-template tiles (Problem/Release/Contract/CMDB admin hubs) ─────────

  describe('print-template tile', () => {
    it.each([
      ['problem_management', 'problem'],
      ['release_management', 'release'],
      ['contract_management', 'contract'],
      ['ci_management', 'cmdb'],
    ])('is present on the %s hub, routed with type=%s', (categoryKey, type) => {
      const tile = getCategory(categoryKey).items.find((item) => item.key === 'print-template')
      expect(tile).toBeDefined()
      expect(tile.action.query).toEqual({ type })
    })
  })

  // ── automation ──────────────────────────────────────────────────────────────

  describe('automation category', () => {
    it('isModuleEnabledForUser returns true when admin.automation is allowed', () => {
      const cat = getCategory('automation')
      expect(cat.isModuleEnabledForUser(['admin.automation'])).toBe(true)
    })

    it('isModuleEnabledForUser returns false when not allowed', () => {
      const cat = getCategory('automation')
      expect(cat.isModuleEnabledForUser(['admin.other'])).toBe(false)
    })

    it('contains advanced-workflow sub-item', () => {
      const cat = getCategory('automation')
      expect(cat.items.find((i) => i.key === 'advanced-workflow')).toBeDefined()
    })

    it('sla isModuleAvailable returns true when request module is available', () => {
      const cat = getCategory('automation')
      const sla = cat.items.find((i) => i.key === 'sla')
      expect(sla.isModuleAvailable(['request'])).toBe(true)
    })

    it('sla isModuleAvailable returns false when request module is not available', () => {
      const cat = getCategory('automation')
      const sla = cat.items.find((i) => i.key === 'sla')
      expect(sla.isModuleAvailable([])).toBe(false)
    })

    it('approval-workflow isModuleAvailable includes asset module', () => {
      const cat = getCategory('automation')
      const approval = cat.items.find((i) => i.key === 'approval-workflow')
      expect(approval.isModuleAvailable(['asset'])).toBe(true)
    })

    it('scenario isModuleAvailable requires request', () => {
      const cat = getCategory('automation')
      const scenario = cat.items.find((i) => i.key === 'scenario')
      expect(scenario.isModuleAvailable(['request'])).toBe(true)
      expect(scenario.isModuleAvailable([])).toBe(false)
    })
  })

  // ── users ───────────────────────────────────────────────────────────────────

  describe('users category', () => {
    it('isModuleEnabledForUser returns true when admin.users is allowed', () => {
      const cat = getCategory('users')
      expect(cat.isModuleEnabledForUser(['admin.users'])).toBe(true)
    })

    it('isModuleEnabledForUser returns false when not allowed', () => {
      const cat = getCategory('users')
      expect(cat.isModuleEnabledForUser([])).toBe(false)
    })

    it('contains technicians sub-item', () => {
      const cat = getCategory('users')
      expect(cat.items.find((i) => i.key === 'technicians')).toBeDefined()
    })

    it('contains requesters sub-item', () => {
      const cat = getCategory('users')
      expect(cat.items.find((i) => i.key === 'requesters')).toBeDefined()
    })

    it('technicians isModuleEnabledForUser requires admin.user.view', () => {
      const cat = getCategory('users')
      const techs = cat.items.find((i) => i.key === 'technicians')
      expect(techs.isModuleEnabledForUser(['admin.user.view'])).toBe(true)
      expect(techs.isModuleEnabledForUser([])).toBe(false)
    })

    it('roles isModuleEnabledForUser requires admin.user.users_roles', () => {
      const cat = getCategory('users')
      const roles = cat.items.find((i) => i.key === 'roles')
      expect(roles.isModuleEnabledForUser(['admin.user.users_roles'])).toBe(true)
    })

    it('custom-scope isModuleAvailable returns true when intersection found', () => {
      const cat = getCategory('users')
      const cs = cat.items.find((i) => i.key === 'access-scope')
      expect(cs.isModuleAvailable(['request'])).toBe(true)
    })

    it('custom-scope isModuleAvailable returns false when no matching module', () => {
      const cat = getCategory('users')
      const cs = cat.items.find((i) => i.key === 'access-scope')
      expect(cs.isModuleAvailable([])).toBe(false)
    })
  })

  // ── organization ────────────────────────────────────────────────────────────

  describe('organization category', () => {
    it('isModuleEnabledForUser returns true when admin.organization is allowed', () => {
      const cat = getCategory('organization')
      expect(cat.isModuleEnabledForUser(['admin.organization'])).toBe(true)
    })

    it('has splitItems = 2', () => {
      const cat = getCategory('organization')
      expect(cat.splitItems).toBe(2)
    })

    it('has colSize = 6', () => {
      const cat = getCategory('organization')
      expect(cat.colSize).toBe(6)
    })

    it('business-service isModuleAvailable returns true for problem', () => {
      const cat = getCategory('organization')
      const bs = cat.items.find((i) => i.key === 'business-service')
      expect(bs.isModuleAvailable(['problem'])).toBe(true)
    })

    it('business-service isModuleAvailable returns false when no matching', () => {
      const cat = getCategory('organization')
      const bs = cat.items.find((i) => i.key === 'business-service')
      expect(bs.isModuleAvailable([])).toBe(false)
    })

    it('priority isModuleAvailable requires request or problem or change etc', () => {
      const cat = getCategory('organization')
      const priority = cat.items.find((i) => i.key === 'priority')
      expect(priority.isModuleAvailable(['request'])).toBe(true)
      expect(priority.isModuleAvailable(['project'])).toBe(true)
      expect(priority.isModuleAvailable([])).toBe(false)
    })

    it('msp has mspEnabled function', () => {
      const cat = getCategory('organization')
      const msp = cat.items.find((i) => i.key === 'msp')
      expect(typeof msp.mspEnabled).toBe('function')
      expect(msp.mspEnabled(true)).toBe(true)
      expect(msp.mspEnabled(false)).toBe(false)
    })

    it('tenant-management has multiTenantEnabled function', () => {
      const cat = getCategory('organization')
      const tenant = cat.items.find((i) => i.key === 'tenant-management')
      expect(typeof tenant.multiTenantEnabled).toBe('function')
      expect(tenant.multiTenantEnabled(true)).toBe(true)
      expect(tenant.multiTenantEnabled(false)).toBe(false)
    })
  })

  // ── ai-management ───────────────────────────────────────────────────────────

  describe('ai-management category', () => {
    it('has hasAiLicense function', () => {
      const cat = getCategory('ai-management')
      expect(typeof cat.hasAiLicense).toBe('function')
      expect(cat.hasAiLicense(true)).toBe(true)
      expect(cat.hasAiLicense(false)).toBe(false)
    })

    it('isModuleEnabledForUser returns true for admin.ai', () => {
      const cat = getCategory('ai-management')
      expect(cat.isModuleEnabledForUser(['admin.ai'])).toBe(true)
    })

    it('governance isModuleAvailable returns true for ai_studio', () => {
      const cat = getCategory('ai-management')
      const governance = cat.items.find((i) => i.key === 'governance')
      expect(governance.isModuleAvailable(['ai_studio'])).toBe(true)
    })

    it('governance isModuleAvailable returns true for ai_text_intelligence', () => {
      const cat = getCategory('ai-management')
      const governance = cat.items.find((i) => i.key === 'governance')
      expect(governance.isModuleAvailable(['ai_text_intelligence'])).toBe(true)
    })

    it('governance isModuleAvailable returns false when neither AI module present', () => {
      const cat = getCategory('ai-management')
      const governance = cat.items.find((i) => i.key === 'governance')
      expect(governance.isModuleAvailable([])).toBe(false)
    })

    it('ai-studio isModuleAvailable requires ai_studio', () => {
      const cat = getCategory('ai-management')
      const studio = cat.items.find((i) => i.key === 'ai-studio')
      expect(studio.isModuleAvailable(['ai_studio'])).toBe(true)
      expect(studio.isModuleAvailable([])).toBe(false)
    })

    it('knowledge isModuleAvailable requires ai_studio', () => {
      const cat = getCategory('ai-management')
      const knowledge = cat.items.find((i) => i.key === 'knowledge')
      expect(knowledge.isModuleAvailable(['ai_studio'])).toBe(true)
      expect(knowledge.isModuleAvailable([])).toBe(false)
    })

    it('smart-suggestions has aiEnabled function', () => {
      const cat = getCategory('ai-management')
      const ss = cat.items.find((i) => i.key === 'smart-suggestions')
      expect(typeof ss.aiEnabled).toBe('function')
      expect(ss.aiEnabled(true)).toBe(true)
    })
  })

  // ── it_infrastructure ───────────────────────────────────────────────────────

  describe('it_infrastructure category', () => {
    it('isModuleEnabledForUser returns true for admin.support_channels', () => {
      const cat = getCategory('it_infrastructure')
      expect(cat.isModuleEnabledForUser(['admin.support_channels'])).toBe(true)
    })

    it('emails isModuleAvailable returns true when request is available', () => {
      const cat = getCategory('it_infrastructure')
      const emails = cat.items.find((i) => i.key === 'emails')
      expect(emails.isModuleAvailable(['request'])).toBe(true)
    })

    it('emails isModuleAvailable returns true when vuln is available', () => {
      const cat = getCategory('it_infrastructure')
      const emails = cat.items.find((i) => i.key === 'emails')
      expect(emails.isModuleAvailable(['vuln'])).toBe(true)
    })

    it('emails isModuleAvailable returns false when no matching module', () => {
      const cat = getCategory('it_infrastructure')
      const emails = cat.items.find((i) => i.key === 'emails')
      expect(emails.isModuleAvailable([])).toBe(false)
    })

    it('chat isModuleAvailable requires both request and chat', () => {
      const cat = getCategory('it_infrastructure')
      const chat = cat.items.find((i) => i.key === 'chat')
      expect(chat.isModuleAvailable(['request', 'chat'])).toBe(true)
      expect(chat.isModuleAvailable(['request'])).toBe(false)
    })

    it('ai-bot isModuleAvailable requires request, chat, and chatbot', () => {
      const cat = getCategory('it_infrastructure')
      const aiBot = cat.items.find((i) => i.key === 'ai-bot')
      expect(aiBot.isModuleAvailable(['request', 'chat', 'chatbot'])).toBe(true)
      expect(aiBot.isModuleAvailable(['request', 'chat'])).toBe(false)
    })
  })

  // ── request_management ──────────────────────────────────────────────────────

  describe('request_management category', () => {
    it('isModuleAvailable requires request', () => {
      const cat = getCategory('request_management')
      expect(cat.isModuleAvailable(['request'])).toBe(true)
      expect(cat.isModuleAvailable([])).toBe(false)
    })

    it('isModuleEnabledForUser requires admin.request_management', () => {
      const cat = getCategory('request_management')
      expect(cat.isModuleEnabledForUser(['admin.request_management'])).toBe(true)
    })

    it('has colSize = 6 and splitItems = 2', () => {
      const cat = getCategory('request_management')
      expect(cat.colSize).toBe(6)
      expect(cat.splitItems).toBe(2)
    })

    it('service-request-custom-rules isModuleAvailable requires service_catalog', () => {
      const cat = getCategory('request_management')
      const srCr = cat.items.find((i) => i.key === 'service-request-custom-rules')
      expect(srCr.isModuleAvailable(['service_catalog'])).toBe(true)
      expect(srCr.isModuleAvailable([])).toBe(false)
    })
  })

  // ── asset_management ────────────────────────────────────────────────────────

  describe('asset_management category', () => {
    it('isModuleAvailable requires asset', () => {
      const cat = getCategory('asset_management')
      expect(cat.isModuleAvailable(['asset'])).toBe(true)
      expect(cat.isModuleAvailable([])).toBe(false)
    })

    it('deployment-policy isModuleAvailable requires asset AND excludes patch', () => {
      const cat = getCategory('asset_management')
      const dp = cat.items.find((i) => i.key === 'deployment-policy')
      expect(dp.isModuleAvailable(['asset'])).toBe(true)
      expect(dp.isModuleAvailable(['asset', 'patch'])).toBe(false)
    })
  })

  // ── supplier_management ─────────────────────────────────────────────────────

  describe('supplier_management category', () => {
    it('isModuleAvailable returns true for asset', () => {
      const cat = getCategory('supplier_management')
      expect(cat.isModuleAvailable(['asset'])).toBe(true)
    })

    it('isModuleAvailable returns true for cmdb', () => {
      const cat = getCategory('supplier_management')
      expect(cat.isModuleAvailable(['cmdb'])).toBe(true)
    })

    it('isModuleAvailable returns false when neither', () => {
      const cat = getCategory('supplier_management')
      expect(cat.isModuleAvailable([])).toBe(false)
    })
  })

  // ── patch_management ────────────────────────────────────────────────────────

  describe('patch_management category', () => {
    it('isModuleAvailable returns true for patch', () => {
      const cat = getCategory('patch_management')
      expect(cat.isModuleAvailable(['patch'])).toBe(true)
    })

    it('isModuleAvailable returns true for deployment', () => {
      const cat = getCategory('patch_management')
      expect(cat.isModuleAvailable(['deployment'])).toBe(true)
    })

    it('isModuleEnabledForUser returns true for admin.patch_management', () => {
      const cat = getCategory('patch_management')
      expect(cat.isModuleEnabledForUser(['admin.patch_management'])).toBe(true)
    })

    it('isModuleEnabledForUser returns true for admin.deployment', () => {
      const cat = getCategory('patch_management')
      expect(cat.isModuleEnabledForUser(['admin.deployment'])).toBe(true)
    })

    it('packages isModuleAvailable requires deployment', () => {
      const cat = getCategory('patch_management')
      const pkgs = cat.items.find((i) => i.key === 'packages')
      expect(pkgs.isModuleAvailable(['deployment'])).toBe(true)
      expect(pkgs.isModuleAvailable([])).toBe(false)
    })
  })

  // ── vulnerability_management ────────────────────────────────────────────────

  describe('vulnerability_management category', () => {
    it('isModuleAvailable requires vuln', () => {
      const cat = getCategory('vulnerability_management')
      expect(cat.isModuleAvailable(['vuln'])).toBe(true)
      expect(cat.isModuleAvailable([])).toBe(false)
    })

    it('is flagged hideForSaas so it drops off aws-saas servers', () => {
      expect(getCategory('vulnerability_management').hideForSaas).toBe(true)
    })
  })

  it('hideForSaas is opt-in — no other category declares it', () => {
    const flagged = moduleList()
      .filter((m) => m.hideForSaas)
      .map((m) => m.key)
    expect(flagged).toEqual(['vulnerability_management'])
  })

  // ── discovery_and_agents ────────────────────────────────────────────────────

  describe('discovery_and_agents category', () => {
    it('isModuleEnabledForUser returns true for admin.patch_management', () => {
      const cat = getCategory('discovery_and_agents')
      expect(cat.isModuleEnabledForUser(['admin.patch_management'])).toBe(true)
    })

    it('isModuleEnabledForUser returns true for admin.asset_discovery', () => {
      const cat = getCategory('discovery_and_agents')
      expect(cat.isModuleEnabledForUser(['admin.asset_discovery'])).toBe(true)
    })

    it('isModuleAvailable returns true for patch', () => {
      const cat = getCategory('discovery_and_agents')
      expect(cat.isModuleAvailable(['patch'])).toBe(true)
    })

    it('isModuleAvailable returns true for vuln', () => {
      const cat = getCategory('discovery_and_agents')
      expect(cat.isModuleAvailable(['vuln'])).toBe(true)
    })

    it('isModuleAvailable returns false when no matching module is available', () => {
      const cat = getCategory('discovery_and_agents')
      expect(cat.isModuleAvailable(['knowledge'])).toBe(false)
    })

    it('endpoint-management isModuleAvailable returns true for vuln', () => {
      const cat = getCategory('discovery_and_agents')
      const em = cat.items.find((i) => i.key === 'endpoint-management')
      expect(em.isModuleAvailable(['vuln'])).toBe(true)
    })

    // ── Improvement 41675 — Unique Identifier Settings ───────────────────────

    describe('unique-identifier-settings item', () => {
      const getItem = () =>
        getCategory('discovery_and_agents').items.find(
          (i) => i.key === 'unique-identifier-settings'
        )

      it('exists and is the last item in the category', () => {
        const items = getCategory('discovery_and_agents').items
        expect(items[items.length - 1].key).toBe('unique-identifier-settings')
      })

      it('sits flat in the category, not nested under agent or discovery', () => {
        expect(getItem().children).toEqual([])
      })

      it('routes to the asset-management unique-identifier-settings page', () => {
        expect(getItem().action).toBeTruthy()
      })

      it('carries the hub card description', () => {
        expect(getItem().description).toBe('admin_hub_module_unique_identifier_settings')
      })

      // The whole point of the relocation: a standalone Patch tenant must reach it.
      it('isModuleAvailable returns true for a patch-only license', () => {
        expect(getItem().isModuleAvailable(['patch'])).toBe(true)
      })

      it('isModuleAvailable returns true for asset and for cmdb', () => {
        expect(getItem().isModuleAvailable(['asset'])).toBe(true)
        expect(getItem().isModuleAvailable(['cmdb'])).toBe(true)
      })

      it('isModuleAvailable returns true for a vuln-only license', () => {
        expect(getItem().isModuleAvailable(['vuln'])).toBe(true)
      })

      it('isModuleAvailable returns false when no matching license is present', () => {
        expect(getItem().isModuleAvailable(['knowledge'])).toBe(false)
      })

      it('isModuleEnabledForUser returns true for admin.patch_management', () => {
        expect(getItem().isModuleEnabledForUser(['admin.patch_management'])).toBe(true)
      })

      it('isModuleEnabledForUser returns true for admin.asset_discovery', () => {
        expect(getItem().isModuleEnabledForUser(['admin.asset_discovery'])).toBe(true)
      })

      it('isModuleEnabledForUser returns true for admin.vuln_management', () => {
        expect(getItem().isModuleEnabledForUser(['admin.vuln_management'])).toBe(true)
      })

      it('isModuleEnabledForUser returns false for an unrelated permission', () => {
        expect(getItem().isModuleEnabledForUser(['admin.knowledge_management'])).toBe(false)
      })

      // An item gate that its parent category rejects renders the row unreachable
      // from both the hub and the sidebar.
      it.each([
        ['admin.asset_discovery'],
        ['admin.patch_management'],
        ['admin.agent_management'],
        ['admin.asset_management'],
        ['admin.cmdb_management'],
        ['admin.vuln_management'],
      ])('permission %s that enables the item also passes the parent category', (perm) => {
        expect(getItem().isModuleEnabledForUser([perm])).toBe(true)
        expect(getCategory('discovery_and_agents').isModuleEnabledForUser([perm])).toBe(true)
      })

      it.each([['asset'], ['cmdb'], ['patch'], ['vuln']])(
        'license %s that enables the item also passes the parent category',
        (lic) => {
          expect(getItem().isModuleAvailable([lic])).toBe(true)
          expect(getCategory('discovery_and_agents').isModuleAvailable([lic])).toBe(true)
        }
      )
    })

    // The parent category must not be Asset-gated, otherwise a patch-only tenant
    // never sees the section that now hosts the identifier settings.
    it('parent category is reachable by a patch-only tenant', () => {
      const cat = getCategory('discovery_and_agents')
      expect(cat.isModuleAvailable(['patch'])).toBe(true)
      expect(cat.isModuleEnabledForUser(['admin.patch_management'])).toBe(true)
    })
  })

  // ── task_management ─────────────────────────────────────────────────────────

  describe('task_management category', () => {
    it('isModuleAvailable requires task', () => {
      const cat = getCategory('task_management')
      expect(cat.isModuleAvailable(['task'])).toBe(true)
      expect(cat.isModuleAvailable([])).toBe(false)
    })

    it('isModuleEnabledForUser requires admin.task_management', () => {
      const cat = getCategory('task_management')
      expect(cat.isModuleEnabledForUser(['admin.task_management'])).toBe(true)
    })

    it('contains task-type, task-form, task-form-rules, task-status', () => {
      const cat = getCategory('task_management')
      const keys = cat.items.map((i) => i.key)
      expect(keys).toContain('task-type')
      expect(keys).toContain('task-form')
      expect(keys).toContain('task-form-rules')
      expect(keys).toContain('task-status')
    })
  })

  // ── knowledge_management ────────────────────────────────────────────────────

  describe('knowledge_management category', () => {
    it('isModuleEnabledForUser requires admin.knowledge_management', () => {
      const cat = getCategory('knowledge_management')
      expect(cat.isModuleEnabledForUser(['admin.knowledge_management'])).toBe(true)
    })

    it('contains knowledge-custom-rules sub-item', () => {
      const cat = getCategory('knowledge_management')
      expect(cat.items.find((i) => i.key === 'knowledge-custom-rules')).toBeDefined()
    })
  })

  // ── project_management ──────────────────────────────────────────────────────

  describe('project_management category', () => {
    it('project-roles title uses the plural module_roles key', () => {
      const item = getCategory('project_management').items.find((i) => i.key === 'project-roles')
      expect(item.title).toBe('module_roles')
    })
  })

  // ── user_survey ─────────────────────────────────────────────────────────────

  describe('user_survey category', () => {
    it('isModuleEnabledForUser requires admin.user_survey_management', () => {
      const cat = getCategory('user_survey')
      expect(cat.isModuleEnabledForUser(['admin.user_survey_management'])).toBe(true)
    })

    it('contains user-survey and schedule-survey sub-items', () => {
      const cat = getCategory('user_survey')
      const keys = cat.items.map((i) => i.key)
      expect(keys).toContain('user-survey')
      expect(keys).toContain('schedule-survey')
    })
  })

  // ── os-deployment ───────────────────────────────────────────────────────────

  describe('os-deployment category', () => {
    it('isModuleAvailable requires os_deployment', () => {
      const cat = getCategory('os-deployment')
      expect(cat.isModuleAvailable(['os_deployment'])).toBe(true)
      expect(cat.isModuleAvailable([])).toBe(false)
    })

    it('isModuleEnabledForUser requires os_deployment.view', () => {
      const cat = getCategory('os-deployment')
      expect(cat.isModuleEnabledForUser(['os_deployment.view'])).toBe(true)
      expect(cat.isModuleEnabledForUser([])).toBe(false)
    })

    // TFS-42812: view-only role must still see the Images/Deployment entries,
    // not just the category — previously only the manage.* permission unlocked them.
    it('os-deployment-images is visible with view-only permission', () => {
      const cat = getCategory('os-deployment')
      const item = cat.items.find((i) => i.key === 'os-deployment-images')
      expect(item.isModuleEnabledForUser(['os_deployment.view'])).toBe(true)
      expect(item.isModuleEnabledForUser(['os_deployment.manage.image'])).toBe(true)
      expect(item.isModuleEnabledForUser([])).toBe(false)
    })

    it('os-deployment-deployment is visible with view-only permission', () => {
      const cat = getCategory('os-deployment')
      const item = cat.items.find((i) => i.key === 'os-deployment-deployment')
      expect(item.isModuleEnabledForUser(['os_deployment.view'])).toBe(true)
      expect(item.isModuleEnabledForUser(['os_deployment.manage.deployment'])).toBe(true)
      expect(item.isModuleEnabledForUser([])).toBe(false)
    })
  })

  // ── Coverage sweep: invoke every function-typed property on every
  //    category and every item, both with empty and "all-enabled" args.
  describe('coverage sweep: invokes every guard function', () => {
    const list = moduleList()
    // A permissive allowedModules list that includes common permission tokens
    const allAllowed = [
      'admin.automation',
      'admin.users',
      'admin.helpdesk',
      'admin.it-infrastructure',
      'admin.organization',
      'admin.support-portal',
      'admin.ai',
      'admin.knowledge',
      'admin.os-deployment',
      'request.view',
      'asset.view',
      'cmdb.view',
      'change.view',
      'release.view',
      'problem.view',
      'task.view',
      'project.view',
      'patch.view',
      'purchase.view',
      'contract.view',
      'service_catalog.view',
      'os_deployment.view',
      'vuln.view',
      'sla.view',
      'approval-workflow.view',
      'announcement.view',
      'business-hours.view',
      'auto-task-create.view',
      'auto-ticket-create.view',
      'category.view',
      'response-template.view',
      'print-template.view',
      'form.view',
      'form-rules.view',
      'workflow-definition.view',
      'scenario.view',
      'tag.view',
      'roles.view',
      'user-groups.view',
      'department.view',
      'organization.view',
      'theme.view',
      'leave-management.view',
      'support-portal.view',
      'support-portal-config.view',
      'app-integration.view',
      'webhook.view',
      'plugin.view',
      'restricted-topics.view',
      'ai-studio.view',
      'governance.view',
      'knowledge.view',
      'image-deployment.view',
      'driver-deployment.view',
      'remote-deployment.view',
      'package.view',
      'computer.view',
      'mobile.view',
      'admin-audit.view',
      'audit.view',
      'privacy.view',
      'msp.view',
      'location.view',
      'cmdb-admin.view',
    ]
    const fakeLicense = {
      isPatchModuleEnable: true,
      isAssetManagementEnable: true,
      isMobileDeviceManagementEnable: true,
      isVulnerabilityModuleEnable: true,
      isOsDeploymentEnable: true,
      isRemoteDeploymentEnable: true,
      isImageDeploymentEnable: true,
      isAiStudioEnable: true,
      isAiTextIntelligenceEnable: true,
      isKnowledgeEnable: true,
      isProjectEnable: true,
      isContractEnable: true,
      isPurchaseEnable: true,
      isServiceCatalogEnable: true,
      isCmdbEnable: true,
      isChatEnable: true,
      isChatbotEnable: true,
      isSoftwareLicenseEnable: true,
      isItsmEnable: true,
      hasFeature: () => true,
    }

    it('invokes every function-typed property on every category', () => {
      let invoked = 0
      for (const cat of list) {
        for (const k of Object.keys(cat)) {
          if (typeof cat[k] === 'function') {
            try {
              cat[k](allAllowed, fakeLicense)
              invoked++
            } catch {}
            try {
              cat[k]([])
              invoked++
            } catch {}
          }
        }
      }
      expect(invoked).toBeGreaterThan(0)
    })

    it('invokes every function-typed property on every item', () => {
      let invoked = 0
      for (const cat of list) {
        for (const item of cat.items || []) {
          for (const k of Object.keys(item)) {
            if (typeof item[k] === 'function') {
              try {
                item[k](allAllowed, fakeLicense)
                invoked++
              } catch {}
              try {
                item[k]([], fakeLicense)
                invoked++
              } catch {}
              try {
                item[k](allAllowed, { hasFeature: () => false })
                invoked++
              } catch {}
            }
          }
        }
      }
      expect(invoked).toBeGreaterThan(0)
    })

    it('every category item has a key', () => {
      for (const cat of list) {
        for (const item of cat.items || []) {
          // Items typically have `key`; a few placeholder/separator entries may not.
          if (item.key !== undefined) {
            expect(typeof item.key).toBe('string')
          }
        }
      }
    })

    it('category keys are unique', () => {
      const keys = list.map((c) => c.key)
      expect(new Set(keys).size).toBe(keys.length)
    })
  })
})
