import { useAuthStore } from '@/state/auth/authStore'
import config from './config'

const routePrefix = config.routePrefix
const moduleName = config.name
const routeNamePrefix = config.routeNamePrefix

export default [
  {
    path: `/${routePrefix}`,
    component: () => import('./views/main.vue'),
    meta: {
      moduleName,
      public: true,
      beforeResolve(routeTo, routeFrom, next) {
        const authStore = useAuthStore()
        // If the user is not logged in and no mid query param
        if (!authStore.loggedIn && !routeTo.query.mid) {
          // Redirect to login
          next({ name: 'auth.login' })
        } else {
          // Continue to the dashboard
          next()
        }
      },
    },
    children: [
      {
        path: '',
        name: `${routeNamePrefix}`,
        component: () => import('./views/dashboard.vue'),
      },
      {
        path: 'all',
        name: `${routeNamePrefix}.list`,
        redirect: '/dashboard',
      },
      {
        path: 'edit/:id',
        name: `${routeNamePrefix}.edit`,
        component: () => import('./views/edit.vue'),
      },
      {
        path: 'managedashboard',
        name: `${routeNamePrefix}.managedashboard`,
        component: () => import('./views/manage-dashboard.vue'),
      },
      {
        path: 'announcements',
        name: `${routeNamePrefix}.announcements`,
        component: () => import('./views/all-announcements.vue'),
      },
      {
        path: 'view/:type/:id',
        name: `${routeNamePrefix}.view-kpi-widget`,
        component: () => import('./views/kpi-widget-viewer.vue'),
      },
      {
        path: 'view-shortcut/:id',
        name: `${routeNamePrefix}.view-shortcut`,
        component: () => import('./views/shortcut-viewer.vue'),
      },
    ],
  },
]
