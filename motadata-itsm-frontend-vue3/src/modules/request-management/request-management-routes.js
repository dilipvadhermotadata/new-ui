import config from './config'

const routeNamePrefix = config.routeNamePrefix

export default [
  {
    path: `${config.routePrefix}`,
    component: () => import('./views/main.vue'),
    redirect: { name: `${routeNamePrefix}.matrix` },
    meta: {
      moduleName: config.name,
      breadcrumbKey: 'request',
      nonLinked: true,
      titleFn(route, translator) {
        return `${translator(route.params.moduleName || 'request')} ${translator('management')}`
      },
    },
    children: [
      {
        path: 'priority/matrix',
        name: `${routeNamePrefix}.matrix`,
        component: () => import('./views/priority-matrix-page.vue'),
        meta: { breadcrumbKey: 'priority_matrix' },
      },
      {
        path: 'feedback-setting',
        name: `${routeNamePrefix}.feedback_setting`,
        component: () => import('./views/feedback-setting.vue'),
        meta: { breadcrumbKey: 'feedback_setting' },
      },
      {
        path: 'email-command-settings',
        name: `${routeNamePrefix}.email_command_settings`,
        component: () => import('./views/email-command-settings.vue'),
        meta: { breadcrumbKey: 'email_command_settings' },
      },
      {
        path: 'source',
        name: `${routeNamePrefix}.source`,
        component: () => import('./views/source-list.vue'),
        meta: { breadcrumbKey: 'source' },
      },
    ],
  },
]
