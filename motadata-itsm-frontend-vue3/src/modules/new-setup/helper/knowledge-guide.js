import { generateId } from '@utils/id'
import { getRootTranslator } from '@utils/get-module-translator'
import { BASE_DOC_URL } from '@utils/documentation-links-map'
import Constants from '@constants'
import { useModulesStore } from '@state/modulesStore'

const __rootT = getRootTranslator()
const modulesStore = useModulesStore()
const routePrefix = 'admin'

export const pageText = () => ({
  id: 'knowledge_management',
  title: __rootT('knowledge_management_title'),
  description: __rootT('knowledge_management_description'),
  icon: 'knowledge',
})

export const availableSections = () => [
  {
    key: generateId(),
    id: 'custom_knowledge_rules',
    title: __rootT('custom_knowledge_rules_title'),
    shortDescription: __rootT('custom_knowledge_rules_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('configure_knowledge_custom_rules_description'),
        route: `${routePrefix}/custom-rules/?type=knowledge`,
        documentationLink: `${BASE_DOC_URL}/admin-section/knowledge-management/knowledge-custom-rules`,
        level: 'advanced_level',
        duration: { minutes: 9 },
      },
    ],
  },
]
