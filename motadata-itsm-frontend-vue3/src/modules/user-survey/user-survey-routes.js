import config from './config'

const routeNamePrefix = config.routeNamePrefix

export default [
  {
    path: `${config.routePrefix}`,
    component: () => import('./views/main.vue'),
    meta: {
      moduleName: config.name,
      breadcrumbKey: config.name,
      titleFn(route, translator) {
        return translator('user_survey')
      },
      nonLinked: true,
    },
    children: [
      {
        path: '',
        name: routeNamePrefix,
        component: () => import('./views/list.vue'),
        meta: {},
      },
      {
        path: 'schedule-survey',
        name: `${routeNamePrefix}.schedule-survey`,
        component: () => import('./components/schedule-survey/list.vue'),
        meta: {
          titleFn(_, translator, pluralTranslator) {
            return pluralTranslator('schedule_survey')
          },
        },
      },
      {
        path: 'schedule-survey-form/:id',
        name: `${routeNamePrefix}.schedule-survey-form`,
        component: () => import('./components/schedule-survey/survey-form-design.vue'),
      },
      {
        path: 'create-schedule-survey',
        name: `${routeNamePrefix}.create-schedule-survey`,
        component: () => import('./components/schedule-survey/create.vue'),
      },
      {
        path: 'schedule-survey/:id',
        name: `${routeNamePrefix}.edit-schedule-survey`,
        component: () => import('./components/schedule-survey/edit.vue'),
      },
      {
        path: ':id',
        name: `${routeNamePrefix}.view`,
        component: () => import('./views/view.vue'),
      },
    ],
  },
]
