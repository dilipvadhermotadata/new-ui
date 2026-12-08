import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))
vi.mock('lodash/sortBy', () => ({
  default: vi.fn((arr, key) => [...(arr || [])].sort((a, b) => (a[key] || 0) - (b[key] || 0))),
}))
vi.mock('lodash/invert', () => ({
  default: vi.fn((obj) => {
    const result = {}
    Object.keys(obj).forEach((k) => { result[obj[k]] = k })
    return result
  }),
}))
vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((val) => `enc_${val}`),
  getDecryptedPassword: vi.fn((val) => (val ? val.replace('enc_', '') : val)),
}))
vi.mock('@data/qualification', () => ({
  transformQualificationForServer: vi.fn((q) => ({ serverQual: true })),
  transformQualification: vi.fn((q) => ({ clientQual: true })),
  transformQualificationWithDecisionQualForServer: vi.fn((q) => ({ serverDecisionQual: true })),
  transformQualificationWithDecisionQual: vi.fn((q) => ({ clientDecisionQual: true })),
}))

import {
  chatBrainType,
  brainTypeConstants,
  brainTypeMap,
  allowedMultipleChildBrains,
  disAllowedChildren,
  dropOnlyOnLast,
  transformBrainType,
  transformBrainTypeForServer,
  transformUserBrainType,
  transformBotBrainType,
  transformUtilityBrainType,
  transformUtilityBrainTypeForServer,
  transformBrain,
  transformBrainForServer,
  transformChatFlow,
  transformChatFlowForServer,
  transformSlackAppConfig,
  transformSlackAppConfigForServer,
  transformViberAppConfig,
  transformViberAppConfigForServer,
  transformTeamsAppConfig,
  transformTeamsAppConfigForServer,
  transformMessagingAppWhatsappConfig,
  transformMessagingAppWhatsappConfigForServer,
  transformWhatsappConfig,
  transformWhatsappConfigForServer,
  transformTelegramAppConfig,
  transformTelegramAppConfigForServer,
  transformGoogleChatAppConfig,
  transformGoogleChatAppConfigForServer,
  transformLineAppConfig,
  transformLineAppConfigForServer,
  transformMessengerAppConfig,
  transformMessengerAppConfigForServer,
  transformMessengerAppConfigSettings,
  transformVariable,
  transformVariableForServer,
  transformMessageOptions,
  transformMessage,
  transformMessageForServer,
} from '@data/ai-bot'

describe('ai-bot.js', () => {
  // =========================================================================
  // Constants
  // =========================================================================
  describe('chatBrainType', () => {
    it('has expected brain types', () => {
      expect(chatBrainType.USER_INPUT_TEXT).toBe('user_input_text')
      expect(chatBrainType.BOT_RESPONSE_TEXT).toBe('bot_response_text')
      expect(chatBrainType.BUTTON).toBe('button')
      expect(chatBrainType.TRANSFER_TO_TECHNICIAN).toBe('transfer_to_technician')
      expect(chatBrainType.MULTIFLOW).toBe('multiflow')
      expect(chatBrainType.CARD).toBe('card')
      expect(chatBrainType.IMAGE).toBe('image')
      expect(chatBrainType.REDIRECT_BOT_RESPONSE).toBe('redirect_bot_response')
      expect(chatBrainType.ACTION_UTILITY).toBe('action_utility')
      expect(chatBrainType.DECISION_UTILITY).toBe('decision_utility')
      expect(chatBrainType.ERROR_RESPONSE).toBe('error_response')
      expect(chatBrainType.SUCESS_RESPONSE).toBe('sucess_response')
    })
  })

  describe('brainTypeConstants', () => {
    it('has user types', () => {
      expect(brainTypeConstants.USER_TEXT).toBe('user_text')
      expect(brainTypeConstants.USER_DATE).toBe('user_date')
      expect(brainTypeConstants.USER_STATIC_CHOICE).toBe('user_static_choice')
      expect(brainTypeConstants.USER_REF_CHOICE).toBe('user_ref_choice')
    })

    it('has bot types', () => {
      expect(brainTypeConstants.BOT_TEXT).toBe('bot_text')
      expect(brainTypeConstants.BOT_BUTTON).toBe('bot_button')
      expect(brainTypeConstants.BOT_MULTIFLOW).toBe('bot_multiflow')
      expect(brainTypeConstants.BOT_CARD).toBe('bot_card')
      expect(brainTypeConstants.BOT_IMAGE).toBe('bot_image')
      expect(brainTypeConstants.BOT_REDIRECT).toBe('bot_redirect')
    })

    it('has utility types', () => {
      expect(brainTypeConstants.UTILITY_ACTION).toBe('utility_action')
      expect(brainTypeConstants.UTILITY_DECISION).toBe('utility_decision')
      expect(brainTypeConstants.UTILITY_CHAT_FLOW).toBe('utility_chat_flow')
      expect(brainTypeConstants.UTILITY_GOTO).toBe('utility_goto')
      expect(brainTypeConstants.PLUGIN_UTILITY).toBe('plugin_utility')
      expect(brainTypeConstants.SEARCH_UTILITY).toBe('search_utility')
      expect(brainTypeConstants.UTILITY_TRANSFER_TO_TECHNICIAN).toBe('transfer_to_technician')
    })
  })

  describe('brainTypeMap', () => {
    it('maps brain type constants to REST types', () => {
      expect(brainTypeMap[brainTypeConstants.USER_TEXT]).toBe('TextUserInputChatBrainRest')
      expect(brainTypeMap[brainTypeConstants.BOT_TEXT]).toBe('TextBotResponseChatBrainRest')
      expect(brainTypeMap[brainTypeConstants.UTILITY_ACTION]).toBe('ActionUtilityChatBrainRest')
      expect(brainTypeMap[brainTypeConstants.UTILITY_DECISION]).toBe('DecisionUtilityChatBrainRest')
      expect(brainTypeMap[brainTypeConstants.PLUGIN_UTILITY]).toBe('PluginUtilityChatBrainRest')
      expect(brainTypeMap[brainTypeConstants.SEARCH_UTILITY]).toBe('SearchFilterBotResponseChatBrainRest')
    })
  })

  describe('allowedMultipleChildBrains', () => {
    it('contains expected values', () => {
      expect(allowedMultipleChildBrains).toContain('bot_multiflow')
      expect(allowedMultipleChildBrains).toContain('utility_decision')
      expect(allowedMultipleChildBrains).toHaveLength(2)
    })
  })

  describe('disAllowedChildren', () => {
    it('contains expected values', () => {
      expect(disAllowedChildren).toContain('utility_goto')
      expect(disAllowedChildren).toContain('utility_chat_flow')
      expect(disAllowedChildren).toContain('transfer_to_technician')
      expect(disAllowedChildren).toContain('utility_action')
      expect(disAllowedChildren).toContain('plugin_utility')
      expect(disAllowedChildren).toContain('search_utility')
    })
  })

  describe('dropOnlyOnLast', () => {
    it('contains expected values', () => {
      expect(dropOnlyOnLast).toContain('utility_action')
      expect(dropOnlyOnLast).toContain('plugin_utility')
      expect(dropOnlyOnLast).toContain('search_utility')
      expect(dropOnlyOnLast).toHaveLength(3)
    })
  })

  // =========================================================================
  // Brain Type Transformers
  // =========================================================================
  describe('transformUserBrainType', () => {
    it('transforms user brain type with all fields', () => {
      const result = transformUserBrainType({
        variableName: 'var1',
        acknowledgementMessage: 'ack',
        confirmationMessage: 'confirm',
        retryCount: 3,
        errorMessage: 'error',
        defaultValue: 'default',
        promptMessage: 'prompt',
        message: 'msg',
        dateInputType: 'date',
        options: [{ objKey: 'k1', objValue: 'v1' }],
        refChoiceType: 'ref',
        customFieldId: 10,
        model: 'request',
        serviceCatalogId: 5,
        textUserInputType: 'email',
        showInContext: true,
      })
      expect(result.variableName).toBe('var1')
      expect(result.retryCount).toBe(3)
      expect(result.errorMessage).toBe('error')
      expect(result.options).toHaveLength(1)
      expect(result.options[0].guid).toBe('mock-guid')
      expect(result.options[0].objKey).toBe('k1')
    })

    it('excludes errorMessage when retryCount is falsy', () => {
      const result = transformUserBrainType({ retryCount: 0 })
      expect(result).not.toHaveProperty('errorMessage')
    })

    it('defaults options to empty array', () => {
      const result = transformUserBrainType({})
      expect(result.options).toEqual([])
    })
  })

  describe('transformBotBrainType', () => {
    it('transforms bot brain type', () => {
      const result = transformBotBrainType({
        response: 'bot response',
        displayName: 'Button',
        payload: 'btn_payload',
      })
      expect(result.response).toBe('bot response')
      expect(result.displayName).toBe('Button')
      expect(result.payload).toBe('btn_payload')
    })
  })

  describe('transformUtilityBrainType', () => {
    it('transforms action utility brain type', () => {
      const result = transformUtilityBrainType(
        {
          actionType: 'create',
          model: 'request',
          mappingField: [{ objKey: 'k1', objValue: 'v1' }],
          outputField: ['f1'],
          successNextAction: 'next',
        },
        'utility_action'
      )
      expect(result.actionType).toBe('create')
      expect(result.mappingField).toHaveLength(1)
      expect(result.mappingField[0].guid).toBe('mock-guid')
      expect(result.outputField).toHaveLength(1)
      expect(result.outputField[0].guid).toBe('mock-guid')
      expect(result.outputField[0].objKey).toBe('f1')
    })

    it('transforms plugin utility with objKey/objValue for outputField', () => {
      const result = transformUtilityBrainType(
        {
          outputField: [{ objKey: 'k1', objValue: 'v1' }],
        },
        'plugin_utility'
      )
      expect(result.outputField).toHaveLength(1)
      expect(result.outputField[0].objKey).toBe('k1')
      expect(result.outputField[0].objValue).toBe('v1')
    })

    it('transforms search utility with qualifications', () => {
      const result = transformUtilityBrainType(
        { qualification: { groups: ['g'], operators: ['o'] } },
        'search_utility'
      )
      expect(result.qualifications).toEqual({ clientQual: true })
    })

    it('transforms decision utility with decision qualifications', () => {
      const result = transformUtilityBrainType(
        { qualification: { groups: [], operators: [] } },
        'utility_decision'
      )
      expect(result.qualifications).toEqual({ clientDecisionQual: true })
    })

    it('defaults mappingField and outputField to empty arrays', () => {
      const result = transformUtilityBrainType({}, 'utility_action')
      expect(result.mappingField).toEqual([])
      expect(result.outputField).toEqual([])
    })
  })

  describe('transformUtilityBrainTypeForServer', () => {
    it('transforms for server with non-plugin outputField (array of objKey strings)', () => {
      const result = transformUtilityBrainTypeForServer(
        { outputField: [{ objKey: 'field1' }, { objKey: 'field2' }] },
        'utility_action'
      )
      expect(result.outputField).toEqual(['field1', 'field2'])
    })

    it('transforms for server with plugin outputField (keeps objKey/objValue)', () => {
      const result = transformUtilityBrainTypeForServer(
        { outputField: [{ objKey: 'k1', objValue: 'v1' }] },
        'plugin_utility'
      )
      expect(result.outputField[0].objKey).toBe('k1')
      expect(result.outputField[0].objValue).toBe('v1')
    })

    it('transforms search utility qualification for server', () => {
      const result = transformUtilityBrainTypeForServer(
        { qualifications: { something: true } },
        'search_utility'
      )
      expect(result.qualification).toEqual({ serverQual: true })
    })

    it('transforms decision utility qualification for server', () => {
      const result = transformUtilityBrainTypeForServer(
        { qualifications: { something: true } },
        'utility_decision'
      )
      expect(result.qualification).toEqual({ serverDecisionQual: true })
    })
  })

  describe('transformBrainType', () => {
    it('calls transformUserBrainType for user_ types', () => {
      const result = transformBrainType({ variableName: 'v' }, 'user_text')
      expect(result.variableName).toBe('v')
    })

    it('calls transformBotBrainType for bot_ types', () => {
      const result = transformBrainType({ response: 'r' }, 'bot_text')
      expect(result.response).toBe('r')
    })

    it('calls transformUtilityBrainType for utility_ types', () => {
      const result = transformBrainType({ actionType: 'a' }, 'utility_action')
      expect(result.actionType).toBe('a')
    })

    it('calls transformUtilityBrainType for transfer_to_technician', () => {
      const result = transformBrainType({ response: 'r' }, 'transfer_to_technician')
      expect(result.response).toBe('r')
    })

    it('calls transformUtilityBrainType for plugin_utility', () => {
      const result = transformBrainType({ pluginIdentifier: 'p' }, 'plugin_utility')
      expect(result.pluginIdentifier).toBe('p')
    })

    it('returns empty object for unknown type', () => {
      const result = transformBrainType({}, 'unknown_type')
      expect(Object.keys(result)).toHaveLength(0)
    })
  })

  describe('transformBrainTypeForServer', () => {
    it('calls user transform for user_ types', () => {
      const result = transformBrainTypeForServer({ variableName: 'v' }, 'user_text')
      expect(result.variableName).toBe('v')
    })

    it('calls bot transform for bot_ types', () => {
      const result = transformBrainTypeForServer({ response: 'r' }, 'bot_text')
      expect(result.response).toBe('r')
    })

    it('calls utility transform for utility_ types', () => {
      const result = transformBrainTypeForServer({ actionType: 'a' }, 'utility_action')
      expect(result.actionType).toBe('a')
    })
  })

  // =========================================================================
  // transformBrain / transformBrainForServer
  // =========================================================================
  describe('transformBrain', () => {
    it('transforms brain from server format', () => {
      const result = transformBrain({
        id: 1,
        guid: 'existing-guid',
        name: 'Step 1',
        variableName: 'var',
        prevNode: 0,
        description: 'desc',
        type: 'TextUserInputChatBrainRest',
        chatBrainInfos: [{ objOrder: 2 }, { objOrder: 1 }],
      })
      expect(result.id).toBe(1)
      expect(result.guid).toBe('existing-guid')
      expect(result.parentId).toBe(-1)
      expect(result.type).toBe('user_text')
      expect(result.chatBrainInfos[0].objOrder).toBe(1)
    })

    it('generates guid when not provided', () => {
      const result = transformBrain({
        id: 1,
        name: 'Step',
        type: 'TextBotResponseChatBrainRest',
        chatBrainInfos: [],
        prevNode: 5,
      })
      expect(result.guid).toBe('mock-guid')
      expect(result.parentId).toBe(5)
    })

    it('throws for unknown brain type', () => {
      expect(() => transformBrain({
        type: 'UnknownBrainRest',
        chatBrainInfos: [],
      })).toThrow('Brain with type')
    })
  })

  describe('transformBrainForServer', () => {
    it('transforms brain to server format', () => {
      const result = transformBrainForServer({
        name: 'Step 1',
        variableName: 'v',
        parentId: -1,
        childId: 2,
        description: 'desc',
        type: 'user_text',
        chatBrainInfos: [{ chatBrainId: 10 }, { chatBrainId: 20 }],
      })
      expect(result.prevNode).toBe(0)
      expect(result.childNode).toBe(2)
      expect(result.type).toBe('TextUserInputChatBrainRest')
      expect(result.chatBrainInfos[0].objOrder).toBe(1)
      expect(result.chatBrainInfos[1].objOrder).toBe(2)
    })

    it('throws for unknown brain type constant', () => {
      expect(() => transformBrainForServer({
        type: 'unknown_type',
        chatBrainInfos: [],
      })).toThrow('Brain with type')
    })

    it('handles parentId not -1', () => {
      const result = transformBrainForServer({
        parentId: 5,
        type: 'bot_text',
        chatBrainInfos: [],
      })
      expect(result.prevNode).toBe(5)
    })
  })

  // =========================================================================
  // Chat Flow Transformers
  // =========================================================================
  describe('transformChatFlow', () => {
    it('transforms chat flow from server', () => {
      const result = transformChatFlow({
        id: 1,
        name: 'Flow 1',
        description: 'desc',
        disabled: false,
        exampleList: ['Hello', 'Hi'],
        updatebleOob: true,
        deleteableOob: false,
        applicableChatTypes: ['web', 'mobile'],
      })
      expect(result.id).toBe(1)
      expect(result.enabled).toBe(true)
      expect(result.examples).toHaveLength(2)
      expect(result.examples[0].example).toBe('Hello')
      expect(result.examples[0].guid).toBe('mock-guid')
      expect(result.canEdit).toBe(true)
      expect(result.canDelete).toBe(false)
    })
  })

  describe('transformChatFlowForServer', () => {
    it('transforms chat flow for server', () => {
      const result = transformChatFlowForServer({
        name: 'Flow',
        description: 'desc',
        enabled: true,
        examples: [{ example: 'Hello' }],
        applicableChatTypes: ['all', 'web', 'mobile'],
      })
      expect(result.disabled).toBe(false)
      expect(result.exampleList).toEqual(['Hello'])
      expect(result.applicableChatTypes).toEqual(['web', 'mobile'])
    })

    it('handles empty examples', () => {
      const result = transformChatFlowForServer({
        name: 'F',
        applicableChatTypes: [],
      })
      expect(result.exampleList).toEqual([])
    })
  })

  // =========================================================================
  // Slack App Config
  // =========================================================================
  describe('transformSlackAppConfig', () => {
    it('transforms slack config', () => {
      const result = transformSlackAppConfig({
        id: 1,
        clientId: 'enc_cid',
        clientSecret: 'enc_secret',
        slackappConfigEnabled: true,
        name: 'Slack',
        disabled: false,
        domainName: 'example.com',
        sharableUrl: 'http://share',
      })
      expect(result.clientId).toBe('cid')
      expect(result.clientSecret).toBe('secret')
      expect(result.enabled).toBe(true)
    })

    it('handles undefined clientId/clientSecret', () => {
      const result = transformSlackAppConfig({ id: 1, disabled: true })
      expect(result.clientId).toBeUndefined()
      expect(result.clientSecret).toBeUndefined()
      expect(result.enabled).toBe(false)
    })
  })

  describe('transformSlackAppConfigForServer', () => {
    it('transforms slack config for server', () => {
      const result = transformSlackAppConfigForServer({
        name: 'Slack',
        clientId: 'cid',
        clientSecret: 'secret',
        enabled: true,
      })
      expect(result.clientId).toBe('enc_cid')
      expect(result.clientSecret).toBe('enc_secret')
      expect(result.disabled).toBe(false)
    })
  })

  // =========================================================================
  // Viber App Config
  // =========================================================================
  describe('transformViberAppConfig', () => {
    it('transforms viber config', () => {
      const result = transformViberAppConfig({
        name: 'Viber',
        clientId: 'enc_vid',
        disabled: false,
      })
      expect(result.clientId).toBe('vid')
      expect(result.enabled).toBe(true)
    })
  })

  describe('transformViberAppConfigForServer', () => {
    it('transforms viber config for server', () => {
      const result = transformViberAppConfigForServer({
        name: 'Viber',
        clientId: 'vid',
        enabled: false,
      })
      expect(result.clientId).toBe('enc_vid')
      expect(result.disabled).toBe(true)
    })
  })

  // =========================================================================
  // Teams App Config
  // =========================================================================
  describe('transformTeamsAppConfig', () => {
    it('transforms teams config', () => {
      const result = transformTeamsAppConfig({
        clientId: 'enc_tid',
        password: 'pass',
        disabled: false,
        fileAttachments: true,
        allowNotification: true,
      })
      expect(result.clientId).toBe('tid')
      expect(result.enabled).toBe(true)
      expect(result.password).toBe('pass')
    })
  })

  describe('transformTeamsAppConfigForServer', () => {
    it('transforms teams config for server', () => {
      const result = transformTeamsAppConfigForServer({
        clientId: 'tid',
        password: 'pass',
        enabled: true,
        fileAttachments: true,
        allowNotification: false,
      })
      expect(result.clientId).toBe('enc_tid')
      expect(result.disabled).toBe(false)
    })
  })

  // =========================================================================
  // Whatsapp Configs (Messaging App + Virtual Agent)
  // =========================================================================
  describe('transformMessagingAppWhatsappConfig', () => {
    it('transforms messaging whatsapp config', () => {
      const result = transformMessagingAppWhatsappConfig({
        clientId: 'enc_wid',
        password: 'pass',
        disabled: false,
        clientNumber: '123',
      })
      expect(result.clientId).toBe('wid')
      expect(result.enabled).toBe(true)
      expect(result.clientNumber).toBe('123')
    })
  })

  describe('transformMessagingAppWhatsappConfigForServer', () => {
    it('transforms messaging whatsapp config for server', () => {
      const result = transformMessagingAppWhatsappConfigForServer({
        clientId: 'wid',
        password: 'pass',
        enabled: true,
        clientNumber: '123',
      })
      expect(result.clientId).toBe('enc_wid')
      expect(result.disabled).toBe(false)
    })
  })

  describe('transformWhatsappConfig', () => {
    it('transforms virtual-agent whatsapp config', () => {
      const result = transformWhatsappConfig({
        disabled: false,
        phoneId: 'ph1',
        accessId: 'acc1',
        allowNotification: true,
        clientId: 'enc_cid',
        allowGuestUser: true,
      })
      expect(result.enabled).toBe(true)
      expect(result.phoneId).toBe('ph1')
      expect(result.clientId).toBe('cid')
      expect(result.allowGuestUser).toBe(true)
    })
  })

  describe('transformWhatsappConfigForServer', () => {
    it('transforms virtual-agent whatsapp config for server', () => {
      const result = transformWhatsappConfigForServer({
        enabled: true,
        phoneId: 'ph1',
        accessId: 'acc1',
        allowNotification: false,
        clientId: 'cid',
        allowGuestUser: false,
      })
      expect(result.disabled).toBe(false)
      expect(result.clientId).toBe('enc_cid')
      expect(result.allowGuestUser).toBe(false)
    })
  })

  // =========================================================================
  // Telegram / Google Chat / Line / Messenger configs
  // =========================================================================
  describe('transformTelegramAppConfig', () => {
    it('transforms telegram config', () => {
      const result = transformTelegramAppConfig({
        id: 1,
        clientId: 'enc_tg',
        disabled: false,
      })
      expect(result.clientId).toBe('tg')
      expect(result.enabled).toBe(true)
    })
  })

  describe('transformTelegramAppConfigForServer', () => {
    it('transforms telegram config for server', () => {
      const result = transformTelegramAppConfigForServer({
        clientId: 'tg',
        enabled: true,
      })
      expect(result.clientId).toBe('enc_tg')
      expect(result.disabled).toBe(false)
    })
  })

  describe('transformGoogleChatAppConfig', () => {
    it('transforms google chat config', () => {
      const result = transformGoogleChatAppConfig({
        id: 1,
        disabled: false,
        serviceAccountDetails: 'enc_details',
        allowNotification: true,
      })
      expect(result.enabled).toBe(true)
      expect(result.serviceAccountDetails).toBe('details')
    })
  })

  describe('transformGoogleChatAppConfigForServer', () => {
    it('transforms google chat config for server', () => {
      const result = transformGoogleChatAppConfigForServer({
        enabled: true,
        serviceAccountDetails: 'details',
        allowNotification: true,
      })
      expect(result.disabled).toBe(false)
      expect(result.serviceAccountDetails).toBe('enc_details')
    })
  })

  describe('transformLineAppConfig', () => {
    it('transforms line config', () => {
      const result = transformLineAppConfig({
        id: 1,
        clientId: 'enc_line',
        disabled: true,
      })
      expect(result.clientId).toBe('line')
      expect(result.enabled).toBe(false)
    })
  })

  describe('transformLineAppConfigForServer', () => {
    it('transforms line config for server', () => {
      const result = transformLineAppConfigForServer({
        clientId: 'line',
        enabled: false,
      })
      expect(result.clientId).toBe('enc_line')
      expect(result.disabled).toBe(true)
    })
  })

  describe('transformMessengerAppConfig', () => {
    it('transforms messenger config', () => {
      const result = transformMessengerAppConfig({
        id: 1,
        name: 'FB Page',
        clientId: 'enc_fbid',
        pageId: 'pg1',
        disabled: false,
        removed: false,
      })
      expect(result.clientId).toBe('fbid')
      expect(result.enabled).toBe(true)
      expect(result.archived).toBe(false)
    })
  })

  describe('transformMessengerAppConfigForServer', () => {
    it('transforms messenger config for server', () => {
      const result = transformMessengerAppConfigForServer({
        id: 1,
        name: 'FB',
        clientId: 'fbid',
        pageId: 'pg1',
        enabled: true,
      })
      expect(result.clientId).toBe('enc_fbid')
      expect(result.disabled).toBe(false)
    })
  })

  describe('transformMessengerAppConfigSettings', () => {
    it('extracts accessToken', () => {
      const result = transformMessengerAppConfigSettings({ accessToken: 'token123' })
      expect(result.accessToken).toBe('token123')
    })
  })

  // =========================================================================
  // Variable Transformers
  // =========================================================================
  describe('transformVariable', () => {
    it('transforms variable from server', () => {
      const result = transformVariable({
        id: 1,
        propKey: 'pk',
        variable: 'var',
        variableName: 'varName',
        deleteableOob: true,
        updatebleOob: false,
      })
      expect(result.id).toBe(1)
      expect(result.canDelete).toBe(true)
      expect(result.canUpdate).toBe(false)
    })
  })

  describe('transformVariableForServer', () => {
    it('transforms variable for server', () => {
      const result = transformVariableForServer({
        propKey: 'pk',
        variable: 'var',
        variableName: 'varName',
      })
      expect(result).toEqual({ propKey: 'pk', variable: 'var', variableName: 'varName' })
    })
  })

  // =========================================================================
  // Message Transformers
  // =========================================================================
  describe('transformMessageOptions', () => {
    it('transforms array options with response objects', () => {
      const result = transformMessageOptions({
        options: [{ response: { key1: 'val1' }, rightHeaderLink: 'rh', leftHeaderLink: 'lh' }],
      })
      expect(result.options).toHaveLength(1)
      expect(result.options[0].response[0]).toEqual({ key: 'key1', text: 'val1' })
      expect(result.options[0].rightHeaderLink).toBe('rh')
    })

    it('transforms options without response (flat object)', () => {
      const result = transformMessageOptions({
        options: [{ k1: 'v1', k2: 'v2' }],
      })
      expect(result.options[0].response).toHaveLength(2)
    })

    it('transforms cardList options', () => {
      const result = transformMessageOptions({
        options: { cardList: [{ response: { a: 'b' } }] },
      })
      expect(result.options).toHaveLength(1)
    })

    it('wraps non-array non-cardList options in array', () => {
      const result = transformMessageOptions({
        options: { key1: 'val1' },
      })
      expect(result.options).toHaveLength(1)
    })

    it('returns empty object when all options are falsy', () => {
      const result = transformMessageOptions({ options: [null, undefined] })
      expect(result).toEqual({})
    })
  })

  describe('transformMessage', () => {
    it('transforms message from server', () => {
      const result = transformMessage({
        id: 100,
        message: 'Hello',
        chatBrainValue: 'val',
        chatBrainId: 5,
        inputType: 'text',
        userId: 10,
        userName: 'User',
        createdTime: 1000,
        fileAttachments: [],
        responseType: 'user_input_text',
        acknowledgementMessage: 'ack',
        confirmationMessage: 'confirm',
        groupId: 3,
      })
      expect(result.id).toBe(100)
      expect(result.owner).toBe(10)
      expect(result.ownerName).toBe('User')
      expect(result.date).toBe(1000)
      expect(result.responseType).toBe('user_input_text')
    })

    it('generates id when not provided', () => {
      const result = transformMessage({ message: 'hi' })
      expect(result.id).toBe('mock-guid')
    })

    it('defaults responseType to USER_INPUT_TEXT', () => {
      const result = transformMessage({ message: 'hi' })
      expect(result.responseType).toBe('user_input_text')
    })

    it('transforms options when present', () => {
      const result = transformMessage({
        message: 'Choose',
        options: [{ k: 'v' }],
      })
      expect(result.options).toBeDefined()
    })
  })

  describe('transformMessageForServer', () => {
    it('transforms message for server', () => {
      const result = transformMessageForServer({
        message: 'Hello',
        chatBrainValue: 'val',
        chatBrainId: 5,
        inputType: 'text',
        owner: 10,
        ownerName: 'User',
        date: 1000,
        responseType: 'user_input_text',
        acknowledgementMessage: 'ack',
        confirmationMessage: 'confirm',
        multiSelectMap: { k: 'v' },
      })
      expect(result.userId).toBe(10)
      expect(result.userName).toBe('User')
      expect(result.createdTime).toBe(1000)
      expect(result.responseType).toBe('user_input_text')
      expect(result.multiSelectMap).toEqual({ k: 'v' })
    })

    it('defaults responseType to USER_INPUT_TEXT', () => {
      const result = transformMessageForServer({ message: 'hi' })
      expect(result.responseType).toBe('user_input_text')
    })
  })
})
