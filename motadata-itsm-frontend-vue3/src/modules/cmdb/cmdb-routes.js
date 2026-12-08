import configs from './config'
import Constants from '@constants'
import { useLicenseStore } from '@state/license/licenseStore'
import { usePreferenceStore } from '@state/preference/preferenceStore'
import { useCustomRulesStore } from '@state/custom-rules/customRulesStore'

const routePrefix = configs.routePrefix
const moduleName = configs.name
const routeNamePrefix = configs.routeNamePrefix

export default [
  {
    path: `/${routePrefix}/:ciType`,
    component: () => import('./views/main.vue'),
    meta: { moduleName, title: 'CMDB' },

    children: [
      {
        path: 'create',
        name: `${routeNamePrefix}.create`,
        component: () => import(/* webpackChunkName: "request" */ './views/create.vue'),
        meta: { title: 'Create CI' },
      },
      {
        path: '',
        name: routeNamePrefix,
        component: () => import(/* webpackChunkName: "asset" */ './views/list.vue'),
        meta: { title: 'CMDB' },
      },
      {
        path: ':id',
        name: `${routeNamePrefix}.view`,
        component: () => import(/* webpackChunkName: "request" */ './views/view.vue'),
        meta: { title: 'View CI' },
      },
    ],
  },
]
