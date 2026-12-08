import config from './config'

const routePrefix = config.routePrefix
const moduleName = config.name
const routeNamePrefix = config.routeNamePrefix

export default [
  {
    path: `/${routePrefix}`,
    component: () => import('./views/main.vue'),
    meta: { moduleName },
    children: [
      {
        path: '',
        name: routeNamePrefix,
        component: () => import('./views/list.vue'),
        meta: {},
      },
      {
        path: ':id',
        name: `${routeNamePrefix}.view`,
        component: () => import('./views/detail.vue'),
        meta: {},
      },
    ],
  },
]
