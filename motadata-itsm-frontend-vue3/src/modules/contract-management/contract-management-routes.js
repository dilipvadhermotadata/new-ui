import config from './config'

const routeNamePrefix = config.routeNamePrefix

export default [
  {
    path: `${config.routePrefix}`,
    component: () => import('./views/main.vue'),
    redirect: { name: `${routeNamePrefix}.contract-types` },
    meta: {
      moduleName: config.name,
      breadcrumbKey: config.name,
      nonLinked: true,
      titleFn(route, translator, pluralTranslator) {
        return `${pluralTranslator('contract')} ${translator('management')}`
      },
    },
    children: [
      {
        path: 'contract-types',
        name: `${routeNamePrefix}.contract-types`,
        component: () => import('./views/contract-type-list.vue'),
        meta: {
          breadcrumbKey(route, translator, pluralTranslator) {
            return `${pluralTranslator('contract_type', 2)}`
          },
        },
      },
    ],
  },
]
