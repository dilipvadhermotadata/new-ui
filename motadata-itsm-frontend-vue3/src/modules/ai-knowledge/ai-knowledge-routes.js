import configs from './config'

const ContainerView = () => import('@/modules/ai-management/views/main.vue')

const routePrefix = configs.routePrefix
const moduleName = configs.name
const routeNamePrefix = configs.routeNamePrefix

export default [
  {
    path: routePrefix,
    component: ContainerView,
    meta: { moduleName, breadcrumbKey: 'ai', nonLinked: true },
    children: [
      {
        path: '',
        name: routeNamePrefix,
        component: () => import('@/modules/ai-management/views/knowledge/knowledge.vue'),
        meta: {
          breadcrumbKey: 'knowledge_collection',
          nonLinked: true,
        },
      },
      {
        path: ':id',
        name: `${routeNamePrefix}.knowledge-detail`,
        component: () => import('@/modules/ai-management/views/knowledge/knowledge-detail.vue'),
        meta: {
          breadcrumbKey: 'knowledge_collection',
          nonLinked: true,
          keepSidebar: true,
          sectionItemKey: 'knowledge',
        },
      },
      {
        path: ':folderId/collection/:id',
        name: `${routeNamePrefix}.collection-element`,
        component: () =>
          import('@/modules/ai-management/views/knowledge/collection-element-view.vue'),
        meta: {
          breadcrumbKey: 'knowledge_collection',
          nonLinked: true,
          keepSidebar: true,
        },
      },
    ],
  },
]
