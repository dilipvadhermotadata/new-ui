import { getModuleTranslator } from '@/utils/get-module-translator'
import { generateId } from '@/utils/id'
import moduleConfig from '@/modules/it-infrastructure/config'

const __mtc = getModuleTranslator(moduleConfig.translationKey)

export const ssoconfigFieldMap = () => ({
  okta: {
    fields: [
      {
        key: generateId(),
        paramName: 'clientId',
        name: `${__mtc('api_key')}`,
        inputType: 'text',
      },
      {
        key: generateId(),
        paramName: 'tenantId',
        name: __mtc('domain_url'),
        inputType: 'text',
      },
      {
        key: generateId(),
        paramName: 'groupFilter',
        name: __mtc('group_filter'),
        inputType: 'text',
      },
      {
        key: generateId(),
        paramName: 'notificationEmail',
        name: __mtc('notification_email'),
        inputType: 'tags',
      },
    ],
  },
  azure_ad: {
    fields: [
      {
        key: generateId(),
        paramName: 'clientId',
        name: `${__mtc('client_id')}`,
        inputType: 'text',
      },
      {
        key: generateId(),
        paramName: 'clientSecret',
        name: `${__mtc('client_secret')}`,
        inputType: 'text',
      },
      {
        key: generateId(),
        paramName: 'tenantId',
        name: __mtc('tenant_id'),
        inputType: 'text',
      },
      {
        key: generateId(),
        paramName: 'groupFilter',
        name: __mtc('group_filter'),
        inputType: 'text',
      },
      {
        key: generateId(),
        paramName: 'notificationEmail',
        name: __mtc('notification_email'),
        inputType: 'tags',
      },
    ],
  },
  onelogin: {
    fields: [
      {
        key: generateId(),
        paramName: 'clientId',
        name: `${__mtc('client_id')}`,
        inputType: 'text',
      },
      {
        key: generateId(),
        paramName: 'clientSecret',
        name: `${__mtc('client_secret')}`,
        inputType: 'text',
      },
      {
        key: generateId(),
        paramName: 'tenantId',
        name: __mtc('domain_url'),
        inputType: 'text',
      },
      {
        key: generateId(),
        paramName: 'groupFilter',
        name: __mtc('group_filter'),
        inputType: 'text',
      },
      {
        key: generateId(),
        paramName: 'notificationEmail',
        name: __mtc('notification_email'),
        inputType: 'tags',
      },
    ],
  },
  key_cloak: {
    fields: [
      {
        key: generateId(),
        paramName: 'clientId',
        name: `${__mtc('client_id')}`,
        inputType: 'text',
      },
      {
        key: generateId(),
        paramName: 'clientSecret',
        name: `${__mtc('client_secret')}`,
        inputType: 'text',
      },
      {
        key: generateId(),
        paramName: 'tenantId',
        name: __mtc('domain_url'),
        inputType: 'text',
      },
      {
        key: generateId(),
        paramName: 'groupFilter',
        name: __mtc('group_filter'),
        inputType: 'text',
      },
      {
        key: generateId(),
        paramName: 'realms',
        name: __mtc('realms'),
        inputType: 'text',
      },
      {
        key: generateId(),
        paramName: 'notificationEmail',
        name: __mtc('notification_email'),
        inputType: 'tags',
      },
    ],
  },
  jump_cloud: {
    fields: [
      {
        key: generateId(),
        paramName: 'clientId',
        name: `${__mtc('api_key')}`,
        inputType: 'text',
      },
      {
        key: generateId(),
        paramName: 'tenantId',
        name: __mtc('tenant_id'),
        inputType: 'text',
      },
      {
        key: generateId(),
        paramName: 'groupFilter',
        name: __mtc('group_filter'),
        inputType: 'text',
      },
      {
        key: generateId(),
        paramName: 'notificationEmail',
        name: __mtc('notification_email'),
        inputType: 'tags',
      },
    ],
  },
  google_workspace: {
    fields: [
      {
        key: generateId(),
        paramName: 'clientId',
        name: `${__mtc('client_id')}`,
        inputType: 'text',
      },
      {
        key: generateId(),
        paramName: 'clientSecret',
        name: `${__mtc('client_secret')}`,
        inputType: 'text',
      },
      {
        key: generateId(),
        paramName: 'domainFilterEnabled',
        name: `${__mtc('domain_filter_enabled')}`,
        inputType: 'switch',
      },
      {
        key: generateId(),
        paramName: 'tenantId',
        name: __mtc('domain_url'),
        inputType: 'text',
      },
      {
        key: generateId(),
        paramName: 'groupFilter',
        name: __mtc('group_filter'),
        inputType: 'text',
      },
      {
        key: generateId(),
        paramName: 'notificationEmail',
        name: __mtc('notification_email'),
        inputType: 'tags',
      },
    ],
  },
})
