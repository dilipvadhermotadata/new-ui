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
        path: ':groupType',
        name: routeNamePrefix,
        component: () => import('./views/list.vue'),
        meta: {
          titleFn(route, translator, pluralTranslator) {
            return `${translator(route.params.groupType)} ${pluralTranslator('group')}`
          },
        },
      },
      {
        path: ':groupType/create',
        name: `${routeNamePrefix}.create`,
        component: () => import('./views/create.vue'),
        meta: {},
      },
      {
        path: ':groupType/:id',
        name: `${routeNamePrefix}.edit`,
        component: () => import('./views/edit.vue'),
        meta: {},
      },
    ],
  },
]
