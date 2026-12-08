import config from './config'

const routeNamePrefix = config.routeNamePrefix

export default [
  {
    path: `${config.routePrefix}`,
    component: () => import('./views/main.vue'),
    meta: {
      moduleName: config.name,
      breadcrumbKey: 'automation',
    },
    children: [
      {
        path: '',
        name: routeNamePrefix,
        component: () => import('./views/list.vue'),
        meta: {
          breadcrumbKey: 'approval',
          titleFn(_, translator) {
            return `${translator('approval')} ${translator('workflow')}`
          },
        },
      },
      {
        path: 'create',
        name: `${routeNamePrefix}.create`,
        component: () => import('./views/create.vue'),
        meta: {
          breadcrumbKey: 'approval',
        },
      },
      {
        path: ':moduleName/:id',
        name: `${routeNamePrefix}.edit`,
        component: () => import('./views/edit.vue'),
        meta: {
          breadcrumbKey: 'approval',
        },
      },
    ],
  },
]
