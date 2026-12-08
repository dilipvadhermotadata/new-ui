import config from './config'

const routePrefix = config.routePrefix
const moduleName = config.name
const routeNamePrefix = config.routeNamePrefix

export default [
  {
    path: `/${routePrefix}`,
    component: () => import('./views/main.vue'),
    meta: { moduleName, breadcrumbKey: 'report' },
    children: [
      {
        path: '',
        name: routeNamePrefix,
        component: () => import('./views/list.vue'),
        meta: {},
      },
      {
        path: 'create',
        name: `${routeNamePrefix}.create`,
        component: () => import('./views/create.vue'),
        meta: {},
      },
      {
        path: 'report-history',
        name: `${routeNamePrefix}.report-history`,
        component: () => import('./views/report-history.vue'),
        meta: {},
      },
      {
        path: ':moduleName/:id/preview',
        name: `${routeNamePrefix}.preview`,
        component: () => import('./views/preview.vue'),

        meta: {},
      },
      {
        path: ':moduleName/:id',
        name: `${routeNamePrefix}.edit`,
        component: () => import('./views/edit.vue'),
        meta: {},
      },
    ],
  },
]
