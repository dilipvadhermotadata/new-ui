import config from './config'

const routeNamePrefix = config.routeNamePrefix

export default [
  {
    path: `${config.routePrefix}`,
    component: () => import('./views/main.vue'),
    meta: {
      moduleName: config.name,
      breadcrumbKey: config.name,
      titleFn(route, translator) {
        const type = route.query.type
        const management = type === 'asset_movement' ? 'asset' : type
        if (!management) return translator(config.name)
        return `${translator(management)} ${translator('management')}`
      },
      nonLinked: true,
    },
    children: [
      {
        path: '',
        name: `${routeNamePrefix}`,
        component: () => import('./views/print-template-list.vue'),
        meta: {
          breadcrumbKey(route, translator, pluralTranslator) {
            return `${pluralTranslator('print')} ${pluralTranslator('template')}`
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
        path: 'edit/:moduleName/:id',
        name: `${routeNamePrefix}.edit`,
        component: () => import('./views/edit.vue'),
        meta: {},
      },
    ],
  },
]
