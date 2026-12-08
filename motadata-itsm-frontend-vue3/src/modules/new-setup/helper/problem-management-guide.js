import { generateId } from '@utils/id'
import { getRootTranslator } from '@utils/get-module-translator'
import { BASE_DOC_URL } from '@utils/documentation-links-map'
import Constants from '@constants'
import { useModulesStore } from '@state/modulesStore'

const __rootT = getRootTranslator()
const modulesStore = useModulesStore()
const routePrefix = 'admin'

export const pageText = () => ({
  id: 'problem_management',
  title: __rootT('problem_management_title'),
  description: __rootT('problem_management_description'),
  icon: 'problem',
})

export const availableSections = () => [
  {
    key: generateId(),
    id: 'customize_problem_forms',
    title: __rootT('customize_problem_forms_title'),
    shortDescription: __rootT('customize_problem_forms_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('create_problem_form_description'),
        level: 'basic_level',
        duration: { minutes: 5 },
        route: `${routePrefix}/form/problem`,
        documentationLink: `${BASE_DOC_URL}/admin-section/problem-management/problem-form`,
      },
      {
        id: generateId(),
        description: __rootT('configure_problem_form_rules_description'),
        level: 'advanced_level',
        duration: { minutes: 8 },
        route: `${routePrefix}/form-rules/problem`,
        documentationLink: `${BASE_DOC_URL}/admin-section/problem-management/problem-form-rule`,
      },
    ],
  },
  {
    key: generateId(),
    id: 'standardize_problem_classification',
    title: __rootT('standardize_problem_classification_title'),
    shortDescription: __rootT('standardize_problem_classification_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('set_up_problem_categories_description'),
        level: 'basic_level',
        duration: { minutes: 5 },
        route: `${routePrefix}/category/?type=problem`,
        documentationLink: `${BASE_DOC_URL}/admin-section/problem-management/problem-category`,
      },
      {
        id: generateId(),
        description: __rootT('define_problem_statuses_description'),
        level: 'basic_level',
        duration: { minutes: 5 },
        route: `${routePrefix}/status/?type=problem`,
        documentationLink: `${BASE_DOC_URL}/admin-section/problem-management/problem-status`,
      },
    ],
  },
  {
    key: generateId(),
    id: 'use_templates_models',
    title: __rootT('problem_templates_models_title'),
    shortDescription: __rootT('problem_templates_models_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('create_problem_templates_description'),
        level: 'intermediate_level',
        duration: { minutes: 8 },
        route: `${routePrefix}/templates/?type=problem`,
        documentationLink: `${BASE_DOC_URL}/admin-section/problem-management/problem-templates`,
      },
      {
        id: generateId(),
        description: __rootT('set_up_problem_models_description'),
        level: 'intermediate_level',
        duration: { minutes: 7 },
        route: `${routePrefix}/change-model/problem`,
        documentationLink: `${BASE_DOC_URL}/admin-section/problem-management/problem-model`,
      },
    ],
  },
  {
    key: generateId(),
    id: 'custom_problem_handling',
    title: __rootT('custom_problem_handling_title'),
    shortDescription: __rootT('custom_problem_handling_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('configure_problem_custom_rules_description'),
        level: 'intermediate_level',
        duration: { minutes: 7 },
        route: `${routePrefix}/custom-rules/?type=problem`,
        documentationLink: `${BASE_DOC_URL}/admin-section/problem-management/problem-custom-rules`,
      },
    ],
  },
]
