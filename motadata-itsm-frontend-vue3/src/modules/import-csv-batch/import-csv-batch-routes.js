import config from './config'

const routePrefix = config.routePrefix
const moduleName = config.name
const routeNamePrefix = config.routeNamePrefix

export default [
  {
    path: `/${routePrefix}/:moduleName`,
    component: () => import('./views/main.vue'),
    meta: { moduleName },
    children: [
      {
        path: '',
        name: routeNamePrefix,
        component: () => import('./views/list.vue'),
      },
      // {
      //   path: ':batchId',
      //   name: `${routeNamePrefix}.detail`,
      //   component: () => import('./views/detail.vue'),
      // },
    ],
  },
]
