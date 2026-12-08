import { createRouter as createVueRouter, createWebHistory } from 'vue-router'
import { useAuthComputed, useAuthMethods } from '@/state/auth/helpers'
import getRoutes from './routes'
import NProgress from 'nprogress/nprogress'
import { useModulesStore } from '@/state/modulesStore'
import { recordAppRoute, recordShellOrigin } from '@/composables/useLastAppRoute'
import 'nprogress/nprogress.css'

NProgress.configure({ showSpinner: false })

// Module-level router instance for access outside Vue components
let routerInstance = null

export function createRouter(pinia) {
  const router = createVueRouter({
    history: createWebHistory(),
    routes: getRoutes(pinia),
    scrollBehavior(to, from, savedPosition) {
      return savedPosition || { top: 0 }
    },
  })

  // Admin sidebar selects tabs via query (e.g. ?type=request). Drilling into a
  // create/edit child and returning often drops that query, so the page lands on its
  // default tab and the sidebar loses its highlight. Remember each admin section's last
  // query keyed by path, then restore it when returning from one of its child routes.
  const adminSectionQuery = new Map()

  router.beforeEach((to, from, next) => {
    if (
      to.path.startsWith('/admin') &&
      Object.keys(to.query).length === 0 &&
      from.path.startsWith(`${to.path}/`) && // returning from a child/drill-down
      adminSectionQuery.has(to.path)
    ) {
      return next({ path: to.path, query: adminSectionQuery.get(to.path), replace: true })
    }
    next()
  })

  router.beforeEach(async (to, from, next) => {
    // Use helpers instead of direct store access - matches Vue 3 pattern
    const { loggedIn } = useAuthComputed()
    const { validate } = useAuthMethods()
    const modulesStore = useModulesStore()

    // const isAdminRoute = to.path.startsWith('/admin')
    // if (isAdminRoute) {
    //   window.location.href = to.fullPath
    //   return // Stop navigation guard execution
    // }
    // // Check if auth is required on this route (including nested routes) - like Vue 2
    const requiresAuth = !to.meta.public

    // If auth isn't required for the route, just continue - like Vue 2
    // Skip NProgress for public routes (like chart-render) to avoid showing loader in screenshots
    if (!requiresAuth) {
      return next()
    }

    // Start progress bar on navigation (skip very first load where from.name is null)
    // Only start for authenticated routes to avoid showing loader in screenshots
    if (from.name !== null) {
      NProgress.start()
    }

    // If auth is required and the user is logged in... - like Vue 2
    if (loggedIn.value) {
      // Validate the local user token... - like Vue 2
      try {
        const validUser = await validate()
        // Then continue if the token still represents a valid user,
        // otherwise redirect to login - like Vue 2
        if (validUser) {
          return next()
        } else {
          return next(
            modulesStore.getModuleRoute('auth', 'login', {
              query: { redirectFrom: to.fullPath },
            })
          )
        }
      } catch (error) {
        // If validation fails, redirect to login
        return next(
          modulesStore.getModuleRoute('auth', 'login', {
            query: { redirectFrom: to.fullPath },
          })
        )
      }
    }

    // If auth is required and the user is NOT currently logged in,
    // redirect to login - like Vue 2
    return next(
      modulesStore.getModuleRoute('auth', 'login', {
        query: { redirectFrom: to.fullPath },
      })
    )
  })

  // beforeResolve hook chain to support route meta.beforeResolve like Vue 2
  router.beforeResolve(async (to, from, next) => {
    // Latch the shell (admin vs technician portal) for routes that live in both, before
    // the layout evaluates which sidebar to render for `to`.
    recordShellOrigin(to, from)
    try {
      for (const route of to.matched) {
        await new Promise((resolve, reject) => {
          if (route.meta && route.meta.beforeResolve) {
            route.meta.beforeResolve(to, from, (...args) => {
              if (args.length) {
                // If redirecting to same route, complete progress
                if (from.name === args[0].name) {
                  NProgress.done()
                }
                next(...args)
                reject(new Error('Redirected'))
              } else {
                resolve()
              }
            })
          } else {
            resolve()
          }
        })
      }
    } catch (e) {
      return // redirected
    }
    next()
  })

  // TFS-42935 M1: a failed lazy route import aborts navigation without afterEach, leaving the bar stuck.
  router.onError(() => NProgress.done())

  router.afterEach((to) => {
    // Remember the active query for admin sections so it can be restored on return
    // from a drill-down (see the restore guard above).
    // A query-less visit clears it: Roles and Project Roles (?moduleName=project)
    // share /admin/roles, so a stale query would send Roles' back link to Project Roles.
    if (to.path.startsWith('/admin/')) {
      if (Object.keys(to.query).length) {
        adminSectionQuery.set(to.path, { ...to.query })
      } else {
        adminSectionQuery.delete(to.path)
      }
    }

    // Track the last app (non-admin) route so the admin sidebar's "Back to App" can
    // return the user to where they left off instead of the dashboard.
    recordAppRoute(to, useAuthComputed().loggedIn.value)

    // Only complete progress bar if it was started (i.e., for authenticated routes)
    // Skip for public routes to avoid showing loader in screenshots
    if (!to.meta.public) {
      NProgress.done()
    }
  })

  // Store the router instance for access outside Vue components
  routerInstance = router

  return router
}

// Getter for router instance - use this instead of passing router through chart data
export function getRouter() {
  return routerInstance
}
