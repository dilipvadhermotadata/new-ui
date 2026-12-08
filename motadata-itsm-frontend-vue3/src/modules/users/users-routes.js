import config from './config'

const routeNamePrefix = config.routeNamePrefix

export default [
  {
    path: `${config.routePrefix}`,
    component: () => import('./views/main.vue'),
    meta: {
      moduleName: config.name,
      breadcrumbKey: 'user',
      nonLinked: true,
    },
    children: [
      {
        path: ':userType',
        name: routeNamePrefix,
        component: () => import('./views/list.vue'),
        meta: {
          breadcrumbKey: 'user',
          titleFn(route, translator, pluralTranslator) {
            if (!route.params.userType) return pluralTranslator('user')
            return pluralTranslator(route.params.userType)
          },
        },
      },
      {
        path: ':userType/create',
        name: `${routeNamePrefix}.create`,
        component: () => import('./views/create.vue'),
        meta: {},
      },
      {
        path: ':userType/:id',
        name: `${routeNamePrefix}.edit`,
        component: () => import('./views/edit.vue'),
        meta: {},
      },
    ],
  },
]
