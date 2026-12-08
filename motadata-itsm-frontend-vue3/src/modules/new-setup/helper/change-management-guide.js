import { generateId } from '@utils/id'
import { getRootTranslator } from '@utils/get-module-translator'
import { BASE_DOC_URL } from '@utils/documentation-links-map'
import Constants from '@constants'
import { useModulesStore } from '@state/modulesStore'

const __rootT = getRootTranslator()
const modulesStore = useModulesStore()
const routePrefix = 'admin'

export const pageText = () => ({
  id: 'change_management',
  title: __rootT('change_management_title'),
  description: __rootT('change_management_description'),
  icon: 'change',
})

export const availableSections = () => [
  {
    key: generateId(),
    id: 'customize_change_forms',
    title: __rootT('customize_change_forms_title'),
    shortDescription: __rootT('customize_change_forms_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('create_change_form_description'),
        level: 'basic_level',
        duration: { minutes: 4 },
        route: `${routePrefix}/form/change`,
        documentationLink: `${BASE_DOC_URL}/admin-section/change-management/change-form`,
      },
      {
        id: generateId(),
        description: __rootT('set_up_change_form_rules_description'),
        level: 'advanced_level',
        duration: { minutes: 8 },
        route: `${routePrefix}/form-rules/change`,
        documentationLink: `${BASE_DOC_URL}/admin-section/change-management/change-form-rule`,
      },
    ],
  },
  {
    key: generateId(),
    id: 'classify_track_changes',
    title: __rootT('classify_track_changes_title'),
    shortDescription: __rootT('classify_track_changes_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('define_change_categories_description'),
        level: 'basic_level',
        duration: { minutes: 5 },
        route: `${routePrefix}/category/?type=change`,
        documentationLink: `${BASE_DOC_URL}/admin-section/change-management/change-category`,
      },
      {
        id: generateId(),
        description: __rootT('create_change_types_description'),
        level: 'basic_level',
        duration: { minutes: 3 },
        route: `${routePrefix}/change-management/change-type`,
        documentationLink: `${BASE_DOC_URL}/admin-section/change-management/change-type`,
      },
      {
        id: generateId(),
        description: __rootT('configure_change_statuses_description'),
        level: 'basic_level',
        duration: { minutes: 3 },
        route: `${routePrefix}/status/?type=change`,
        documentationLink: `${BASE_DOC_URL}/admin-section/change-management/change-status`,
      },
    ],
  },
  {
    key: generateId(),
    id: 'use_templates_models',
    title: __rootT('use_templates_title'),
    shortDescription: __rootT('use_templates_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('create_change_templates_description'),
        level: 'intermediate_level',
        duration: { minutes: 6 },
        route: `${routePrefix}/templates/?type=change`,
        documentationLink: `${BASE_DOC_URL}/admin-section/change-management/change-templates`,
      },
      {
        id: generateId(),
        description: __rootT('set_up_change_models_description'),
        level: 'basic_level',
        duration: { minutes: 4 },
        route: `${routePrefix}/change-model/change`,
        documentationLink: `${BASE_DOC_URL}/admin-section/change-management/change-model`,
      },
    ],
  },
  {
    key: generateId(),
    id: 'custom_change_handling',
    title: __rootT('custom_change_handling_title'),
    shortDescription: __rootT('custom_change_handling_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('configure_change_custom_rules_description'),
        level: 'intermediate_level',
        duration: { minutes: 10 },
        route: `${routePrefix}/custom-rules/?type=change`,
        documentationLink: `${BASE_DOC_URL}/admin-section/change-management/change-custom-rules`,
      },
    ],
  },
]
