import configs from '../config'

const routeNamePrefix = configs.routeNamePrefix

const serviceOpsSetupRoutes = [
  {
    path: '/serviceops-setup',
    name: routeNamePrefix,
    component: () => import('../views/index.vue'),
    meta: {
      layout: 'LoginLayout',
      public: false,
      title: 'ServiceOps Setup',
    },
  },
]

export default serviceOpsSetupRoutes
