import configs from './config'

const { routePrefix, name: moduleName, routeNamePrefix } = configs
const setupPath = `/${routePrefix}`

export default [
  {
    path: setupPath,
    component: () => import('./views/main.vue'),
    meta: { moduleName },
    children: [
      {
        path: '',
        name: routeNamePrefix,
        component: () => import('./views/setup.vue'),
        meta: {},
      },
    ],
  },
]
