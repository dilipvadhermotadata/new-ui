import config from './config'

const routeNamePrefix = config.routeNamePrefix

export default [
  {
    path: `${config.routePrefix}`,
    component: () => import('./views/main.vue'),
    redirect: { name: `${routeNamePrefix}.department` },
    meta: {
      moduleName: config.name,
      titleFn(route, translator) {
        if (route.path.indexOf('task-type') >= 0) {
          return `${translator('task')} ${translator('management')}`
        }
        return `${translator('organization')}`
      },
      nonLinked: true,
    },
    children: [
      {
        path: 'department',
        name: `${routeNamePrefix}.department`,
        component: () => import('./views/department-list.vue'),
        meta: {
          breadcrumbKey: 'department',
        },
      },
      {
        path: 'location',
        name: `${routeNamePrefix}.location`,
        component: () => import('./views/location-list.vue'),
        meta: {
          breadcrumbKey: 'location',
        },
      },
      {
        path: 'priority',
        name: `${routeNamePrefix}.priority`,
        component: () => import('./views/priority-list.vue'),
        meta: {
          breadcrumbKey: 'priority',
        },
      },
      {
        path: 'impact',
        name: `${routeNamePrefix}.impact`,
        component: () => import('./views/impact-list.vue'),
        meta: {
          breadcrumbKey: 'impact',
        },
      },
      {
        path: 'urgency',
        name: `${routeNamePrefix}.urgency`,
        component: () => import('./views/urgency-list.vue'),
        meta: {
          breadcrumbKey: 'urgency',
        },
      },
      {
        path: 'announcements',
        name: `${routeNamePrefix}.announcement`,
        component: () => import('./views/announcement-list.vue'),
        meta: {
          breadcrumbKey: 'announcement',
        },
      },
      {
        path: 'branding',
        name: `${routeNamePrefix}.branding`,
        component: () => import('./views/branding.vue'),
        meta: {
          breadcrumbKey: 'branding',
        },
      },
      {
        path: 'task-type',
        name: `${routeNamePrefix}.task-type`,
        component: () => import('./views/task-type-list.vue'),
        meta: {
          breadcrumbKey: 'task_type',
        },
      },
      {
        path: 'account',
        name: `${routeNamePrefix}.account`,
        component: () => import('./views/account.vue'),
        meta: {
          breadcrumbKey: 'account',
        },
      },
      {
        path: 'system-preference',
        name: `${routeNamePrefix}.system-preference`,
        component: () => import('./views/system-preference.vue'),
        meta: {
          breadcrumbKey: 'system_preference',
        },
      },
      {
        path: 'security',
        name: `${routeNamePrefix}.security`,
        component: () => import('./views/security.vue'),
        meta: {
          breadcrumbKey: 'security',
        },
      },
      {
        path: 'msp',
        name: `${routeNamePrefix}.msp`,
        component: () => import('./views/msp.vue'),
        meta: {
          breadcrumbKey: 'msp',
        },
      },
      {
        path: 'tenant-management',
        name: `${routeNamePrefix}.tenant-management`,
        component: () => import('./views/tenant-management-list.vue'),
        meta: {
          breadcrumbKey: 'tenant_management',
        },
      },
      {
        path: 'privacy-setting',
        name: `${routeNamePrefix}.privacy-setting`,
        component: () => import('./views/privacy-setting.vue'),
        meta: {
          breadcrumbKey: 'privacy_setting',
        },
      },
      {
        path: 'leave-management',
        name: `${routeNamePrefix}.leave-management`,
        component: () => import('./views/leave-management/leave-management.vue'),
        meta: {
          breadcrumbKey: 'leave_management',
        },
      },
      {
        path: 'proxy-server-config',
        name: `${routeNamePrefix}.proxy-server-config`,
        component: () => import('./views/proxy-server-config-view.vue'),
        meta: {
          titleFn(_, translator, pluralTranslator) {
            return `${pluralTranslator('proxy')} ${pluralTranslator(
              'server'
            )} ${translator('configuration')}`
          },
        },
      },
      {
        path: 'digital-signature',
        name: 'digital-signature-provider',
        component: () => import('@/modules/digital-signature/views/digital-signature-layout.vue'),
        props: { moduleName: 'digital-signature', initialTab: 'provider' },
        meta: {
          breadcrumbKey: 'digital_signature',
        },
      },
      {
        path: 'digital-signature/template/builder/:id?',
        name: 'digital-signature-template-builder',
        component: () => import('@/modules/digital-signature/views/template-builder.vue'),
        props: true,
        meta: {
          breadcrumbKey: 'template_builder',
        },
      },
    ],
  },
]
