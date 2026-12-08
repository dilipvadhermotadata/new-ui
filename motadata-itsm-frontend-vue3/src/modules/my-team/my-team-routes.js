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
        component: lazyLoadView(() => import(/* webpackChunkName: "my-team" */ './views/list.vue')),
        meta: {},
      },
    ],
  },
]
