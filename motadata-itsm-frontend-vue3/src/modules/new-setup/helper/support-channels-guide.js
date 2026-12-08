import { generateId } from '@utils/id'
import { getRootTranslator } from '@utils/get-module-translator'
import { BASE_DOC_URL } from '@utils/documentation-links-map'
import Constants from '@constants'
import { useModulesStore } from '@state/modulesStore'

const __rootT = getRootTranslator()
const modulesStore = useModulesStore()
const routePrefix = 'admin'

export const pageText = () => ({
  id: 'support_channels',
  title: __rootT('support_channels_title'),
  description: __rootT('support_channels_description'),
  icon: 'support-channels-admin',
})
export const availableSections = () => [
  {
    key: generateId(),
    id: 'set_up_communication_platforms',
    title: __rootT('set_up_communication_platforms_title'),
    shortDescription: __rootT('set_up_communication_platforms_short_description'),
    descriptionRows: [
      {
        id: generateId(),
        description: __rootT('connect_email_description'),
        level: 'advanced_level',
        duration: { minutes: 12 },
        route: `${routePrefix}/support-channels/emails`,
        documentationLink: `${BASE_DOC_URL}/admin-section/support-channels/emails/`,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.REQUEST) >= 0 ||
          allAvailableModule.indexOf(Constants.ASSET) >= 0 ||
          allAvailableModule.indexOf(Constants.PROJECT) >= 0 ||
          allAvailableModule.indexOf(Constants.PATCH) >= 0 ||
          allAvailableModule.indexOf(Constants.CMDB) >= 0,
      },
      {
        id: generateId(),
        description: __rootT('enable_virtual_agent_description'),
        level: 'advanced_level',
        duration: { minutes: 15 },
        route: `${routePrefix}/support-channels/ai-bot`,
        documentationLink: `${BASE_DOC_URL}/admin-section/support-channels/virtual-agent/overview`,
        isModuleAvailable: (allAvailableModule) =>
          allAvailableModule.indexOf(Constants.REQUEST) >= 0 &&
          allAvailableModule.indexOf(Constants.CHAT) >= 0 &&
          allAvailableModule.indexOf(Constants.CHATBOT) >= 0,
      },
    ],
  },
]
