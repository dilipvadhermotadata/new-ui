import configs from './config'

const moduleName = configs.name
const routeNamePrefix = configs.routeNamePrefix

export default [
  {
    path: `${configs.routePrefix}`,
    component: () => import('./views/main.vue'),
    meta: { moduleName, breadcrumbKey: 'os_deployment', nonLinked: true },
    children: [
      {
        path: 'deployment',
        name: `${routeNamePrefix}.deployment-list`,
        component: () => import('./views/deployment/list.vue'),
        meta: {
          titleFn(_, translator) {
            return `${translator('deployment')}`
          },
          descriptionFn(_, translator) {
            return translator('os_deployment_desc')
          },
        },
      },
      {
        path: 'deployment/create',
        name: `${routeNamePrefix}.deployment-create`,
        component: () => import('./views/deployment/create.vue'),
        meta: {
          breadcrumbKey: 'create_deployment',
        },
      },
      {
        path: 'deployment/:id',
        name: `${routeNamePrefix}.deployment-detail`,
        component: () => import('./views/deployment/view.vue'),
      },
      {
        path: 'images',
        name: `${routeNamePrefix}.image-list`,
        component: () => import('./views/images/list.vue'),
        meta: {
          breadcrumbKey: 'images',
          descriptionFn(_, translator) {
            return translator('os_deployment_images_desc')
          },
        },
      },
      {
        path: 'images/add',
        name: `${routeNamePrefix}.image-add`,
        component: () => import('./views/images/add.vue'),
        meta: {
          breadcrumbKey: 'image',
        },
      },
    ],
  },
]
