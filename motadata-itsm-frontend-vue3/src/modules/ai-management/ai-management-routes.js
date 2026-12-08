import configs from './config'

const routePrefix = configs.routePrefix
const moduleName = configs.name
const routeNamePrefix = configs.routeNamePrefix

export default [
  {
    path: `/${routePrefix}`,
    component: () => import('./views/main.vue'),
    meta: { moduleName, breadcrumbKey: 'ai' },
    // children: [
    //   // {
    //   //   path: 'ai-models',
    //   //   name: `${routeNamePrefix}.ai-models`,
    //   //   component: () => import('./views/ai-models/list.vue'),
    //   //   meta: {
    //   //     breadcrumbKey(_, __, pluralTranslator) {
    //   //       return `${pluralTranslator('ai_model', 2)}`
    //   //     },
    //   //   },
    //   // },
    //   // {
    //   //   path: 'ai-models/create',
    //   //   name: `${routeNamePrefix}.create`,
    //   //   component: () => import('./views/ai-models/create.vue'),
    //   // },
    //   // {
    //   //   path: 'ai-models/edit/:id',
    //   //   name: `${routeNamePrefix}.edit`,
    //   //   component: () => import('./views/ai-models/edit.vue'),
    //   //   meta: {
    //   //     breadcrumbKey: 'edit_ai_model',
    //   //   },
    //   // },
    //   // {
    //   //   path: 'ai-similarity',
    //   //   name: `${routeNamePrefix}.ai-similarity`,
    //   //   component: () => import('./views/ai-similarity/similarity-config.vue'),
    //   //   meta: {
    //   //     breadcrumbKey: 'ai_similarity',
    //   //   },
    //   // },
    //   {
    //     path: "ai-text-intelligence",
    //     name: `${routeNamePrefix}.ai-text-intelligence`,
    //     component: () =>
    //       import("./views/ai-text-intelligence/text-intelligence.vue"),
    //     meta: {
    //       breadcrumbKey: "ai_text_intelligence",
    //     },
    //   },
    // ],
    children: [
      //   {
      //   path: 'ai-studio',
      //   name: `${routeNamePrefix}.ai-studio`,
      //   component: () =>  import("./views/ai-studio/ai-studio.vue"),
      //   meta: {
      //     breadcrumbKey: "ai_studio",
      //   },
      // },
      // {
      //   path: 'ai-text-intelligence',
      //   name: `${routeNamePrefix}.ai-text-intelligence`,
      //   component: () => import("./views/ai-text-intelligence/text-intelligence.vue"),
      //   meta: {
      //     breadcrumbKey: "ai_text_intelligence",
      //   },
      // },
      // {
      //   path: 'governance',
      //   name: `${routeNamePrefix}.governance`,
      //   component: () => import("./views/governance/governance.vue"),
      //   meta: {
      //     breadcrumbKey: "governance",
      //   },
      // },
      // {
      //   path: 'knowledge',
      //   name: `${routeNamePrefix}.knowledge`,
      //   component: () => import("./views/knowledge/knowledge.vue"),
      //   meta: {
      //     breadcrumbKey: "knowledge",
      //   },
      // },
      // {
      //   path: 'knowledge/:id',
      //   name: `${routeNamePrefix}.knowledge-detail`,
      //   component: () => import("./views/knowledge/knowledge-detail.vue"),
      //   meta: {
      //     breadcrumbKey: "knowledge",
      //   },
      // },
      // {
      //   path: 'knowledge/:folderId/collection/:id',
      //   name: `${routeNamePrefix}.collection-element`,
      //   component: () => import("./views/knowledge/collection-element-view.vue"),
      //   meta: {
      //     breadcrumbKey: "knowledge",
      //   },
      // },
      // {
      //   path: "create",
      //   name: `${routeNamePrefix}.create`,
      //   component: () => import("./views/ai-studio/create.vue"),
      // },
      // {
      //   path: "create-team",
      //   name: `${routeNamePrefix}.create-team`,
      //   component: () => import("./views/ai-studio/create-team.vue"),
      //   meta: {
      //     breadcrumbKey: "create_team",
      //   },
      // },
      // {
      //   path: "edit/:id",
      //   name: `${routeNamePrefix}.edit`,
      //   component: () => import("./views/ai-studio/edit.vue"),
      //   meta: {
      //     breadcrumbKey: "edit_agent",
      //   },
      // },
      // {
      //   path: "edit-team/:id",
      //   name: `${routeNamePrefix}.edit-team`,
      //   component: () => import("./views/ai-studio/edit-team.vue"),
      //   meta: {
      //     breadcrumbKey: "edit_team",
      //   },
      // },
      // {
      //   path: "view/:id",
      //   name: `${routeNamePrefix}.view`,
      //   component: () => import("./views/ai-studio/view.vue"),
      //   meta: {
      //     breadcrumbKey: "view_agent",
      //   },
      // },
    ],
  },
]
