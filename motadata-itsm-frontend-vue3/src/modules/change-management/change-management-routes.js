import config from './config'

const routeNamePrefix = config.routeNamePrefix

export default [
  {
    path: `${config.routePrefix}`,
    component: () => import('./views/main.vue'),
    redirect: { name: `${routeNamePrefix}.risk-type` },
    meta: {
      moduleName: config.name,
      breadcrumbKey: 'change_management',
      nonLinked: true,
    },
    children: [
      {
        path: 'risk-type',
        name: `${routeNamePrefix}.risk-type`,
        component: () => import('./views/risk-type-list.vue'),
        meta: {
          titleFn(_, translator, pluralTranslator) {
            return `${pluralTranslator('change_risk')}`
          },
        },
      },
      {
        path: 'change-type',
        name: `${routeNamePrefix}.change-type`,
        component: () => import('./views/change-type-list.vue'),
        meta: {
          titleFn(_, translator, pluralTranslator) {
            return `${pluralTranslator('change_type')}`
          },
        },
      },
      {
        path: 'reason-type',
        name: `${routeNamePrefix}.reason-type`,
        component: () => import('./views/reason-type-list.vue'),
        meta: {
          titleFn(_, translator, pluralTranslator) {
            return `${pluralTranslator('change_reason')}`
          },
        },
      },
      {
        path: 'target-environment',
        name: `${routeNamePrefix}.target-environment`,
        component: () => import('./views/target-environment-list.vue'),
        meta: {
          titleFn(_, translator, pluralTranslator) {
            return `${pluralTranslator('target_environment')}`
          },
        },
      },
    ],
  },
]
