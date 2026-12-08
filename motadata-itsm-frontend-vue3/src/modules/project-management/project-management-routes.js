import config from './config'

const routeNamePrefix = config.routeNamePrefix

export default [
  {
    path: `${config.routePrefix}`,
    component: () => import('./views/main.vue'),
    redirect: { name: `${routeNamePrefix}.risk-type` },
    meta: {
      moduleName: config.name,
      breadcrumbKey: 'project_management',
      nonLinked: true,
    },
    children: [
      {
        path: 'risk-type',
        name: `${routeNamePrefix}.risk-type`,
        component: () => import('./views/risk-type-list.vue'),
        meta: {
          titleFn(_, translator, pluralTranslator) {
            return `${pluralTranslator('project_risk')}`
          },
        },
      },
      {
        path: 'project-type',
        name: `${routeNamePrefix}.project-type`,
        component: () => import('./views/project-type-list.vue'),
        meta: {
          titleFn(_, translator, pluralTranslator) {
            return `${pluralTranslator('project_type')}`
          },
        },
      },
    ],
  },
]
