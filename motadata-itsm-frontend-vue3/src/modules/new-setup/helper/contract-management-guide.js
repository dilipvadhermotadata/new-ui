import { generateId } from '@utils/id'
import { getRootTranslator } from '@utils/get-module-translator'
import { BASE_DOC_URL } from '@utils/documentation-links-map'
import Constants from '@constants'
import { useModulesStore } from '@state/modulesStore'

const __rootT = getRootTranslator()
const modulesStore = useModulesStore()
const routePrefix = 'admin'

export const pageText = () => ({
  id: 'contract_management',
  title: __rootT('contract_management_title'),
  description: __rootT('contract_management_description'),
  icon: 'handshake',
})

export const availableSections = () => [
  {
    key: generateId(),
    id: 'customize_contract_fields',
    title: __rootT('customize_contract_fields_title'),
    shortDescription: __rootT('customize_contract_fields_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('configure_contract_custom_fields_description'),
        route: `${routePrefix}/form/contract`,
        documentationLink: `${BASE_DOC_URL}/admin-section/contract-management/contract-custom-fields`,
        level: 'basic_level',
        duration: { minutes: 5 },
      },
      {
        id: generateId(),
        description: __rootT('define_contract_types_description'),
        route: `${routePrefix}/contract-management/contract-types`,
        documentationLink: `${BASE_DOC_URL}/admin-section/contract-management/contract-types`,
        level: 'basic_level',
        duration: { minutes: 4 },
      },
    ],
  },
]
