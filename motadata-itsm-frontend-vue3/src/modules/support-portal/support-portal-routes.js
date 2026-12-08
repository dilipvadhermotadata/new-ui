import lazyLoadView from '@router/lazy-loader'
import configs from './config'

const routePrefix = configs.routePrefix

const moduleName = configs.name

const routeNamePrefix = configs.routeNamePrefix

export default [
  {
    path: `/${routePrefix}`,
    component: () => import('./views/main.vue'),
    meta: { moduleName, layout: 'SupportPortalLayout' },
    children: [
      {
        path: '',
        name: routeNamePrefix,
        component: () => import('./views/landing.vue'),
        meta: {
          public: true,
        },
      },
      {
        path: 'home',
        name: `${routeNamePrefix}.home`,
        component: () => import('./views/home.vue'),
        meta: {
          public: true,
        },
      },
      {
        path: 'request',
        name: `${routeNamePrefix}.my-requests`,
        component: () => import('./views/my-requests.vue'),
      },
      {
        path: 'request/create',
        name: `${routeNamePrefix}.create-request`,
        component: () => import('./views/create-request.vue'),
        meta: {
          public: true,
        },
      },
      {
        path: 'self-service',
        name: `${routeNamePrefix}.self-service`,
        component: () => import('./views/self-service.vue'),
        meta: {
          public: true,
        },
      },
      {
        path: 'question-answer-portal',
        name: `${routeNamePrefix}.question-answer-portal`,
        component: () => import('./views/question-answer-portal.vue'),
        meta: {
          public: true,
        },
      },
      {
        path: 'reset-password',
        name: `${routeNamePrefix}.reset-password`,
        component: () => import('./views/reset-password.vue'),
        meta: {
          public: true,
        },
      },
      {
        path: 'request/:id',
        name: `${routeNamePrefix}.view-request`,
        component: () => import('./views/request-view.vue'),
      },
      {
        path: 'asset',
        name: `${routeNamePrefix}.my-assets`,
        component: () => import('./views/my-assets.vue'),
      },
      {
        path: 'asset/:assetType',
        name: `${routeNamePrefix}.assets`,
        component: () => import('./views/my-assets-list.vue'),
      },
      {
        path: 'ci',
        name: `${routeNamePrefix}.my-ci`,
        component: () => import('@/modules/cmdb/views/myci-list.vue'),
      },
      {
        path: 'knowledge',
        name: `${routeNamePrefix}.all-articles`,
        component: () => import('./views/all-articles.vue'),
        meta: {
          public: true,
        },
      },
      {
        path: 'knowledge/:id',
        name: `${routeNamePrefix}.read`,
        component: () => import('./views/read-article.vue'),
        meta: {
          public: true,
        },
      },
      {
        path: 'request-service',
        name: `${routeNamePrefix}.service-list`,
        component: () => import('./views/service-list.vue'),
        meta: {
          breadcrumbKey: 'service',
          public: true,
        },
      },
      {
        path: 'request-service/:id',
        name: `${routeNamePrefix}.request-service`,
        component: () => import('./views/request-service.vue'),
        meta: {
          breadcrumbKey: 'service',
          public: true,
        },
      },
      {
        path: 'my-approval',
        name: `${routeNamePrefix}.my-approvals`,
        component: () => import('./views/my-approval-list.vue'),
        meta: {},
      },
      {
        path: 'my-approval/:id',
        name: `${routeNamePrefix}.view-approval`,
        component: () => import('./views/approval-detail.vue'),
        meta: {},
      },
      {
        path: 'my-team',
        name: `${routeNamePrefix}.my-team`,
        component: () => import('./views/my-team-list.vue'),
        meta: {},
      },
      {
        path: 'announcements',
        name: `${routeNamePrefix}.announcements`,
        component: () => import('./views/all-announcements.vue'),
        meta: {
          public: true,
        },
      },
      {
        path: 'change',
        name: `${routeNamePrefix}.my-changes`,
        component: () => import('./views/my-changes.vue'),
      },
      {
        path: 'change/:id',
        name: `${routeNamePrefix}.view-change`,
        component: () => import('./views/change-view.vue'),
      },
      {
        path: 'import-csv-list',
        name: `${routeNamePrefix}.import-csv-list`,
        component: () => import('./views/import-csv-list.vue'),
      },
      {
        path: 'chat-history',
        name: `${routeNamePrefix}.chat-history`,
        component: () => import('./views/my-chat-history.vue'),
      },
      {
        path: 'project',
        name: `${routeNamePrefix}.project`,
        component: () => import('../project/views/project-requester-list.vue'),
        meta: {},
      },
      {
        path: 'project/create',
        name: `${routeNamePrefix}.create-project`,
        component: () => import('../project/views/create.vue'),
        meta: {},
      },
      {
        path: 'project/edit/:id',
        name: `${routeNamePrefix}.edit-project`,
        component: () => import('../project/views/edit-planning.vue'),
      },
      {
        path: 'project/:id',
        name: `${routeNamePrefix}.view-project`,
        component: () => import('../project/views/view.vue'),
      },
      {
        path: 'import-csv-batch/:moduleName',
        name: `${routeNamePrefix}.import-csv-batch`,
        component: () => import('../import-csv-batch/views/list.vue'),
      },
      {
        path: 'my-tasks',
        name: `${routeNamePrefix}.my-tasks`,
        component: () => import('./views/task-list-view.vue'),
      },
      {
        path: 'my-tasks/create',
        name: `${routeNamePrefix}.create-task`,
        component: () => import('./views/task-create.vue'),
      },
      {
        path: 'my-tasks/edit/:id',
        name: `${routeNamePrefix}.edit-task`,
        component: () => import('./views/task-edit.vue'),
      },
      {
        path: 'my-tasks/:id',
        name: `${routeNamePrefix}.view-task`,
        component: () => import('../my-tasks/views/view.vue'),
      },
    ],
  },
]
