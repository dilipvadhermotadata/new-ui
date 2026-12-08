import lazyLoadView from '@router/lazy-loader'
import configs from './config'

const routePrefix = configs.routePrefix

const moduleName = configs.name

const routeNamePrefix = configs.routeNamePrefix

export default [
  {
    path: `/${routePrefix}`,
    component: () => import('./views/main.vue'),
    meta: { moduleName, title: 'Knowledge' },
    children: [
      {
        path: '',
        name: routeNamePrefix,
        component: lazyLoadView(
          () => import(/* webpackChunkName: "knowledge" */ './views/list.vue')
        ),
        meta: { title: 'Knowledge' },
      },
      {
        path: 'create',
        name: `${routeNamePrefix}.create`,
        component: lazyLoadView(
          () => import(/* webpackChunkName: "knowledge" */ './views/create.vue')
        ),
        meta: { title: 'Create Knowledge' },
      },
      {
        path: ':id/read',
        name: `${routeNamePrefix}.read`,
        component: lazyLoadView(
          () => import(/* webpackChunkName: "knowledge" */ './views/read.vue')
        ),
        meta: { title: 'Knowledge Article' },
      },
      {
        path: ':id/edit',
        name: `${routeNamePrefix}.edit`,
        component: lazyLoadView(
          () => import(/* webpackChunkName: "knowledge" */ './views/edit.vue')
        ),
        meta: { title: 'Edit Knowledge' },
      },
    ],
  },
]
