import { generateId } from '@utils/id'
import { getRootTranslator } from '@utils/get-module-translator'
import { BASE_DOC_URL } from '@utils/documentation-links-map'
import Constants from '@constants'
import { useModulesStore } from '@state/modulesStore'

const __rootT = getRootTranslator()
const modulesStore = useModulesStore()
const routePrefix = 'admin'

export const pageText = () => ({
  id: 'users',
  title: __rootT('users_title'),
  description: __rootT('users_description'),
  icon: 'users',
})

export const availableSections = () => [
  {
    key: generateId(),
    id: 'set_up_user_forms',
    title: __rootT('set_up_user_forms_title'),
    shortDescription: __rootT('set_up_user_forms_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('configure_user_form_description'),
        route: `${routePrefix}/form/user`,
        documentationLink: `${BASE_DOC_URL}/admin-section/users/user-custom-fields`,
        level: 'basic_level',
        duration: { minutes: 5 },
      },
    ],
  },
  {
    key: generateId(),
    id: 'define_roles_permissions',
    title: __rootT('define_roles_permissions_title'),
    shortDescription: __rootT('define_roles_permissions_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('create_roles_description'),
        route: `${routePrefix}/roles/`,
        documentationLink: `${BASE_DOC_URL}/admin-section/users/roles`,
        level: 'intermediate_level',
        duration: { minutes: 6 },
      },
    ],
  },
  {
    key: generateId(),
    id: 'manage_users_groups',
    title: __rootT('manage_users_groups_title'),
    shortDescription: __rootT('manage_users_groups_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('add_technicians_description'),
        route: `${routePrefix}/users/technician`,
        documentationLink: `${BASE_DOC_URL}/admin-section/users/technicians`,
        level: 'basic_level',
        duration: { minutes: 3 },
      },
      {
        id: generateId(),
        description: __rootT('add_requesters_description'),
        route: `${routePrefix}/users/requester`,
        documentationLink: `${BASE_DOC_URL}/admin-section/users/requesters`,
        level: 'basic_level',
        duration: { minutes: 3 },
      },
      {
        id: generateId(),
        description: __rootT('set_up_technician_groups_description'),
        route: `${routePrefix}/user-groups/technician`,
        documentationLink: `${BASE_DOC_URL}/admin-section/users/technician-groups`,
        level: 'basic_level',
        duration: { minutes: 5 },
      },
      {
        id: generateId(),
        description: __rootT('set_up_requester_groups_description'),
        route: `${routePrefix}/user-groups/requester`,
        documentationLink: `${BASE_DOC_URL}/admin-section/users/requester-groups`,
        level: 'basic_level',
        duration: { minutes: 5 },
      },
    ],
  },
  {
    key: generateId(),
    id: 'enable_authentication_directory_sync',
    title: __rootT('enable_authentication_directory_sync_title'),
    shortDescription: __rootT('enable_authentication_directory_sync_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('configure_ldap_description'),
        route: `${routePrefix}/support-channels/ldap-configurations`,
        documentationLink: `${BASE_DOC_URL}/admin-section/users/ldap-configurations/overview`,
        level: 'intermediate_level',
        duration: { minutes: 8 },
      },
      {
        id: generateId(),
        description: __rootT('set_up_sso_description'),
        route: `${routePrefix}/support-channels/sso-configuration`,
        documentationLink: `${BASE_DOC_URL}/admin-section/users/sso-configuration/overview`,
        level: 'intermediate_level',
        duration: { minutes: 7 },
      },
    ],
  },
]
