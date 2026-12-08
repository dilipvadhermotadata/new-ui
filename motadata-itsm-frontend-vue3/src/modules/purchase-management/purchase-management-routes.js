import config from './config'

const routeNamePrefix = config.routeNamePrefix

export default [
  {
    path: `${config.routePrefix}`,
    component: () => import('./views/main.vue'),
    redirect: { name: `${routeNamePrefix}.gl-code` },
    meta: {
      moduleName: config.name,
      nonLinked: true,
      titleFn(route, translator, pluralTranslator) {
        return `${pluralTranslator('purchase')} ${translator('management')}`
      },
    },
    children: [
      {
        path: 'gl-code',
        name: `${routeNamePrefix}.gl-code`,
        component: () => import('./views/gl-code-list.vue'),
        meta: {
          breadcrumbKey(route, translator, pluralTranslator) {
            return `${pluralTranslator('gl_code')}`
          },
        },
      },
      {
        path: 'cost-center',
        name: `${routeNamePrefix}.cost-center`,
        component: () => import('./views/cost-center-list.vue'),
        meta: {
          breadcrumbKey(route, translator, pluralTranslator) {
            return `${pluralTranslator('cost_center')}`
          },
        },
      },
      {
        path: 'address',
        name: `${routeNamePrefix}.address`,
        component: () => import('./views/address-list.vue'),
        meta: {
          breadcrumbKey(route, translator, pluralTranslator) {
            return `${pluralTranslator('address')}`
          },
        },
      },
    ],
  },
]
