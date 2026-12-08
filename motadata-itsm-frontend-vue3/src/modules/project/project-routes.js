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
        path: 'create',
        name: `${routeNamePrefix}.create`,
        component: () => import('./views/create.vue'),
        meta: { title: 'Create Project' },
      },
      {
        path: 'edit/:id',
        name: `${routeNamePrefix}.edit`,
        component: () => import('./views/edit-planning.vue'),
        meta: { title: 'Edit Planning' },
      },
      {
        path: 'edit/:id/project',
        name: `${routeNamePrefix}.edit-project`,
        component: () => import('./views/edit.vue'),
        meta: { title: 'Edit Project' },
      },
      {
        path: ':id',
        name: `${routeNamePrefix}.view`,
        component: () => import('./views/view.vue'),
        meta: { title: 'Project Details' },
      },
    ],
  },
]
