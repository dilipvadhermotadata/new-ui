import config from './config'

const routeNamePrefix = config.routeNamePrefix

export default [
  {
    path: `${config.routePrefix}`,
    component: () => import('./views/main.vue'),
    meta: {
      moduleName: config.name,
      breadcrumbKey(route, translator, pluralTranslator) {
        if (route.query.moduleName && ['project'].indexOf(route.query.moduleName) >= 0) {
          return `${translator(route.query.moduleName)} ${translator('management')}`
        }
        return `${pluralTranslator('user')}`
      },
      nonLinked: true,
    },
    children: [
      {
        path: '',
        name: routeNamePrefix,
        component: () => import('./views/list.vue'),
        meta: {
          breadcrumbKey(route, translator, pluralTranslator) {
            if (route.query.moduleName && ['project'].indexOf(route.query.moduleName) >= 0) {
              return `${translator(route.query.moduleName)} ${pluralTranslator('role')}`
            }
            return `${pluralTranslator('role')}`
          },
        },
      },
      {
        path: 'create',
        name: `${routeNamePrefix}.create`,
        component: () => import('./views/create.vue'),
        meta: {},
      },
      {
        path: ':id',
        name: `${routeNamePrefix}.edit`,
        component: () => import('./views/edit.vue'),
        meta: {},
      },
    ],
  },
]
