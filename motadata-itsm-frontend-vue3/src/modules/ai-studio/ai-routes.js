const ContainerView = () => import('@/modules/ai-management/views/main.vue')

// Direct routes for AI Text Intelligence and Governance
// These are registered directly under setting without a parent module
export default [
  {
    path: 'ai-text-intelligence',
    component: ContainerView,
    meta: { moduleName: 'ai-text-intelligence', breadcrumbKey: 'ai' },
    children: [
      {
        path: '',
        name: 'admin.ai-text-intelligence',
        component: () =>
          import('@/modules/ai-management/views/ai-text-intelligence/text-intelligence.vue'),
        meta: {
          breadcrumbKey: 'ai_text_intelligence',
        },
      },
    ],
  },
  {
    path: 'governance',
    component: ContainerView,
    meta: { moduleName: 'governance', breadcrumbKey: 'ai' },
    children: [
      {
        path: '',
        name: 'admin.governance',
        component: () => import('@/modules/ai-management/views/governance/governance.vue'),
        meta: {
          breadcrumbKey: 'governance',
        },
      },
    ],
  },
]
