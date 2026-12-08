import configs from './config'

const ContainerView = () => import('@/modules/ai-management/views/main.vue')

const routePrefix = configs.routePrefix
const moduleName = configs.name
const routeNamePrefix = configs.routeNamePrefix

export default [
  {
    path: routePrefix,
    component: ContainerView,
    meta: { moduleName, breadcrumbKey: 'ai' },
    children: [
      {
        path: '',
        name: routeNamePrefix,
        component: () => import('@/modules/ai-management/views/ai-studio/ai-studio.vue'),
        meta: {
          breadcrumbKey: 'ai_studio',
        },
      },
      // Create Agent & Create Team routes disabled per requirement.
      // Re-enable by uncommenting this block.
      // {
      //   path: 'create',
      //   name: `${routeNamePrefix}.create`,
      //   component: () => import('@/modules/ai-management/views/ai-studio/create.vue'),
      //   meta: {
      //     breadcrumbKey: 'create_agent',
      //   },
      // },
      // {
      //   path: 'create-team',
      //   name: `${routeNamePrefix}.create-team`,
      //   component: () => import('@/modules/ai-management/views/ai-studio/create-team.vue'),
      //   meta: {
      //     breadcrumbKey: 'create_team',
      //   },
      // },
      {
        path: 'edit/:id',
        name: `${routeNamePrefix}.edit`,
        component: () => import('@/modules/ai-management/views/ai-studio/edit.vue'),
        meta: {
          breadcrumbKey: 'edit_agent',
          keepSidebar: true,
        },
      },
      {
        path: 'edit-team/:id',
        name: `${routeNamePrefix}.edit-team`,
        component: () => import('@/modules/ai-management/views/ai-studio/edit-team.vue'),
        meta: {
          breadcrumbKey: 'edit_team',
          keepSidebar: true,
        },
      },
      {
        path: 'view/:id',
        name: `${routeNamePrefix}.view`,
        component: () => import('@/modules/ai-management/views/ai-studio/view.vue'),
        meta: {
          breadcrumbKey: 'view_agent',
        },
      },
      {
        path: 'view-team/:id',
        name: `${routeNamePrefix}.view-team`,
        component: () => import('@/modules/ai-management/views/ai-studio/view-team.vue'),
        meta: {
          breadcrumbKey: 'view_team',
        },
      },
    ],
  },
]
