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
        component: () => import('./views/auto-assignment.vue'),
        meta: {
          breadcrumbKey: 'auto_assignment',
        },
      },
    ],
  },
]
