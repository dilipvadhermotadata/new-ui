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
        component: () => import('./views/list-view.vue'),
        meta: {},
      },
      {
        path: 'create',
        name: `${routeNamePrefix}.create`,
        component: () => import('./views/create.vue'),
      },
      {
        path: 'edit/:id',
        name: `${routeNamePrefix}.edit`,
        component: () => import('./views/edit.vue'),
      },
      {
        path: ':id',
        name: `${routeNamePrefix}.view`,
        component: () => import('./views/view.vue'),
        meta: {},
      },
    ],
  },
]
