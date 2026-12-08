import configs from './config'

const routePrefix = configs.routePrefix
const moduleName = configs.name
const routeNamePrefix = configs.routeNamePrefix

export default [
  {
    path: `/${routePrefix}`,
    component: () => import('./views/main.vue'),
    meta: { moduleName, breadcrumbKey: 'service_catalog' },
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
        meta: {},
      },
      {
        path: 'request-service',
        name: `${routeNamePrefix}.request`,
        component: () => import('./views/list.vue'),
        meta: { requesterPortal: true },
      },
      {
        path: 'request-service/:id',
        name: `${routeNamePrefix}.request-service`,
        component: () => import('./views/request-service.vue'),
        meta: { requesterPortal: true },
      },
      {
        path: ':id',
        name: `${routeNamePrefix}.edit`,
        component: () => import('./views/edit.vue'),
        meta: {},
      },
      {
        path: ':id/workflow/create',
        name: `${routeNamePrefix}.create-workflow`,
        component: () => import('./views/create-workflow.vue'),
        meta: {},
      },
      {
        path: ':id/sla/create',
        name: `${routeNamePrefix}.create-sla`,
        component: () => import('./views/create-sla.vue'),
        meta: {},
      },
      {
        path: ':id/approval/create',
        name: `${routeNamePrefix}.create-approval`,
        component: () => import('./views/create-approval.vue'),
        meta: {},
      },
      {
        path: ':id/scenario/create',
        name: `${routeNamePrefix}.create-scenario`,
        component: () => import('./views/create-scenario.vue'),
        meta: {},
      },
      {
        path: ':id/request-model/create',
        name: `${routeNamePrefix}.create-request-model`,
        component: () => import('./views/create-request-model.vue'),
        meta: {},
      },
      {
        path: ':id/print-template/create',
        name: `${routeNamePrefix}.create-print-template`,
        component: () => import('./views/create-print-template.vue'),
        meta: {},
      },
    ],
  },
]
