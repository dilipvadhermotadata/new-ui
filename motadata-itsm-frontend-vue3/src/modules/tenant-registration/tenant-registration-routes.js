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
        path: 'register',
        name: `${routeNamePrefix}.register-tenant`,
        component: () => import('./views/register-tenant.vue'),
        meta: {
          public: true,
        },
      },
      {
        path: 'activate',
        name: `${routeNamePrefix}.activate-tenant`,
        component: () => import('./views/activate-tenant.vue'),
        meta: {
          public: true,
        },
      },
    ],
  },
]
