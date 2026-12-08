import config from './config'

const moduleName = config.name
const routePrefix = config.routePrefix
const routeNamePrefix = config.routeNamePrefix

export default [
  {
    path: `${config.routePrefix}`,
    component: () => import('./views/main.vue'),
    meta: {
      moduleName: config.name,
      breadcrumbKey: config.name,
      titleFn(route, translator) {
        if (route.path.indexOf('custom-script') >= 0) {
          return translator('automation')
        }
        const moduleKey = route.params.moduleName
        if (!moduleKey) return translator(config.name)
        return `${translator(moduleKey)} ${translator('management')}`
      },
      nonLinked: true,
    },
    children: [
      {
        path: 'custom-script',
        name: `${routeNamePrefix}.custom-script`,
        component: () => import('./views/custom-script.vue'),
        meta: {
          breadcrumbKey(route, translator, pluralTranslator) {
            return pluralTranslator('custom_script')
          },
        },
      },
      {
        path: ':moduleName',
        name: `${routeNamePrefix}`,
        component: () => import('./views/list.vue'),
        meta: {
          breadcrumbKey(route, translator, pluralTranslator) {
            return `${translator(route.params.moduleName)} ${pluralTranslator('form_rule')}`
          },
        },
      },
    ],
  },
]
