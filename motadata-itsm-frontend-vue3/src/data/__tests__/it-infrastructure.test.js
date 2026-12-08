import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((val) => `enc_${val}`),
  getDecryptedPassword: vi.fn((val) => (val ? val.replace('enc_', '') : val)),
}))
vi.mock('@data/value-type', () => ({
  transformValueType: vi.fn((v) => ({ valueType: 'string', value: 'val' })),
  transformValueTypeForServer: vi.fn((type, val) => ({ value: { type, val } })),
}))
vi.mock('@data/attachment', () => ({
  transformAttachment: vi.fn((a) => ({ ...a, transformed: true })),
  transformAttachmentForServer: vi.fn((a) => ({ ...a, forServer: true })),
}))
vi.mock('@data/qualification', () => ({
  transformAvailableQualification: vi.fn((q) => ({ ...q, transformed: true })),
  transformQualificationForServer: vi.fn((q) => ({ serverQual: true })),
  transformQualification: vi.fn((q) => ({ clientQual: true })),
}))
vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))
vi.mock('@constants', () => ({
  default: { REQUEST: 'request' },
}))

vi.mock('@data/action', () => ({
  transformAction: vi.fn((a) => ({ ...a, transformedAction: true })),
  transformActionForServer: vi.fn((a) => ({ ...a, serverAction: true })),
}))

import {
  transformQuestions,
  transformQuestionsForServer,
  transformSupportData,
  transformIncomingEmailConfigForServer,
  transformIncomingEmailConfig,
  defaultIncomingEmailConfig,
  defaultOutgoingEmailConfig,
  transformOutgoingEmailConfig,
  transformEmailConfigForServer,
  transformOutgoingEmailConfigForServer,
  transformSupportPortalConfig,
  transformSupportPortalConfigForServer,
  transformChatConfig,
  transformChatConfigForServer,
  transformPreferences,
  transformPreferencesForServer,
  transformOutfoingEmailRuleConfig,
  transformEmailRules,
  transformOutfoingEmailRuleConfigForServer,
  transformEmailRulesForServer,
  transformIncomingEmailRuleConfig,
  transformIncomingEmailRules,
  transformIncomingEmailRuleConfigForServer,
  transformIncomingEmailRulesForServer,
} from '@data/it-infrastructure'

describe('it-infrastructure.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('transformQuestions', () => {
    it('transforms question data', () => {
      const result = transformQuestions({
        id: 1,
        question: 'How are you?',
        updatebleOob: true,
        deleteableOob: false,
      })
      expect(result.id).toBe(1)
      expect(result.key).toBe('How are you?')
      expect(result.text).toBe('How are you?')
      expect(result.canEdit).toBe(true)
      expect(result.canDelete).toBe(false)
    })
  })

  describe('transformQuestionsForServer', () => {
    it('transforms question for server', () => {
      const result = transformQuestionsForServer({ name: 'How are you?' })
      expect(result.question).toBe('How are you?')
    })
  })

  describe('transformSupportData', () => {
    it('transforms support data with qualifications', () => {
      const result = transformSupportData({
        qualifications: [{ key: 'q1' }],
      })
      expect(result.qualifications).toHaveLength(1)
      expect(result.qualifications[0].transformed).toBe(true)
    })

    it('handles empty qualifications', () => {
      const result = transformSupportData({})
      expect(result.qualifications).toEqual([])
    })
  })

  describe('transformIncomingEmailConfig', () => {
    it('transforms incoming email config', () => {
      const result = transformIncomingEmailConfig({
        id: 1,
        name: 'Config',
        server: 'mail.test.com',
        port: 993,
        protocol: 'imap',
        securityType: 'ssl',
        email: 'test@test.com',
        password: 'pass',
        replyToEmail: 'reply@test.com',
        senderName: 'Test',
        disabled: false,
        asssignGroupId: 10,
        isPrimary: true,
        enableOutgoingMail: true,
        outMailConfigID: 5,
        companyId: 1,
        categoryId: 2,
        emailAuthType: 'basic_auth',
        emailProvider: 'other',
        proxyConfigId: 3,
      })
      expect(result.id).toBe(1)
      expect(result.enabled).toBe(true)
      expect(result.technicianGroups).toBe(10)
      expect(result.primary).toBe(true)
    })

    it('decrypts oauth credentials', () => {
      const result = transformIncomingEmailConfig({
        id: 1,
        emailAuthType: 'oauth',
        clientId: 'enc_cid',
        clientSecret: 'enc_csecret',
        authUrl: 'https://auth',
        tokenUrl: 'https://token',
        scope: 'read',
      })
      expect(result.clientId).toBe('cid')
      expect(result.clientSecret).toBe('csecret')
    })
  })

  describe('transformIncomingEmailConfigForServer', () => {
    it('transforms basic auth config for server', () => {
      const result = transformIncomingEmailConfigForServer({
        name: 'Config',
        server: 'mail.test.com',
        protocol: 'imap',
        password: 'pass',
        replyToEmail: 'reply@test.com',
        senderName: 'Test',
        enabled: true,
        technicianGroups: 10,
        primary: true,
        email: 'test@test.com',
        enableOutgoingMail: false,
        companyId: 1,
        categoryId: 2,
        emailAuthType: 'basic_auth',
        emailProvider: 'other',
        port: 993,
        securityType: 'ssl',
        userName: 'user',
      })
      expect(result.disabled).toBe(false)
      expect(result.asssignGroupId).toBe(10)
      expect(result.isPrimary).toBe(true)
      expect(result.port).toBe(993)
    })

    it('encrypts oauth credentials for server', () => {
      const result = transformIncomingEmailConfigForServer({
        name: 'Config',
        emailAuthType: 'oauth',
        emailProvider: 'microsoft',
        protocol: 'imap',
        clientId: 'cid',
        clientSecret: 'csecret',
        authUrl: 'https://auth',
        tokenUrl: 'https://token',
        scope: 'read',
        code: 'auth-code',
        port: 993,
        securityType: 'ssl',
        enabled: true,
      })
      expect(result.clientId).toBe('enc_cid')
      expect(result.clientSecret).toBe('enc_csecret')
      expect(result.code).toBe('auth-code')
    })

    it('skips port/securityType for mapi protocol', () => {
      const result = transformIncomingEmailConfigForServer({
        name: 'Config',
        protocol: 'mapi',
        emailAuthType: 'basic_auth',
        emailProvider: 'other',
        enabled: true,
        port: 993,
        securityType: 'ssl',
      })
      expect(result.port).toBeUndefined()
      expect(result.securityType).toBeUndefined()
    })
  })

  describe('emailToTicketBehaviour round-trip', () => {
    it('maps the field from server and back unchanged', () => {
      const fromServer = transformIncomingEmailConfig({ emailToTicketBehaviour: 'replies_only' })
      expect(fromServer.emailToTicketBehaviour).toBe('replies_only')
      expect(transformIncomingEmailConfigForServer(fromServer).emailToTicketBehaviour).toBe(
        'replies_only'
      )
    })
  })

  describe('defaultIncomingEmailConfig', () => {
    it('has correct defaults', () => {
      expect(defaultIncomingEmailConfig.enabled).toBe(true)
      expect(defaultIncomingEmailConfig.emailToTicketBehaviour).toBe('ticket_creation_and_replies')
      expect(defaultIncomingEmailConfig.emailAuthType).toBe('basic_auth')
      expect(defaultIncomingEmailConfig.emailFilter).not.toHaveProperty('filterType')
      expect(Object.keys(defaultIncomingEmailConfig.emailFilter)).toEqual([
        'allowEmails',
        'allowDomains',
        'ignoreEmails',
        'ignoreDomains',
        'ignoreKeywords',
      ])
    })
  })

  describe('defaultOutgoingEmailConfig', () => {
    it('has correct defaults', () => {
      expect(defaultOutgoingEmailConfig.enabled).toBe(true)
      expect(defaultOutgoingEmailConfig.emailAuthType).toBe('basic_auth')
      expect(defaultOutgoingEmailConfig.mapiConnectType).toBe('graph')
    })
  })

  describe('transformOutgoingEmailConfig', () => {
    it('transforms outgoing email config', () => {
      const result = transformOutgoingEmailConfig({
        id: 1,
        name: 'Out',
        server: 'smtp.test.com',
        protocol: 'smtp',
        port: 587,
        securityType: 'tls',
        email: 'out@test.com',
        userName: 'user',
        password: 'pass',
        replyToEmail: 'reply@test.com',
        senderName: 'Test',
        disabled: false,
        isDefault: true,
        authenticationNeeded: true,
        emailAuthType: 'basic_auth',
        emailProvider: 'other',
        proxyConfigId: 3,
      })
      expect(result.enabled).toBe(true)
      expect(result.primary).toBe(true)
    })

    it('passes through mapiConnectType', () => {
      const result = transformOutgoingEmailConfig({
        id: 1,
        protocol: 'mapi',
        mapiConnectType: 'ews',
      })
      expect(result.mapiConnectType).toBe('ews')
    })
  })

  describe('transformEmailConfigForServer', () => {
    it('transforms email config for server', () => {
      const result = transformEmailConfigForServer({
        server: 'smtp.test.com',
        protocol: 'smtp',
        password: 'pass',
        replyToEmail: 'reply@test.com',
        enabled: true,
        authenticationNeeded: true,
        email: 'out@test.com',
        userName: 'user',
        emailAuthType: 'basic_auth',
        port: 587,
        securityType: 'tls',
        senderName: 'Test',
      })
      expect(result.disabled).toBe(false)
      expect(result.port).toBe(587)
    })

    it('handles empty password', () => {
      const result = transformEmailConfigForServer({
        protocol: 'smtp',
        emailAuthType: 'basic_auth',
        enabled: true,
        port: 587,
        securityType: 'tls',
        senderName: 'Test',
      })
      expect(result.password).toBe('')
    })
  })

  describe('transformOutgoingEmailConfigForServer', () => {
    it('transforms outgoing email config for server', () => {
      const result = transformOutgoingEmailConfigForServer({
        name: 'Out',
        server: 'smtp.test.com',
        protocol: 'smtp',
        enabled: true,
        email: 'out@test.com',
        password: 'pass',
        replyToEmail: 'reply@test.com',
        authenticationNeeded: true,
        primary: true,
        userName: 'user',
        emailAuthType: 'basic_auth',
        emailProvider: 'other',
        port: 587,
        securityType: 'tls',
        senderName: 'Test',
      })
      expect(result.disabled).toBe(false)
      expect(result.isDefault).toBe(true)
    })

    it('includes mapiConnectType and omits port/securityType/senderName for mapi protocol', () => {
      const result = transformOutgoingEmailConfigForServer({
        name: 'Out',
        protocol: 'mapi',
        enabled: true,
        mapiConnectType: 'graph',
        port: 587,
        securityType: 'tls',
        senderName: 'Test',
      })
      expect(result.mapiConnectType).toBe('graph')
      expect(result.port).toBeUndefined()
      expect(result.securityType).toBeUndefined()
      expect(result.senderName).toBeUndefined()
    })

    it('omits mapiConnectType for non-mapi protocol', () => {
      const result = transformOutgoingEmailConfigForServer({
        name: 'Out',
        protocol: 'smtp',
        enabled: true,
        port: 587,
        securityType: 'tls',
        senderName: 'Test',
      })
      expect(result.mapiConnectType).toBeUndefined()
      expect(result.port).toBe(587)
    })
  })

  describe('transformSupportPortalConfig', () => {
    it('transforms support portal config', () => {
      const result = transformSupportPortalConfig({
        allowGuestToReportRequest: true,
        allowSelfRegistration: false,
        selfRegistrationType: 'manual',
        domainNames: ['test.com'],
        showRelatedKnowledge: true,
        allowToLinkAsset: true,
        showApprovalTab: false,
      })
      expect(result.allowGuestToReportRequest).toBe(true)
      expect(result.domains).toEqual(['test.com'])
      expect(result.allowRequesterToAccestTicketApprovalTab).toBe(false)
    })

    it('maps showSignatureTab → allowRequesterToAccestTicketSignatureTab', () => {
      expect(
        transformSupportPortalConfig({ showSignatureTab: true })
          .allowRequesterToAccestTicketSignatureTab
      ).toBe(true)
      expect(
        transformSupportPortalConfig({ showSignatureTab: false })
          .allowRequesterToAccestTicketSignatureTab
      ).toBe(false)
    })
  })

  describe('transformSupportPortalConfigForServer', () => {
    it('transforms support portal config for server', () => {
      const result = transformSupportPortalConfigForServer({
        allowGuestToReportRequest: true,
        domains: ['test.com'],
        allowRequesterToAccestTicketApprovalTab: false,
      })
      expect(result.domainNames).toEqual(['test.com'])
      expect(result.showApprovalTab).toBe(false)
    })

    it('maps allowRequesterToAccestTicketSignatureTab → showSignatureTab', () => {
      expect(
        transformSupportPortalConfigForServer({
          allowRequesterToAccestTicketSignatureTab: true,
        }).showSignatureTab
      ).toBe(true)
      expect(
        transformSupportPortalConfigForServer({
          allowRequesterToAccestTicketSignatureTab: false,
        }).showSignatureTab
      ).toBe(false)
    })
  })

  describe('transformChatConfig', () => {
    it('transforms chat config', () => {
      const result = transformChatConfig({
        id: 1,
        disabled: false,
        userIds: [1, 2],
        groupIds: [3],
        welcomeMessage: 'Hello',
        missedMessage: 'Missed',
        timeout: 30,
        collaborationSupport: true,
        displayFirstName: true,
        botSupport: true,
        greetingStoryId: 10,
        fallbackStoryId: 20,
        chatLogo: [{ id: 1, name: 'logo.png' }],
        chatFavicon: [],
        viewUserChatHistory: true,
      })
      expect(result.enabled).toBe(true)
      expect(result.userFirstNameOnly).toBe(true)
      expect(result.chatLogo).toHaveLength(1)
      expect(result.chatLogoSrc).toBe('/api/public/download/chat/logo')
    })

    it('handles empty chatLogo', () => {
      const result = transformChatConfig({
        id: 1,
        disabled: false,
        chatLogo: [],
        chatFavicon: [],
      })
      expect(result.chatLogoSrc).toBeUndefined()
    })
  })

  describe('transformChatConfigForServer', () => {
    it('transforms chat config for server', () => {
      const result = transformChatConfigForServer({
        id: 1,
        enabled: true,
        userIds: [1],
        groupIds: [2],
        welcomeMessage: 'Hello',
        missedMessage: 'Missed',
        timeout: 30,
        collaborationSupport: true,
        userFirstNameOnly: true,
        botSupport: true,
        greetingStoryId: 10,
        fallbackStoryId: 20,
        chatLogo: [{ id: 1 }],
        chatFavicon: [],
        viewUserChatHistory: true,
      })
      expect(result.disabled).toBe(false)
      expect(result.displayFirstName).toBe(true)
      expect(result.chatLogo).toHaveLength(1)
      expect(result.chatFavicon).toEqual([])
    })

    it('defaults storyIds to 0 when falsy', () => {
      const result = transformChatConfigForServer({
        id: 1,
        enabled: true,
        greetingStoryId: 0,
        fallbackStoryId: null,
        chatLogo: null,
        chatFavicon: null,
      })
      expect(result.greetingStoryId).toBe(0)
      expect(result.fallbackStoryId).toBe(0)
    })
  })

  describe('transformPreferences', () => {
    it('transforms preferences filtering by allowed keys', () => {
      const result = transformPreferences(
        {
          preferences: [
            { propertyKey: 'key1', valueRest: { type: 'string' } },
            { propertyKey: 'key2', valueRest: { type: 'boolean' } },
            { propertyKey: 'key3', valueRest: { type: 'number' } },
          ],
        },
        ['key1', 'key3']
      )
      expect(Object.keys(result)).toHaveLength(2)
      expect(result.key1).toBeDefined()
      expect(result.key3).toBeDefined()
      expect(result.key2).toBeUndefined()
    })
  })

  describe('transformPreferencesForServer', () => {
    it('transforms preference for server', () => {
      const result = transformPreferencesForServer({
        propertyKey: 'key1',
        valueType: 'string',
        value: 'val',
      })
      expect(result.preferences).toHaveLength(1)
      expect(result.preferences[0].propertyKey).toBe('key1')
    })
  })

  describe('transformEmailRules', () => {
    it('transforms email rules', () => {
      const result = transformEmailRules({
        disabled: false,
        ruleOrder: 1,
        targetMailSendConfigId: 5,
        targetModel: 'request',
        qualification: { groups: [], operators: [] },
      })
      expect(result.guid).toBe('mock-guid')
      expect(result.enabled).toBe(true)
      expect(result.ruleOrder).toBe(1)
    })

    it('handles disabled rule', () => {
      const result = transformEmailRules({
        disabled: true,
        ruleOrder: 1,
      })
      expect(result.enabled).toBe(false)
      expect(result.ruleOrder).toBe(1)
    })
  })

  describe('transformEmailRulesForServer', () => {
    it('transforms email rules for server', () => {
      const result = transformEmailRulesForServer({
        enabled: true,
        ruleOrder: 1,
        targetMailSendConfigId: 5,
        targetModel: 'request',
        qualifications: { groups: [] },
      })
      expect(result.disabled).toBe(false)
      expect(result.qualification).toEqual({ serverQual: true })
    })
  })

  describe('transformOutfoingEmailRuleConfig', () => {
    it('transforms outgoing email rule config with sorted rules', () => {
      const result = transformOutfoingEmailRuleConfig({
        outgoingMailRules: [
          { disabled: false, ruleOrder: 2, qualification: { groups: [], operators: [] } },
          { disabled: true, ruleOrder: 1, qualification: { groups: [], operators: [] } },
        ],
      })
      expect(result.outgoingMailRules).toHaveLength(2)
      expect(result.outgoingMailRules[0].ruleOrder).toBe(1)
    })
  })

  describe('transformOutfoingEmailRuleConfigForServer', () => {
    it('transforms outgoing email rule config for server', () => {
      const result = transformOutfoingEmailRuleConfigForServer({
        outgoingMailRules: [{ enabled: true, ruleOrder: 1, qualifications: { groups: [] } }],
      })
      expect(result.outgoingMailRules).toHaveLength(1)
    })
  })

  describe('transformIncomingEmailRuleConfig', () => {
    it('transforms and sorts incoming email rules', () => {
      const result = transformIncomingEmailRuleConfig({
        incomingEmailRules: [
          { disabled: false, ruleOrder: 2, qualification: { groups: [], operators: [] } },
          { disabled: true, ruleOrder: 1, qualification: { groups: [], operators: [] } },
        ],
      })
      expect(result.incomingEmailRules).toHaveLength(2)
      expect(result.incomingEmailRules[0].ruleOrder).toBe(1)
    })

    it('handles empty rules', () => {
      const result = transformIncomingEmailRuleConfig({})
      expect(result.incomingEmailRules).toEqual([])
    })
  })

  describe('transformIncomingEmailRules', () => {
    it('transforms incoming email rules with actions', () => {
      const result = transformIncomingEmailRules({
        disabled: false,
        ruleOrder: 1,
        ifActionSet: [{ action: 'set_value' }],
        qualification: { groups: [], operators: [] },
      })
      expect(result.guid).toBe('mock-guid')
      expect(result.enabled).toBe(true)
      expect(result.actions).toHaveLength(1)
      expect(result.actions[0].transformedAction).toBe(true)
    })

    it('handles empty ifActionSet', () => {
      const result = transformIncomingEmailRules({
        disabled: true,
        ruleOrder: 1,
        ifActionSet: [],
      })
      expect(result.actions).toEqual([])
    })
  })

  describe('transformIncomingEmailRuleConfigForServer', () => {
    it('transforms for server', () => {
      const result = transformIncomingEmailRuleConfigForServer({
        incomingEmailRules: [
          {
            enabled: true,
            ruleOrder: 1,
            actions: [{ action: 'set_value' }],
            qualifications: { groups: [] },
          },
        ],
      })
      expect(result.incomingEmailRules).toHaveLength(1)
    })
  })

  describe('transformIncomingEmailRulesForServer', () => {
    it('transforms rule for server', () => {
      const result = transformIncomingEmailRulesForServer({
        enabled: true,
        ruleOrder: 1,
        actions: [{ action: 'set_value' }],
        qualifications: { groups: [] },
      })
      expect(result.disabled).toBe(false)
      expect(result.ifActionSet).toHaveLength(1)
      expect(result.ifActionSet[0].serverAction).toBe(true)
    })
  })

  describe('transformIncomingEmailConfig - spam filter', () => {
    it('includes emailFilter allow/ignore sections when present', () => {
      const result = transformIncomingEmailConfig({
        id: 1,
        emailFilter: {
          ignoreKeywords: ['spam'],
          allowEmails: ['ok@test.com'],
          allowDomains: ['ok.com'],
          ignoreEmails: ['spam@test.com'],
          ignoreDomains: ['spam.com'],
        },
      })
      expect(result.emailFilter.allowEmails).toEqual(['ok@test.com'])
      expect(result.emailFilter.allowDomains).toEqual(['ok.com'])
      expect(result.emailFilter.ignoreEmails).toEqual(['spam@test.com'])
      expect(result.emailFilter.ignoreDomains).toEqual(['spam.com'])
      expect(result.emailFilter.ignoreKeywords).toEqual(['spam'])
      expect(result.emailFilter).not.toHaveProperty('filterType')
    })
  })

  describe('transformIncomingEmailConfigForServer - enableOutgoingMail', () => {
    it('includes outMailConfigID when enableOutgoingMail is true', () => {
      const result = transformIncomingEmailConfigForServer({
        name: 'Config',
        protocol: 'imap',
        emailAuthType: 'basic_auth',
        emailProvider: 'other',
        enabled: true,
        enableOutgoingMail: true,
        outMailConfigID: 42,
        port: 993,
        securityType: 'ssl',
      })
      expect(result.outMailConfigID).toBe(42)
    })

    it('includes emailFilter when present', () => {
      const result = transformIncomingEmailConfigForServer({
        name: 'Config',
        protocol: 'imap',
        emailAuthType: 'basic_auth',
        emailProvider: 'other',
        enabled: true,
        port: 993,
        securityType: 'ssl',
        emailFilter: {
          ignoreKeywords: ['junk'],
          allowEmails: [],
          allowDomains: [],
          ignoreEmails: ['bad@test.com'],
          ignoreDomains: [],
        },
      })
      expect(result.emailFilter.ignoreKeywords).toEqual(['junk'])
      expect(result.emailFilter.ignoreEmails).toEqual(['bad@test.com'])
      expect(result.emailFilter).not.toHaveProperty('filterType')
      expect(result.emailFilter).not.toHaveProperty('emails')
      expect(result.emailFilter).not.toHaveProperty('domains')
    })

    it('includes mapi properties for mapi protocol', () => {
      const result = transformIncomingEmailConfigForServer({
        name: 'Config',
        protocol: 'mapi',
        emailAuthType: 'basic_auth',
        emailProvider: 'other',
        enabled: true,
        mapiConnectType: 'graph',
      })
      expect(result.mapiConnectType).toBe('graph')
    })
  })

  describe('transformOutgoingEmailConfig - oauth', () => {
    it('decrypts oauth credentials', () => {
      const result = transformOutgoingEmailConfig({
        id: 1,
        emailAuthType: 'oauth',
        clientId: 'enc_cid',
        clientSecret: 'enc_csecret',
        authUrl: 'https://auth',
        tokenUrl: 'https://token',
        scope: 'read',
      })
      expect(result.clientId).toBe('cid')
      expect(result.clientSecret).toBe('csecret')
    })

    it('includes emailFilter allow/ignore sections and omits keywords', () => {
      const result = transformOutgoingEmailConfig({
        id: 1,
        emailAuthType: 'basic_auth',
        emailFilter: {
          allowEmails: ['ok@test.com'],
          allowDomains: [],
          ignoreEmails: [],
          ignoreDomains: ['spam.com'],
          ignoreKeywords: ['ignored-on-outgoing'],
        },
      })
      expect(result.emailFilter.allowEmails).toEqual(['ok@test.com'])
      expect(result.emailFilter.ignoreDomains).toEqual(['spam.com'])
      expect(result.emailFilter).not.toHaveProperty('ignoreKeywords')
      expect(result.emailFilter).not.toHaveProperty('filterType')
    })
  })

  describe('transformEmailConfigForServer - oauth', () => {
    it('encrypts oauth credentials', () => {
      const result = transformEmailConfigForServer({
        protocol: 'smtp',
        emailAuthType: 'oauth',
        enabled: true,
        port: 587,
        securityType: 'tls',
        senderName: 'Test',
        clientId: 'cid',
        clientSecret: 'csecret',
        authUrl: 'https://auth',
        tokenUrl: 'https://token',
        scope: 'read',
      })
      expect(result.clientId).toBe('enc_cid')
      expect(result.clientSecret).toBe('enc_csecret')
    })

    it('skips clientSecret for imap protocol', () => {
      const result = transformEmailConfigForServer({
        protocol: 'imap',
        emailAuthType: 'oauth',
        enabled: true,
        port: 993,
        securityType: 'ssl',
        senderName: 'Test',
        clientId: 'cid',
        clientSecret: 'csecret',
      })
      expect(result.clientId).toBe('enc_cid')
      expect(result.clientSecret).toBeUndefined()
    })

    it('handles mapi protocol', () => {
      const result = transformEmailConfigForServer({
        protocol: 'mapi',
        emailAuthType: 'basic_auth',
        enabled: true,
      })
      expect(result).not.toHaveProperty('port')
      expect(result).not.toHaveProperty('securityType')
      expect(result).not.toHaveProperty('senderName')
    })
  })

  describe('transformOutgoingEmailConfigForServer - oauth and emailFilter', () => {
    it('encrypts oauth credentials', () => {
      const result = transformOutgoingEmailConfigForServer({
        name: 'Out',
        protocol: 'smtp',
        emailAuthType: 'oauth',
        emailProvider: 'microsoft',
        enabled: true,
        clientId: 'cid',
        clientSecret: 'csecret',
        authUrl: 'https://auth',
        tokenUrl: 'https://token',
        scope: 'read',
        code: 'auth-code',
        port: 587,
        securityType: 'tls',
        senderName: 'Test',
      })
      expect(result.clientId).toBe('enc_cid')
      expect(result.code).toBe('auth-code')
    })

    it('includes emailFilter', () => {
      const result = transformOutgoingEmailConfigForServer({
        name: 'Out',
        protocol: 'smtp',
        emailAuthType: 'basic_auth',
        emailProvider: 'other',
        enabled: true,
        port: 587,
        securityType: 'tls',
        senderName: 'Test',
        emailFilter: {
          allowEmails: [],
          allowDomains: ['ok.com'],
          ignoreEmails: ['bad@test.com'],
          ignoreDomains: [],
        },
      })
      expect(result.emailFilter.allowDomains).toEqual(['ok.com'])
      expect(result.emailFilter.ignoreEmails).toEqual(['bad@test.com'])
      expect(result.emailFilter).not.toHaveProperty('filterType')
    })

    it('handles mapi protocol', () => {
      const result = transformOutgoingEmailConfigForServer({
        name: 'Out',
        protocol: 'mapi',
        emailAuthType: 'basic_auth',
        emailProvider: 'other',
        enabled: true,
      })
      expect(result).not.toHaveProperty('port')
      expect(result).not.toHaveProperty('senderName')
    })
  })

  describe('transformPreferences - additional edge cases', () => {
    it('returns empty map when no preferences match allowed keys', () => {
      const result = transformPreferences(
        {
          preferences: [{ propertyKey: 'key1', valueRest: { type: 'string' } }],
        },
        ['other_key']
      )
      expect(Object.keys(result)).toHaveLength(0)
    })

    it('handles empty preferences array', () => {
      const result = transformPreferences({ preferences: [] }, ['key1'])
      expect(Object.keys(result)).toHaveLength(0)
    })

    it('handles missing preferences property', () => {
      const result = transformPreferences({}, ['key1'])
      expect(Object.keys(result)).toHaveLength(0)
    })
  })

  describe('transformOutfoingEmailRuleConfig - edge cases', () => {
    it('handles empty rules array', () => {
      const result = transformOutfoingEmailRuleConfig({ outgoingMailRules: [] })
      expect(result.outgoingMailRules).toEqual([])
    })

    it('handles missing outgoingMailRules', () => {
      const result = transformOutfoingEmailRuleConfig({})
      expect(result.outgoingMailRules).toEqual([])
    })
  })

  describe('transformIncomingEmailRuleConfigForServer - edge cases', () => {
    it('handles empty incoming rules array', () => {
      const result = transformIncomingEmailRuleConfigForServer({ incomingEmailRules: [] })
      expect(result.incomingEmailRules).toEqual([])
    })
  })

  describe('transformIncomingEmailConfig - oauth with null credentials', () => {
    it('sets clientId and clientSecret to undefined when falsy', () => {
      const result = transformIncomingEmailConfig({
        emailAuthType: 'oauth',
        clientId: null,
        clientSecret: null,
      })
      expect(result.clientId).toBeUndefined()
      expect(result.clientSecret).toBeUndefined()
    })
  })

  describe('transformOutgoingEmailConfig - oauth with null credentials', () => {
    it('sets clientId and clientSecret to undefined when falsy', () => {
      const result = transformOutgoingEmailConfig({
        emailAuthType: 'oauth',
        clientId: null,
        clientSecret: null,
      })
      expect(result.clientId).toBeUndefined()
      expect(result.clientSecret).toBeUndefined()
    })
  })

  describe('transformIncomingEmailConfigForServer - oauth with null credentials', () => {
    it('sets clientId and clientSecret to undefined when falsy', () => {
      const result = transformIncomingEmailConfigForServer({
        emailAuthType: 'oauth',
        emailProvider: 'microsoft',
        protocol: 'imap',
        enabled: true,
        clientId: null,
        clientSecret: null,
        port: 993,
        securityType: 'ssl',
      })
      expect(result.clientId).toBeUndefined()
      expect(result.clientSecret).toBeUndefined()
    })

    it('includes code for non-other emailProvider even without oauth', () => {
      const result = transformIncomingEmailConfigForServer({
        emailAuthType: 'basic_auth',
        emailProvider: 'microsoft',
        protocol: 'imap',
        enabled: true,
        code: 'abc123',
        port: 993,
        securityType: 'ssl',
      })
      expect(result.code).toBe('abc123')
    })
  })

  describe('transformEmailConfigForServer - oauth with null credentials', () => {
    it('sets clientId to undefined when falsy', () => {
      const result = transformEmailConfigForServer({
        protocol: 'smtp',
        emailAuthType: 'oauth',
        enabled: true,
        port: 587,
        securityType: 'tls',
        senderName: 'Test',
        clientId: null,
      })
      expect(result.clientId).toBeUndefined()
    })
  })

  describe('transformSupportPortalConfig - additional fields', () => {
    it('maps mandateCommentToReopenRequest', () => {
      const result = transformSupportPortalConfig({
        mandateCommentToReopenRequest: true,
      })
      expect(result.mandateCommentToReopenRequest).toBe(true)
    })

    it('maps allowRequestDueBy', () => {
      const result = transformSupportPortalConfig({ allowRequestDueBy: false })
      expect(result.allowRequestDueBy).toBe(false)
    })
  })
})
