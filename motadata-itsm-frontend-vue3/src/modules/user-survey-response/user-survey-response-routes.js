import configs from './config'

const routePrefix = configs.routePrefix
const moduleName = configs.name
const routeNamePrefix = configs.routeNamePrefix

export default [
  {
    path: `/${routePrefix}`,
    component: () => import('./views/main.vue'),
    meta: { moduleName, layout: 'LoginLayout' },
    children: [
      {
        path: '',
        name: routeNamePrefix,
        meta: {
          public: true,
        },
        component: () => import('./views/survey-response-page.vue'),
      },
    ],
  },
]
