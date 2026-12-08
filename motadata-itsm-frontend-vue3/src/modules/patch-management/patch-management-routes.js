import config from './config'

const routeNamePrefix = config.routeNamePrefix

export default [
  {
    path: `${config.routePrefix}`,
    component: () => import('./views/main.vue'),
    redirect: () => ({ name: `${routeNamePrefix}.patch-settings` }),
    meta: {
      moduleName: config.name,
      breadcrumbKey: 'patch_management',
      nonLinked: true,
    },
    children: [
      {
        path: 'patch-settings',
        name: `${routeNamePrefix}.patch-settings`,
        component: () => import('./views/patch-administration.vue'),
        meta: {
          titleFn(_, translator, pluralTranslator) {
            return pluralTranslator('patch_administration')
          },
        },
      },
      {
        path: 'deployment-management',
        name: `${routeNamePrefix}.deployment-management`,
        component: () => import('./views/deployment-management.vue'),
        meta: {
          titleFn(_, translator, pluralTranslator) {
            return pluralTranslator('deployment_management')
          },
        },
      },
      {
        path: 'deployment-policy',
        name: `${routeNamePrefix}.deployment-policy`,
        component: () => import('./views/deployment-policy-configuration/list.vue'),
        meta: {
          titleFn(_, translator, pluralTranslator) {
            return pluralTranslator('deployment_policy')
          },
        },
      },
      {
        path: 'system-health-settings',
        name: `${routeNamePrefix}.system-health-settings`,
        component: () => import('./views/system-health-settings.vue'),
        meta: {
          titleFn(_, translator, pluralTranslator) {
            return pluralTranslator('system_health_settings')
          },
        },
      },
      {
        path: 'create-computer-groups',
        name: `${routeNamePrefix}.create-computer-groups`,
        component: () => import('./views/create-computer-groups.vue'),
        meta: {},
      },
      {
        path: 'edit-computer-groups/:id',
        name: `${routeNamePrefix}.edit-computer-groups`,
        component: () => import('./views/create-computer-groups.vue'),
        meta: {},
      },
      {
        path: 'red-hat-patch-settings',
        name: `${routeNamePrefix}.red-hat-patch-settings`,
        component: () => import('./views/red-hat-patch-settings.vue'),
        meta: {
          titleFn(_, translator, pluralTranslator) {
            return pluralTranslator('red_hat_patch_settings')
          },
        },
      },
    ],
  },
]
