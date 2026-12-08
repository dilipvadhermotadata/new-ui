import config from './config'

const routePrefix = config.routePrefix
const moduleName = config.name
const routeNamePrefix = config.routeNamePrefix

export default [
  // Create route without assetType - handle separately
  {
    path: `/${routePrefix}/create`,
    component: () => import('./views/main.vue'),
    meta: { moduleName },
    children: [
      {
        path: '',
        name: `${routeNamePrefix}.create`,
        component: () => import('./views/create.vue'),
      },
    ],
  },
  // Software meter route
  {
    path: `/${routePrefix}/:assetType/software-meter`,
    component: () => import('./views/main.vue'),
    meta: { moduleName },
    children: [
      {
        path: '',
        name: `${routeNamePrefix}.software-meter`,
        component: () => import('./views/software-meter.vue'),
      },
    ],
  },
  // Main asset routes with required assetType
  {
    path: `/${routePrefix}/:assetType`,
    component: () => import('./views/main.vue'),
    meta: { moduleName },
    children: [
      {
        path: '',
        name: `${routeNamePrefix}`,
        component: () => import('./views/list.vue'),
      },
      {
        path: ':id',
        name: `${routeNamePrefix}.view`,
        component: () => import('./views/view.vue'),
      },
    ],
  },
]
