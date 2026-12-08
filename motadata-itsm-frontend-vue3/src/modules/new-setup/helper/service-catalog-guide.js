import { generateId } from '@utils/id'
import { getRootTranslator } from '@utils/get-module-translator'
import { BASE_DOC_URL } from '@utils/documentation-links-map'
import Constants from '@constants'
import { useModulesStore } from '@state/modulesStore'

const __rootT = getRootTranslator()
const modulesStore = useModulesStore()

export const pageText = () => ({
  id: 'service_catalog',
  title: __rootT('service_catalog_title'),
  description: __rootT('service_catalog_description'),
  icon: 'shopping-cart',
})

export const availableSections = () => [
  {
    key: generateId(),
    id: 'catalog_items',
    title: __rootT('catalog_items_title'),
    shortDescription: __rootT('catalog_items_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('create_service_catalog_items_description'),
        level: 'advanced_level',
        duration: { minutes: 18 },
        route: `/service-catalog`,
        documentationLink: `${BASE_DOC_URL}/admin-section/service-catalog/overview`,
      },
    ],
  },
]
