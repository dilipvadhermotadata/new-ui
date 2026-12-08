import config from './config'
import Constants from '@/constants'

const routeNamePrefix = config.routeNamePrefix

const allowedForms = [
  Constants.REQUEST,
  Constants.PROBLEM,
  Constants.CHANGE,
  Constants.RELEASE,
  Constants.ASSET,
]

export default [
  {
    path: `${config.routePrefix}`,
    component: () => import('./views/main.vue'),
    meta: {
      moduleName: config.name,
      breadcrumbKey: config.name,
      titleFn(route, translator) {
        return `${translator(route.query.type || config.name)} ${translator('management')}`
      },
    },
    beforeEnter(to, from, next) {
      if (to.query.type && allowedForms.indexOf(to.query.type) === -1) {
        return next({ name: '404' })
      }
      next()
    },
    children: [
      {
        path: '',
        name: routeNamePrefix,
        component: () => import('./views/category-list.vue'),
        meta: {
          breadcrumbKey: 'category',
        },
      },
    ],
  },
]
