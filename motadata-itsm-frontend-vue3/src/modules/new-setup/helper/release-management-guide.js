import { generateId } from '@utils/id'
import { getRootTranslator } from '@utils/get-module-translator'
import { BASE_DOC_URL } from '@utils/documentation-links-map'
import Constants from '@constants'
import { useModulesStore } from '@state/modulesStore'

const __rootT = getRootTranslator()
const modulesStore = useModulesStore()
const routePrefix = 'admin'

export const pageText = () => ({
  id: 'release_management',
  title: __rootT('release_management_title'),
  description: __rootT('release_management_description'),
  icon: 'box-full',
})

export const availableSections = () => [
  {
    key: generateId(),
    id: 'customize_release_forms',
    title: __rootT('customize_release_forms_title'),
    shortDescription: __rootT('customize_release_forms_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('create_release_form_description'),
        level: 'basic_level',
        duration: { minutes: 5 },
        route: `${routePrefix}/form/release`,
        documentationLink: `${BASE_DOC_URL}/admin-section/release-management/release-form`,
      },
    ],
  },
  {
    key: generateId(),
    id: 'classify_track_releases',
    title: __rootT('classify_track_releases_title'),
    shortDescription: __rootT('classify_track_releases_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('configure_release_statuses_description'),
        level: 'basic_level',
        duration: { minutes: 4 },
        route: `${routePrefix}/status/?type=release`,
        documentationLink: `${BASE_DOC_URL}/admin-section/release-management/release-status`,
      },
      {
        id: generateId(),
        description: __rootT('set_up_release_categories_description'),
        level: 'basic_level',
        duration: { minutes: 5 },
        route: `${routePrefix}/category/?type=release`,
        documentationLink: `${BASE_DOC_URL}/admin-section/release-management/release-categories`,
      },
      {
        id: generateId(),
        description: __rootT('define_release_types_description'),
        level: 'basic_level',
        duration: { minutes: 5 },
        route: `${routePrefix}/release-management/release-type`,
        documentationLink: `${BASE_DOC_URL}/admin-section/release-management/release-type`,
      },
    ],
  },
  {
    key: generateId(),
    id: 'use_templates_models',
    title: __rootT('use_templates_models_title'),
    shortDescription: __rootT('use_templates_models_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('create_release_templates_description'),
        level: 'intermediate_level',
        duration: { minutes: 7 },
        route: `${routePrefix}/templates/?type=release`,
        documentationLink: `${BASE_DOC_URL}/admin-section/release-management/release-templates`,
      },
      {
        id: generateId(),
        description: __rootT('set_up_release_models_description'),
        level: 'intermediate_level',
        duration: { minutes: 6 },
        route: `${routePrefix}/change-model/release`,
        documentationLink: `${BASE_DOC_URL}/admin-section/release-management/release-model`,
      },
    ],
  },
  {
    key: generateId(),
    id: 'custom_release_handling',
    title: __rootT('custom_release_handling_title'),
    shortDescription: __rootT('custom_release_handling_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('configure_release_custom_rules_description'),
        level: 'intermediate_level',
        duration: { minutes: 12 },
        route: `${routePrefix}/custom-rules/?type=release`,
        documentationLink: `${BASE_DOC_URL}/admin-section/release-management/release-custom-rules`,
      },
    ],
  },
]
