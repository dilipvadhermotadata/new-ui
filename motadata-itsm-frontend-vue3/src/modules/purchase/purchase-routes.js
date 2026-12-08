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
        name: `${routeNamePrefix}`,
        component: () => import('./views/list.vue'),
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
      },
    ],
  },
]
