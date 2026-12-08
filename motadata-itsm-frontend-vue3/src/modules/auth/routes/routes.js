import { useAuthStore } from '@state/auth/authStore'
import { useModulesStore } from '@state/modulesStore'
import configs from '../config'

const routeNamePrefix = configs.routeNamePrefix

const authRoutes = [
  {
    path: '/',
    name: routeNamePrefix,
    component: () => import('../views/main.vue'),
    meta: {
      layout: 'LoginLayout',
      public: true,
    },
    beforeEnter: (to, from, next) => {
      const authStore = useAuthStore()
      const modulesStore = useModulesStore()

      // if user logged in and ask for approval through email
      if (to.name && to.name.indexOf('approvallink') >= 0) {
        return next()
      }
      if (to.name && to.name.indexOf('user-consent') >= 0) {
        return next()
      }
      // if user logged in and ask for reopen close request through email
      if (to.name && to.name.indexOf('requestlink') >= 0) {
        return next()
      }
      // If the user is already logged in
      if (authStore.loggedIn) {
        // check query params with login page to allow login route with already logged in session
        if (to.name === 'auth.login' && Object.keys(to.query).length) {
          next()
        } else {
          // Redirect to the dashboard
          next(modulesStore.getModuleRoute('dashboard'))
        }
      } else {
        // Continue to the requested page
        next()
      }
    },
    children: [
      {
        path: 'login',
        name: `${routeNamePrefix}.login`,
        component: () => import('../views/Login.vue'),
        meta: {
          public: true,
          title: 'Login',
        },
      },
      {
        path: 'login/two-factor-authentication',
        name: `${routeNamePrefix}.2fa-login`,
        component: () => import('../views/two-factor-auth-login.vue'),
        meta: {
          public: true,
          title: 'Login',
        },
      },
      {
        path: 'login/multi-factor-authentication-enroll',
        name: `${routeNamePrefix}.mfa-enroll`,
        component: () => import('../views/multi-factor-auth-enroll.vue'),
        meta: {
          public: true,
          title: 'Login',
        },
      },
      {
        path: 'login/multi-factor-authentication',
        name: `${routeNamePrefix}.mfa-login`,
        component: () => import('../views/multi-factor-auth-login.vue'),
        meta: {
          public: true,
          title: 'Login',
        },
      },
      {
        path: 'login/multi-factor-authentication-recovery',
        name: `${routeNamePrefix}.mfa-recovery`,
        component: () => import('../views/multi-factor-auth-recovery.vue'),
        meta: {
          public: true,
          title: 'Login',
        },
      },
      {
        path: 'login/multi-factor-authentication-reset',
        name: `${routeNamePrefix}.mfa-reset`,
        component: () => import('../views/multi-factor-auth-reset.vue'),
        meta: {
          public: true,
          title: 'Login',
        },
      },
      {
        path: 'signup',
        name: `${routeNamePrefix}.signup`,
        component: () => import('../views/signup.vue'),
        meta: {
          public: true,
          title: 'Register',
        },
      },
      {
        path: 'on-boarding-signup',
        name: `${routeNamePrefix}.on-boarding-signup`,
        component: () => import('../views/signup/technician-signup.vue'),
        meta: {
          public: true,
          title: 'Technician Signup',
        },
      },
      {
        path: 'register-tenant',
        name: `${routeNamePrefix}.register-tenant`,
        component: () => import('../views/register-tenant.vue'),
        meta: {
          public: true,
          title: 'Register Tenant',
        },
      },
      {
        path: 'approvallink',
        name: `${routeNamePrefix}.approvallink`,
        component: () => import('../views/approval-page.vue'),
        meta: {
          public: true,
          title: 'Approval',
        },
      },
      {
        path: 'requestlink',
        name: `${routeNamePrefix}.requestlink`,
        component: () => import('../views/request-page.vue'),
        meta: {
          public: true,
          title: 'Request',
        },
      },
      {
        path: 'forgot-password',
        name: `${routeNamePrefix}.forgot-password`,
        component: () => import('../views/forgot-password.vue'),
        meta: {
          public: true,
          title: 'Forgot Password',
        },
      },
      {
        path: 'reset-password',
        name: `${routeNamePrefix}.reset-password`,
        component: () => import('../views/reset-password.vue'),
        meta: {
          public: true,
          title: 'Reset Password',
        },
      },
      {
        path: 'change-password',
        name: `${routeNamePrefix}.change-password-for-requester`,
        component: () => import('../views/change-password-for-requester.vue'),
        meta: {
          public: true,
          title: 'Change Password',
        },
      },
      {
        path: 'sso-login',
        name: `${routeNamePrefix}.sso-login`,
        component: () => import('../views/sso-login-page.vue'),
        meta: {
          public: true,
          title: 'SSO Login',
        },
      },
      {
        path: 'user-consent',
        name: `${routeNamePrefix}.user-consent`,
        component: () => import('../views/user-consent.vue'),
        meta: {
          public: false,
          title: 'User Consent',
        },
      },
    ],
  },
]

export default authRoutes
