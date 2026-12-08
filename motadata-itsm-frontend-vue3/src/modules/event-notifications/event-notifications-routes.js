import config from './config'

const routeNamePrefix = config.routeNamePrefix

export default [
  {
    path: `${config.routePrefix}`,
    component: () => import('./views/main.vue'),
    meta: { moduleName: config.name, breadcrumbKey: 'automation' },
    children: [
      {
        path: '',
        name: routeNamePrefix,
        component: () => import('./views/list.vue'),
        meta: {
          breadcrumbKey: 'event_notifications',
        },
      },
      {
        path: ':moduleName/:id',
        name: `${routeNamePrefix}.edit`,
        component: () => import('../email-notification/views/edit.vue'),
      },
      {
        path: 'sms/:moduleName/:id',
        name: `${routeNamePrefix}.sms-edit`,
        component: () => import('./components/sms-notification-edit.vue'),
      },
    ],
  },
]
