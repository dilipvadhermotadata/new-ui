import { generateId } from '@utils/id'
import { getRootTranslator } from '@utils/get-module-translator'
import { BASE_DOC_URL } from '@utils/documentation-links-map'
import Constants from '@constants'
import { useModulesStore } from '@state/modulesStore'

const __rootT = getRootTranslator()
const modulesStore = useModulesStore()
const routePrefix = 'admin'

export const pageText = () => ({
  id: 'task_management',
  title: __rootT('task_management_title'),
  description: __rootT('task_management_description'),
  icon: 'tasks',
})

export const availableSections = () => [
  {
    key: generateId(),
    id: 'set_up_task_structure',
    title: __rootT('set_up_task_structure_title'),
    shortDescription: __rootT('set_up_task_structure_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('configure_task_form_description'),
        route: `${routePrefix}/form/task`,
        documentationLink: `${BASE_DOC_URL}/admin-section/task-management/task-form`,
        level: 'basic_level',
        duration: { minutes: 4 },
      },
      {
        id: generateId(),
        description: __rootT('define_task_status_description'),
        route: `${routePrefix}/status/?type=task`,
        documentationLink: `${BASE_DOC_URL}/admin-section/task-management/task-status`,
        level: 'basic_level',
        duration: { minutes: 4 },
      },
      {
        id: generateId(),
        description: __rootT('set_up_task_types_description'),
        route: `${routePrefix}/organization/task-type`,
        documentationLink: `${BASE_DOC_URL}/admin-section/task-management/task-types`,
        level: 'basic_level',
        duration: { minutes: 3 },
      },
    ],
  },
  {
    key: generateId(),
    id: 'apply_task_logic',
    title: __rootT('apply_task_logic_title'),
    shortDescription: __rootT('apply_task_logic_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('configure_task_form_rule_description'),
        route: `${routePrefix}/form-rules/task`,
        documentationLink: `${BASE_DOC_URL}/admin-section/task-management/task-form-rule`,
        level: 'advanced_level',
        duration: { minutes: 8 },
      },
    ],
  },
]
