import config from './config'
import lazyLoadView from '@router/lazy-loader'

const routePrefix = config.routePrefix
const moduleName = config.name
const routeNamePrefix = config.routeNamePrefix

export default [
  {
    path: `/${routePrefix}/:configType`,
    component: lazyLoadView(() => import('./views/main.vue')),
    meta: { moduleName },
    children: [
      {
        path: '',
        name: `${routeNamePrefix}`,
        component: lazyLoadView(() => import('./views/list.vue')),
      },
      {
        path: 'create',
        name: `${routeNamePrefix}.create`,
        component: lazyLoadView(() => import('./views/create.vue')),
      },
      {
        path: 'edit/:id',
        name: `${routeNamePrefix}.edit`,
        component: lazyLoadView(() => import('./views/edit.vue')),
      },
      {
        path: ':id',
        name: `${routeNamePrefix}.view`,
        component: lazyLoadView(() => import('./views/view.vue')),
      },
    ],
  },
]
