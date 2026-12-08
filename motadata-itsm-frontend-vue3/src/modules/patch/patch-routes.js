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
        component: () => import(/* webpackChunkName: "patch" */ './views/list.vue'),
        meta: {},
      },
      {
        path: 'create',
        name: `${routeNamePrefix}.create`,
        component: () => import(/* webpackChunkName: "patch" */ './views/create.vue'),

        meta: {},
      },
      {
        path: 'auto-patch-test',
        name: `${routeNamePrefix}.auto-patch-test`,
        component: () => import(/* webpackChunkName: "patch" */ './views/auto-patch-test.vue'),

        meta: {},
      },
      {
        path: 'automatic-patch-deployment',
        name: `${routeNamePrefix}.automatic-patch-deployment`,
        component: () =>
          import(/* webpackChunkName: "patch" */ './views/automatic-patch-deployment/list.vue'),

        meta: {},
      },
      {
        path: ':id',
        name: `${routeNamePrefix}.view`,
        component: () => import(/* webpackChunkName: "patch" */ './views/view.vue'),
      },
    ],
  },
]
