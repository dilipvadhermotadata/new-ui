import { useModulesStore } from '../state/modulesStore'

export default function getRoutes(pinia) {
  const modulesStore = useModulesStore(pinia)
  const moduleRoutes = modulesStore.availableModules.flatMap((mod) => mod.getRoutes())

  return [
    // Root redirect - this should come BEFORE module routes to have priority (like Vue 2)
    {
      path: '/',
      name: 'home',
      redirect: '/support-portal/home',
      meta: { layout: 'Layout' },
    },
    {
      path: '/report-chart-render',
      name: 'report-chart-render',
      component: () => import('@views/renderer/chart-render.vue'),
      meta: {
        public: true,
        layout: 'LoginLayout',
      },
    },
    {
      path: '/dashboard-chart-render',
      name: 'dashboard-chart-render',
      component: () => import('@views/renderer/dashboard-chart-render.vue'),
      meta: {
        public: true,
        layout: 'LoginLayout',
      },
    },
    {
      path: '/survey-response-chart-render',
      name: 'survey-response-chart-render',
      component: () => import('@views/renderer/survey-response-chart-render.vue'),
      meta: {
        public: true,
        layout: 'LoginLayout',
      },
    },
    // User landing view - universal redirection route
    {
      path: '/:moduleName/view/:id',
      name: 'user-landing-view',
      component: () => import('@views/renderer/user-landing-view.vue'),
      meta: {
        public: true,
        layout: 'LoginLayout',
      },
    },
    {
      path: '/mobile-captcha-renderer',
      name: 'mobile-captcha-renderer',
      component: () => import('@views/renderer/mobile-captcha-renderer.vue'),
      meta: {
        public: true,
        layout: 'LoginLayout',
      },
    },

    // OAuth callback route
    {
      path: '/oauth/callback',
      name: 'oauth-callback',
      component: () => import('@views/renderer/oauth-callback.vue'),
      meta: {
        public: true,
        layout: 'LoginLayout',
      },
    },

    // Print barcode route
    {
      path: '/print-barcode',
      name: 'print-barcode',
      component: () => import('@views/renderer/print-barcode.vue'),
      meta: {
        public: true,
        layout: 'LoginLayout',
      },
    },
    {
      path: '/print-qrcode',
      name: 'print-qrcode',
      component: () => import('@/views/renderer/print-qrcode.vue'),
      meta: {
        public: true,
        layout: 'LoginLayout',
      },
    },

    // Module routes (includes auth routes)
    ...moduleRoutes,

    // Error pages
    {
      path: '/upgrade',
      name: 'upgrade-plan',
      component: () => import('@views/errors/_404.vue'),
      meta: {
        public: true,
        layout: 'LoginLayout',
      },
      // Allows props to be passed to the 404 page through route
      // params, such as `resource` to define what wasn't found.
      props: true,
    },
    {
      path: '/500',
      name: '500',
      component: () => import('@views/errors/_500.vue'),
      meta: {
        public: true,
        layout: 'LoginLayout',
      },
      // Allows props to be passed to the 404 page through route
      // params, such as `resource` to define what wasn't found.
      props: true,
    },
    {
      path: '/404',
      name: '404',
      component: () => import('@views/errors/_404.vue'),
      meta: {
        public: true,
        layout: 'LoginLayout',
        title: '404 Not Found',
      },
    },
    {
      path: '/200',
      name: '200',
      component: () => import('@views/errors/_200.vue'),
      meta: {
        public: true,
        layout: 'LoginLayout',
      },
      // Allows props to be passed to the 404 page through route
      // params, such as `resource` to define what wasn't found.
      props: true,
    },
    // Catch all route
    {
      path: '/:pathMatch(.*)*',
      redirect: '/404',
    },
  ]
}
