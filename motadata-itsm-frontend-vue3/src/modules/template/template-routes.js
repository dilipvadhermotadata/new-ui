import Constants from '@constants'
import config from './config'

const routeNamePrefix = config.routeNamePrefix

const allowedForms = [Constants.REQUEST, Constants.PROBLEM, Constants.CHANGE, Constants.RELEASE]

export default [
  {
    path: `${config.routePrefix}`,
    component: () => import('./views/main.vue'),
    meta: {
      moduleName: config.name,
      breadcrumbKey: 'template',
      titleFn(route, translator) {
        const moduleKey = route.query.type
        if (!moduleKey) return translator(config.name)
        return `${translator(moduleKey)} ${translator('management')}`
      },
    },
    beforeEnter(to, from, next) {
      const moduleName = to.query.type
      if (moduleName && allowedForms.indexOf(moduleName) === -1) {
        return next({ name: '404' })
      }
      next()
    },
    children: [
      {
        path: '',
        name: routeNamePrefix,
        component: () => import('./views/list.vue'),
        meta: {
          breadcrumbKey: 'template',
        },
      },
      {
        path: 'create',
        name: `${routeNamePrefix}.create`,
        component: () => import('./views/create.vue'),
      },
      {
        path: ':id',
        name: `${routeNamePrefix}.edit`,
        component: () => import('./views/edit.vue'),
      },
    ],
  },
]
