import { generateId } from '@utils/id'
import { getRootTranslator } from '@utils/get-module-translator'
import { BASE_DOC_URL } from '@utils/documentation-links-map'
import Constants from '@constants'
import { useModulesStore } from '@state/modulesStore'

const __rootT = getRootTranslator()
const modulesStore = useModulesStore()
const routePrefix = 'admin'

export const pageText = () => ({
  id: 'organization',
  title: __rootT('organization_title'),
  description: __rootT('organization_description'),
  icon: 'building',
})
export const availableSections = () => [
  {
    key: generateId(),
    id: 'personalize_your_workspace',
    title: __rootT('personalize_your_workspace_title'),
    shortDescription: __rootT('personalize_your_workspace_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('set_up_branding_description'),
        route: `${routePrefix}/organization/branding`,
        documentationLink: `${BASE_DOC_URL}/admin-section/organization/branding`,
        level: 'basic_level',
        duration: { minutes: 3 },
      },
      {
        id: generateId(),
        description: __rootT('define_system_preferences_description'),
        route: `${routePrefix}/organization/system-preference`,
        documentationLink: `${BASE_DOC_URL}/admin-section/organization/system-preference`,
        level: 'intermediate_level',
        duration: { minutes: 8 },
      },
    ],
  },
  {
    key: generateId(),
    id: 'configure_operational_hours',
    title: __rootT('configure_operational_hours_title'),
    shortDescription: __rootT('configure_operational_hours_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('set_business_hours_description'),
        route: `${routePrefix}/business-hours`,
        documentationLink: `${BASE_DOC_URL}/admin-section/organization/business-hours`,
        level: 'intermediate_level',
        duration: { minutes: 8 },
      },
    ],
  },
  {
    key: generateId(),
    id: 'define_organizational_structure',
    title: __rootT('define_organizational_structure_title'),
    shortDescription: __rootT('define_organizational_structure_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('create_departments_description'),
        route: `${routePrefix}/organization/department`,
        documentationLink: `${BASE_DOC_URL}/admin-section/organization/departments`,
        level: 'basic_level',
        duration: { minutes: 3 },
      },
      {
        id: generateId(),
        description: __rootT('add_locations_description'),
        route: `${routePrefix}/organization/location`,
        documentationLink: `${BASE_DOC_URL}/admin-section/organization/locations`,
        level: 'basic_level',
        duration: { minutes: 4 },
      },
    ],
  },

  {
    key: generateId(),
    id: 'set_up_security_policies',
    title: __rootT('set_up_security_policies_title'),
    shortDescription: __rootT('set_up_security_policies_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('configure_security_settings_description'),
        route: `${routePrefix}/organization/security`,
        documentationLink: `${BASE_DOC_URL}/admin-section/organization/security/#user-security`,
        level: 'basic_level',
        duration: { minutes: 3 },
      },
    ],
  },
]
