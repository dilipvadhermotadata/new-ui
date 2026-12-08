/**
 * Test type: Unit (route config)
 * Covers: route definitions, names, paths, meta, breadcrumbKey, and titleFn for all child routes
 */
import { describe, it, expect, vi } from 'vitest'

vi.mock('../views/main.vue', () => ({ default: { name: 'ItInfraMain', template: '<div />' } }))
vi.mock('../views/ldap-configurations-list.vue', () => ({
  default: { name: 'LdapConfigurationsList', template: '<div />' },
}))
vi.mock('../views/sso-config/sso-configuration.vue', () => ({
  default: { name: 'SsoConfiguration', template: '<div />' },
}))
vi.mock('../views/scim-provisioning-list.vue', () => ({
  default: { name: 'ScimProvisioningList', template: '<div />' },
}))
vi.mock('../views/custom-sso-config/custom-sso-configuration.vue', () => ({
  default: { name: 'CustomSsoConfiguration', template: '<div />' },
}))
vi.mock('../views/email-server-config.vue', () => ({
  default: { name: 'EmailServerConfig', template: '<div />' },
}))
vi.mock('../components/outgoing-email-config-create.vue', () => ({
  default: { name: 'OutgoingEmailConfigCreate', template: '<div />' },
}))
vi.mock('../components/outgoing-email-config-edit.vue', () => ({
  default: { name: 'OutgoingEmailConfigEdit', template: '<div />' },
}))
vi.mock('../components/incoming-email-config-create.vue', () => ({
  default: { name: 'IncomingEmailConfigCreate', template: '<div />' },
}))
vi.mock('../components/incoming-email-config-edit.vue', () => ({
  default: { name: 'IncomingEmailConfigEdit', template: '<div />' },
}))
vi.mock('../views/support-portal.vue', () => ({
  default: { name: 'SupportPortal', template: '<div />' },
}))
vi.mock('../views/chat.vue', () => ({ default: { name: 'Chat', template: '<div />' } }))
vi.mock('../views/ai-bot/ai-bot.vue', () => ({ default: { name: 'AiBot', template: '<div />' } }))
vi.mock('../views/ai-bot/chat-flow/detail/detail.vue', () => ({
  default: { name: 'AiBotChatFlowDetail', template: '<div />' },
}))
vi.mock('../views/messaging-app.vue', () => ({
  default: { name: 'MessagingApp', template: '<div />' },
}))

import routes from '@modules/it-infrastructure/it-infrastructure-routes'

const t = (k) => k
const tc = (k) => k

describe('IT Infrastructure Routes', () => {
  const parentRoute = routes[0]
  const children = parentRoute.children

  // ── Structure ──────────────────────────────────────────────────────────────

  it('exports an array with one parent route', () => {
    expect(Array.isArray(routes)).toBe(true)
    expect(routes).toHaveLength(1)
  })

  it('parent route has correct path', () => {
    expect(parentRoute.path).toBe('support-channels')
  })

  it('parent route has moduleName in meta', () => {
    expect(parentRoute.meta.moduleName).toBe('it-infrastructure')
  })

  it('parent route has nonLinked set to true', () => {
    expect(parentRoute.meta.nonLinked).toBe(true)
  })

  it('parent route has a breadcrumbKey function', () => {
    expect(typeof parentRoute.meta.breadcrumbKey).toBe('function')
  })

  it('parent route has a lazy-loaded component', () => {
    expect(typeof parentRoute.component).toBe('function')
  })

  it('defines more than 10 child routes', () => {
    expect(children.length).toBeGreaterThan(10)
  })

  it('all named child routes use the admin.it-infrastructure prefix', () => {
    const namedChildren = children.filter((r) => r.name)
    expect(namedChildren.every((r) => r.name.startsWith('admin.it-infrastructure'))).toBe(true)
  })

  it('contains all expected core child route names', () => {
    const names = children.map((r) => r.name)
    expect(names).toEqual(
      expect.arrayContaining([
        'admin.it-infrastructure',
        'admin.it-infrastructure.ldap-configurations',
        'admin.it-infrastructure.sso-configuration',
        'admin.it-infrastructure.scim-provisioning',
        'admin.it-infrastructure.custom-sso-configuration',
        'admin.it-infrastructure.email-server-config',
        'admin.it-infrastructure.outgoing-email-config-create',
        'admin.it-infrastructure.outgoing-email-config-edit',
        'admin.it-infrastructure.incoming-email-config-create',
        'admin.it-infrastructure.incoming-email-config-edit',
        'admin.it-infrastructure.support-portal',
        'admin.it-infrastructure.chat',
        'admin.it-infrastructure.ai-bot',
        'admin.it-infrastructure.aibot-chatflow-view',
        'admin.it-infrastructure.messaging-app',
      ])
    )
  })

  it('all child route names are unique', () => {
    const names = children.map((r) => r.name)
    expect(new Set(names).size).toBe(names.length)
  })

  it('default child route (path="") redirects to ldap-configurations', () => {
    const defaultChild = children.find((r) => r.path === '')
    expect(defaultChild.redirect).toEqual({
      name: 'admin.it-infrastructure.ldap-configurations',
    })
  })

  it('ai-bot/chat-flow/:id route has dynamic :id segment', () => {
    const chatFlowDetail = children.find(
      (r) => r.name === 'admin.it-infrastructure.aibot-chatflow-view'
    )
    expect(chatFlowDetail.path).toBe('ai-bot/chat-flow/:id')
  })

  it('outgoing-email-config-edit has dynamic :id segment', () => {
    const route = children.find(
      (r) => r.name === 'admin.it-infrastructure.outgoing-email-config-edit'
    )
    expect(route.path).toContain(':id')
  })

  it('incoming-email-config-edit has dynamic :id segment', () => {
    const route = children.find(
      (r) => r.name === 'admin.it-infrastructure.incoming-email-config-edit'
    )
    expect(route.path).toContain(':id')
  })

  it('all child routes have lazy-loaded or undefined component (not a string)', () => {
    children.forEach((r) => {
      if (r.component !== undefined) {
        expect(typeof r.component).toBe('function')
      }
    })
  })

  // ── breadcrumbKey ──────────────────────────────────────────────────────────

  describe('breadcrumbKey', () => {
    const fn = parentRoute.meta.breadcrumbKey

    it('returns "user" for ldap route name', () => {
      expect(fn({ name: 'admin.it-infrastructure.ldap-configurations' }, t, tc)).toBe('user')
    })

    it('returns "user" for sso route name', () => {
      expect(fn({ name: 'admin.it-infrastructure.sso-configuration' }, t, tc)).toBe('user')
    })

    it('returns "user" for scim route name', () => {
      expect(fn({ name: 'admin.it-infrastructure.scim-provisioning' }, t, tc)).toBe('user')
    })

    it('returns "user" for custom-sso route (contains "sso")', () => {
      expect(fn({ name: 'admin.it-infrastructure.custom-sso-configuration' }, t, tc)).toBe('user')
    })

    it('returns "support_channel" for email route', () => {
      expect(fn({ name: 'admin.it-infrastructure.email-server-config' }, t, tc)).toBe(
        'support_channel'
      )
    })

    it('returns "support_channel" for chat route', () => {
      expect(fn({ name: 'admin.it-infrastructure.chat' }, t, tc)).toBe('support_channel')
    })

    it('returns "support_channel" for ai-bot route', () => {
      expect(fn({ name: 'admin.it-infrastructure.ai-bot' }, t, tc)).toBe('support_channel')
    })

    it('returns "support_channel" for support-portal route', () => {
      expect(fn({ name: 'admin.it-infrastructure.support-portal' }, t, tc)).toBe('support_channel')
    })

    it('returns "support_channel" for messaging-app route', () => {
      expect(fn({ name: 'admin.it-infrastructure.messaging-app' }, t, tc)).toBe('support_channel')
    })
  })

  // ── titleFn ────────────────────────────────────────────────────────────────

  describe('titleFn for ldap-configurations', () => {
    it('returns string containing ldap_configurations', () => {
      const child = children.find((c) => c.path === 'ldap-configurations')
      expect(child.meta.titleFn(null, t, tc)).toContain('ldap_configurations')
    })
  })

  describe('titleFn for sso-configuration', () => {
    it('returns sso_configuration', () => {
      const child = children.find((c) => c.path === 'sso-configuration')
      expect(child.meta.titleFn(null, t, tc)).toBe('sso_configuration')
    })
  })

  describe('titleFn for scim-provisioning', () => {
    it('returns scim_provisioning', () => {
      const child = children.find((c) => c.path === 'scim-provisioning')
      expect(child.meta.titleFn(null, t, tc)).toBe('scim_provisioning')
    })
  })

  describe('titleFn for custom-sso-configuration', () => {
    it('returns custom_sso_configuration', () => {
      const child = children.find((c) => c.path === 'custom-sso-configuration')
      expect(child.meta.titleFn(null, t, tc)).toBe('custom_sso_configuration')
    })
  })

  describe('titleFn for emails', () => {
    it('calls pluralTranslator with email_plural and 2', () => {
      const child = children.find((c) => c.path === 'emails')
      const tcSpy = vi.fn((k) => k)
      const result = child.meta.titleFn(null, t, tcSpy)
      expect(tcSpy).toHaveBeenCalledWith('email_plural', 2)
      expect(result).toContain('email_plural')
    })
  })

  describe('titleFn for support-portal', () => {
    it('returns support_portal', () => {
      const child = children.find((c) => c.path === 'support-portal')
      expect(child.meta.titleFn(null, t, tc)).toBe('support_portal')
    })
  })

  describe('titleFn for chat', () => {
    it('returns chat', () => {
      const child = children.find((c) => c.path === 'chat')
      expect(child.meta.titleFn(null, t, tc)).toBe('chat')
    })
  })

  describe('titleFn for ai-bot', () => {
    it('returns ai_bot', () => {
      const child = children.find((c) => c.path === 'ai-bot')
      expect(child.meta.titleFn(null, t, tc)).toBe('ai_bot')
    })
  })

  describe('titleFn for messaging-app', () => {
    it('returns messaging_app', () => {
      const child = children.find((c) => c.path === 'messaging-app')
      expect(child.meta.titleFn(null, t, tc)).toBe('messaging_app')
    })
  })

  describe('routes with no titleFn', () => {
    it('default redirect route has empty meta', () => {
      const defaultChild = children.find((r) => r.path === '')
      expect(defaultChild.meta).toBeDefined()
      expect(defaultChild.meta.titleFn).toBeUndefined()
    })

    it('outgoing-email-config-create has no titleFn', () => {
      const route = children.find((r) => r.path === 'outgoing-email-config-create')
      expect(route.meta.titleFn).toBeUndefined()
    })

    it('outgoing-email-config-edit has no titleFn', () => {
      const route = children.find((r) => r.path.startsWith('outgoing-email-config-edit'))
      expect(route.meta.titleFn).toBeUndefined()
    })

    it('incoming-email-config-create has no titleFn', () => {
      const route = children.find((r) => r.path === 'incoming-email-config-create')
      expect(route.meta.titleFn).toBeUndefined()
    })

    it('incoming-email-config-edit has no titleFn', () => {
      const route = children.find((r) => r.path.startsWith('incoming-email-config-edit'))
      expect(route.meta.titleFn).toBeUndefined()
    })

    it('ai-bot/chat-flow/:id has no titleFn', () => {
      const route = children.find((r) => r.path === 'ai-bot/chat-flow/:id')
      expect(route.meta.titleFn).toBeUndefined()
    })
  })

  describe('lazy component loaders', () => {
    const expected = {
      '': 'ItInfraMain',
      'ldap-configurations': 'LdapConfigurationsList',
      'sso-configuration': 'SsoConfiguration',
      'scim-provisioning': 'ScimProvisioningList',
      'custom-sso-configuration': 'CustomSsoConfiguration',
      emails: 'EmailServerConfig',
      'outgoing-email-config-create': 'OutgoingEmailConfigCreate',
      'outgoing-email-config-edit/:id': 'OutgoingEmailConfigEdit',
      'incoming-email-config-create': 'IncomingEmailConfigCreate',
      'incoming-email-config-edit/:id': 'IncomingEmailConfigEdit',
      'support-portal': 'SupportPortal',
      chat: 'Chat',
      'ai-bot': 'AiBot',
      'ai-bot/chat-flow/:id': 'AiBotChatFlowDetail',
      'messaging-app': 'MessagingApp',
    }

    it('resolves the parent layout component', async () => {
      const mod = await parentRoute.component()
      expect(mod.default.name).toBe(expected[''])
    })

    it.each(Object.entries(expected).filter(([path]) => path))(
      'child %s resolves to %s',
      async (path, name) => {
        const route = children.find((r) => r.path === path)
        const mod = await route.component()
        expect(mod.default.name).toBe(name)
      }
    )
  })
})
