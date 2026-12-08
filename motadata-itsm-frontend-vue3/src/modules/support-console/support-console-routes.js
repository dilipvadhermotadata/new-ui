import config from './config'

const routeNamePrefix = config.routeNamePrefix

export default [
  {
    path: `${config.routePrefix}`,
    component: () => import('./views/main.vue'),
    meta: {
      moduleName: config.name,
      breadcrumbKey(route, translator) {
        return translator('organization')
      },
      nonLinked: true,
    },
    children: [
      {
        path: '',
        name: routeNamePrefix,
        component: () => import('./views/support-console.vue'),
        meta: {
          titleFn(_, translator) {
            return `${translator('application_maintenance')}`
          },
        },
      },
    ],
  },
]
