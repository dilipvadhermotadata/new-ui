import { generateId } from '@utils/id'
import { getRootTranslator } from '@utils/get-module-translator'
import { BASE_DOC_URL } from '@utils/documentation-links-map'
import Constants from '@constants'
import { useModulesStore } from '@state/modulesStore'
import { useLicenseComputed } from '@state/license/helpers'

const __rootT = getRootTranslator()
const modulesStore = useModulesStore()
const routePrefix = 'admin'

export const pageText = () => ({
  id: 'project_management',
  title: __rootT('project_management_title'),
  description: __rootT('project_management_description'),
  icon: 'project-diagram',
})

export const availableSections = () => {
  const { hasProjectRequesterLicense } = useLicenseComputed()

  const descriptionRows = [
    {
      id: generateId(),
      description: __rootT('configure_project_form_description'),
      route: `${routePrefix}/form/project`,
      documentationLink: `${BASE_DOC_URL}/admin-section/project-management/project-form`,
      level: 'basic_level',
      duration: { minutes: 4 },
    },
  ]

  // Only add configure_project_roles_description if hasProjectRequesterLicense
  if (hasProjectRequesterLicense.value) {
    descriptionRows.push({
      id: generateId(),
      description: __rootT('configure_project_roles_description'),
      route: `${routePrefix}/roles/?moduleName=project`,
      documentationLink: `${BASE_DOC_URL}/admin-section/project-management/project-roles`,
      level: 'intermediate_level',
      duration: { minutes: 7 },
    })
  }

  return [
    {
      key: generateId(),
      id: 'set_up_project_structure',
      title: __rootT('set_up_project_structure_title'),
      shortDescription: __rootT('set_up_project_structure_short_description'),
      descriptionRows,
    },
    {
      key: generateId(),
      id: 'custom_project_logic',
      title: __rootT('custom_project_logic_title'),
      shortDescription: __rootT('custom_project_logic_short_description'),
      descriptionRows: [
        {
          id: generateId(),
          description: __rootT('configure_project_custom_rules_description'),
          route: `${routePrefix}/custom-rules/?type=project`,
          documentationLink: `${BASE_DOC_URL}/admin-section/project-management/project-custom-rules`,
          level: 'intermediate_level',
          duration: { minutes: 9 },
        },
      ],
    },
  ]
}
