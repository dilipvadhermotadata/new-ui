import config from './config'

const routeNamePrefix = config.routeNamePrefix

export default [
  {
    path: `${config.routePrefix}`,
    component: () => import('./views/main.vue'),
    meta: {
      moduleName: config.name,
      breadcrumbKey: config.name,
      nonLinked: true,
      titleFn(route, translator, pluralTranslator) {
        return `${translator(route.params.moduleName || 'request')} ${translator('management')}`
      },
    },
    children: [
      {
        path: '',
        name: routeNamePrefix,
        component: () => import('./views/response-template-container.vue'),
        meta: {
          breadcrumbKey: 'response_template',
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
