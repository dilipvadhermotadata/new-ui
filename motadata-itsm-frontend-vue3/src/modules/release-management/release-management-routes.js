import config from './config'

const routeNamePrefix = config.routeNamePrefix

export default [
  {
    path: `${config.routePrefix}`,
    component: () => import('./views/main.vue'),
    redirect: { name: `${routeNamePrefix}.risk-type` },
    meta: { moduleName: config.name, breadcrumbKey: 'release_management', nonLinked: true },
    children: [
      {
        path: 'risk-type',
        name: `${routeNamePrefix}.risk-type`,
        component: () => import('./views/risk-type-list.vue'),
        meta: {
          titleFn(_, translator, pluralTranslator) {
            return `${pluralTranslator('release_risk')}`
          },
        },
      },
      {
        path: 'release-type',
        name: `${routeNamePrefix}.release-type`,
        component: () => import('./views/release-type-list.vue'),
        meta: {
          titleFn(_, translator, pluralTranslator) {
            return `${pluralTranslator('release_type')}`
          },
        },
      },
      {
        path: 'reason-type',
        name: `${routeNamePrefix}.reason-type`,
        component: () => import('./views/reason-type-list.vue'),
        meta: {
          titleFn(_, translator, pluralTranslator) {
            return `${pluralTranslator('release_reason')}`
          },
        },
      },
    ],
  },
]
