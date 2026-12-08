import config from './config'

const routeNamePrefix = config.routeNamePrefix

export default [
  {
    path: `${config.routePrefix}`,
    component: () => import('./views/main.vue'),
    meta: {
      moduleName: config.name,
      breadcrumbKey(route, translator, pluralTranslator) {
        if (
          route.name.indexOf('ldap') >= 0 ||
          route.name.indexOf('sso') >= 0 ||
          route.name.indexOf('scim') >= 0
        ) {
          return pluralTranslator('user')
        }
        return translator('support_channel')
      },
      nonLinked: true,
    },
    children: [
      {
        path: '',
        name: routeNamePrefix,
        redirect: { name: `${routeNamePrefix}.ldap-configurations` },
        meta: {},
      },
      {
        path: 'ldap-configurations',
        name: `${routeNamePrefix}.ldap-configurations`,
        component: () => import('./views/ldap-configurations-list.vue'),
        meta: {
          titleFn(_, translator) {
            return `${translator('ldap_configurations')}`
          },
        },
      },
      {
        path: 'sso-configuration',
        name: `${routeNamePrefix}.sso-configuration`,
        component: () => import('./views/sso-config/sso-configuration.vue'),
        meta: {
          titleFn(_, translator) {
            return translator('sso_configuration')
          },
        },
      },
      {
        path: 'scim-provisioning',
        name: `${routeNamePrefix}.scim-provisioning`,
        component: () => import('./views/scim-provisioning-list.vue'),
        meta: {
          titleFn(_, translator) {
            return translator('scim_provisioning')
          },
        },
      },
      {
        path: 'custom-sso-configuration',
        name: `${routeNamePrefix}.custom-sso-configuration`,
        component: () => import('./views/custom-sso-config/custom-sso-configuration.vue'),
        meta: {
          titleFn(_, translator) {
            return translator('custom_sso_configuration')
          },
        },
      },
      {
        path: 'emails',
        name: `${routeNamePrefix}.email-server-config`,
        component: () => import('./views/email-server-config.vue'),
        meta: {
          titleFn(_, translator, pluralTranslator) {
            return `${pluralTranslator('email_plural', 2)}`
          },
        },
      },
      {
        path: 'outgoing-email-config-create',
        name: `${routeNamePrefix}.outgoing-email-config-create`,
        component: () => import('./components/outgoing-email-config-create.vue'),
        meta: {},
      },
      {
        path: 'outgoing-email-config-edit/:id',
        name: `${routeNamePrefix}.outgoing-email-config-edit`,
        component: () => import('./components/outgoing-email-config-edit.vue'),
        meta: {},
      },
      {
        path: 'incoming-email-config-create',
        name: `${routeNamePrefix}.incoming-email-config-create`,
        component: () => import('./components/incoming-email-config-create.vue'),
        meta: {},
      },
      {
        path: 'incoming-email-config-edit/:id',
        name: `${routeNamePrefix}.incoming-email-config-edit`,
        component: () => import('./components/incoming-email-config-edit.vue'),
        meta: {},
      },
      {
        path: 'support-portal',
        name: `${routeNamePrefix}.support-portal`,
        component: () => import('./views/support-portal.vue'),
        meta: {
          titleFn(_, translator) {
            return translator('support_portal')
          },
        },
      },
      {
        path: 'chat',
        name: `${routeNamePrefix}.chat`,
        component: () => import('./views/chat.vue'),
        meta: {
          titleFn(_, translator) {
            return translator('chat')
          },
        },
      },
      {
        path: 'ai-bot',
        name: `${routeNamePrefix}.ai-bot`,
        component: () => import('./views/ai-bot/ai-bot.vue'),
        meta: {
          titleFn(_, translator) {
            return translator('ai_bot')
          },
        },
      },
      {
        path: 'ai-bot/chat-flow/:id',
        name: `${routeNamePrefix}.aibot-chatflow-view`,
        component: () => import('./views/ai-bot/chat-flow/detail/detail.vue'),
        meta: {},
      },
      {
        path: 'messaging-app',
        name: `${routeNamePrefix}.messaging-app`,
        component: () => import('./views/messaging-app.vue'),
        meta: {
          titleFn(_, translator) {
            return translator('messaging_app')
          },
        },
      },
    ],
  },
]
