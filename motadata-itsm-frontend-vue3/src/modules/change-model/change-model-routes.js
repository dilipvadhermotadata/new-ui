import config from './config'

const routeNamePrefix = config.routeNamePrefix

export default [
  {
    path: `${config.routePrefix}`,
    component: () => import('./views/main.vue'),
    meta: { moduleName: config.name },
    children: [
      {
        path: ':moduleName',
        name: routeNamePrefix,
        component: () => import('./views/list.vue'),
        meta: {
          breadcrumbKey: 'transition_model',
        },
      },
      {
        path: ':moduleName/create',
        name: `${routeNamePrefix}.create`,
        component: () => import('./views/create.vue'),
        meta: {
          breadcrumbKey: 'transition_model',
        },
      },
      {
        path: ':moduleName/edit/:id',
        name: `${routeNamePrefix}.edit`,
        component: () => import('./views/edit.vue'),
        meta: {
          breadcrumbKey: 'transition_model',
        },
      },
    ],
  },
]
