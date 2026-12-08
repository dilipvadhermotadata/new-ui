import lazyLoadView from '@router/lazy-loader'
import configs from './config'

const routePrefix = configs.routePrefix

const moduleName = configs.name

const routeNamePrefix = configs.routeNamePrefix

export default [
  {
    path: `/${routePrefix}`,
    component: () => import('./views/main.vue'),
    meta: { moduleName },
    children: [
      {
        path: '',
        name: routeNamePrefix,
        component: lazyLoadView(
          () => import(/* webpackChunkName: "contracts" */ './views/list.vue')
        ),
        meta: {},
      },
      {
        path: 'create',
        name: `${routeNamePrefix}.create`,
        component: lazyLoadView(
          () => import(/* webpackChunkName: "contract" */ './views/create.vue')
        ),
        meta: {},
      },
      {
        path: ':id',
        name: `${routeNamePrefix}.view`,
        component: lazyLoadView(
          () => import(/* webpackChunkName: "contract" */ './views/view.vue')
        ),
      },
    ],
  },
]
