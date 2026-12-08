import config from './config'
import Constants from '@/constants'

const routePrefix = config.routePrefix
const moduleName = config.name
const routeNamePrefix = config.routeNamePrefix

export default [
  {
    path: `${routePrefix}`,
    component: () => import('./views/main.vue'),
    meta: {
      moduleName,
      titleFn(route, translator, pluralTranslator) {
        const moduleText =
          ['product', 'vendor'].indexOf(route.params.moduleName) >= 0
            ? 'supplier'
            : route.params.moduleName === 'feedback'
              ? 'request'
              : route.params.moduleName === 'software_license'
                ? 'asset'
                : route.params.moduleName
        return route.params.moduleName === Constants.USER
          ? pluralTranslator('user')
          : `${translator(moduleText)} ${translator('management')}`
      },
      nonLinked: true,
    },
    children: [
      {
        path: ':moduleName',
        name: `${routeNamePrefix}`,
        component: () => import('./views/builder.vue'),
        meta: {
          // Open the form builder full-screen even though the sidebar links to it:
          // the admin nav collapses to its hover-reveal strip so the builder gets the
          // full width. See isFullPageRoute in admin/views/main.vue.
          fullPage: true,
          breadcrumbKey(route, translator, pluralTranslator) {
            return `${translator(route.params.moduleName)} ${
              [
                Constants.USER,
                Constants.ASSET,
                Constants.PRODUCT,
                Constants.VENDOR,
                Constants.CONTRACT,
                Constants.PURCHASE,
                Constants.ASSET_MOVEMENT,
              ].indexOf(route.params.moduleName) >= 0
                ? route.query.fieldType === 'price'
                  ? pluralTranslator('price_fields')
                  : pluralTranslator('custom_fields')
                : translator('form')
            }`
          },
        },
      },
    ],
  },
]
