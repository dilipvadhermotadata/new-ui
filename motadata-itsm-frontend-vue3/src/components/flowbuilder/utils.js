import { generateId } from '@/utils/id'
import { brainTypeConstants } from '@/data/ai-bot'
import { getRootPluaralTranslator } from '@/utils/get-module-translator'

const __rootTc = getRootPluaralTranslator()
export const availableControls = [
  {
    guid: generateId(),
    group: 'ask_question',
    title: __rootTc('user_text'),
    type: brainTypeConstants.USER_TEXT,
    name: 'text',
    icon: 'chat-text',
    color: '#009DDC',
  },
  {
    guid: generateId(),
    group: 'ask_question',
    title: __rootTc('user_date'),
    type: brainTypeConstants.USER_DATE,
    name: 'date',
    icon: 'chat-date-time',
    color: '#009DDC',
  },
  {
    guid: generateId(),
    group: 'ask_question',
    title: __rootTc('user_static_choice'),
    type: brainTypeConstants.USER_STATIC_CHOICE,
    name: 'static_choice',
    icon: 'chat-static-choice',
    color: '#009DDC',
  },
  {
    guid: generateId(),
    group: 'ask_question',
    title: __rootTc('user_reference_choice'),
    type: brainTypeConstants.USER_REF_CHOICE,
    name: 'reference_choice',
    icon: 'chat-reference-choice',
    color: '#009DDC',
  },
  {
    guid: generateId(),
    group: 'bot_response',
    title: __rootTc('bot_text'),
    type: brainTypeConstants.BOT_TEXT,
    name: 'Text',
    icon: 'chat-text',
    color: '#F5BC18',
  },
  {
    guid: generateId(),
    group: 'bot_response',
    title: __rootTc('bot_multiflow'),
    type: brainTypeConstants.BOT_MULTIFLOW,
    name: 'Multiflow',
    icon: 'chat-multiflow',
    color: '#F5BC18',
  },
  {
    guid: generateId(),
    group: 'utility',
    title: __rootTc('utility_action'),
    type: brainTypeConstants.UTILITY_ACTION,
    name: 'Action',
    icon: 'chat-action',
    color: '#364658',
  },
  {
    guid: generateId(),
    group: 'utility',
    title: __rootTc('plugin_action'),
    type: brainTypeConstants.PLUGIN_UTILITY,
    name: 'Plugin Action',
    icon: 'chat-action',
    color: '#364658',
  },
  {
    guid: generateId(),
    group: 'utility',
    title: __rootTc('utility_chat_flow'),
    type: brainTypeConstants.UTILITY_CHAT_FLOW,
    name: 'Chat Flow',
    icon: 'chat-chat-flow',
    color: '#364658',
  },
  {
    guid: generateId(),
    group: 'utility',
    title: __rootTc('utility_decision'),
    type: brainTypeConstants.UTILITY_DECISION,
    name: 'Decision',
    icon: 'chat-chat-decision',
    color: '#364658',
  },
  {
    guid: generateId(),
    group: 'utility',
    title: __rootTc('utility_search'),
    type: brainTypeConstants.SEARCH_UTILITY,
    name: 'Search',
    icon: 'chat-chat-flow',
    color: '#364658',
  },
  {
    guid: generateId(),
    group: 'utility',
    title: __rootTc('utility_go_to'),
    type: brainTypeConstants.UTILITY_GOTO,
    name: 'Go to',
    icon: 'chat-chat-flow',
    color: '#364658',
  },
  {
    guid: generateId(),
    group: 'utility',
    title: __rootTc('transfer_chat'),
    type: brainTypeConstants.UTILITY_TRANSFER_TO_TECHNICIAN,
    name: 'Transfer Chat',
    icon: 'chat-transfer-chat',
    color: '#364658',
  },
  {
    guid: generateId(),
    group: 'utility',
    title: 'Placeholder',
    type: brainTypeConstants.SUCESS_RESPONSE,
    name: 'placeholder',
    icon: 'check',
    color: '#14b053',
    disabled: true,
  },
  {
    guid: generateId(),
    group: 'utility',
    title: 'Placeholder',
    type: brainTypeConstants.FAILER_RESPONSE,
    name: 'placeholder',
    icon: 'times',
    color: '#ec5b5b',
    disabled: true,
  },
  {
    guid: generateId(),
    group: 'utility',
    title: 'Placeholder',
    type: brainTypeConstants.ERROR_RESPONSE,
    name: 'placeholder',
    icon: 'times',
    color: '#ec5b5b',
    disabled: true,
  },
]

export function getTranformUsingDelta(deltaX, deltaY, scale = 1) {
  return {
    transform: `translate3d(${deltaX}px, ${deltaY}px, 0px) scale(${scale})`,
  }
}

export const brainConfig = {
  WIDTH: 150,
  HEIGHT: 100,
  HORIZONTAL_SPACE: 80,
  VERTICAL_SPACE: 80,
}

export function findParentBrain(node, collection) {
  return collection.find((c) => c.id === node.id)
}

export function getLeftPosition(step) {
  return step * brainConfig.WIDTH + step * brainConfig.HORIZONTAL_SPACE
}

export function getTopPosition(level) {
  return -(level * brainConfig.HEIGHT + level * brainConfig.VERTICAL_SPACE)
}

export function getBrainPosition(node) {
  return {
    ...node,
    left: getLeftPosition(node.step),
    top: getTopPosition(node.level),
  }
}

export const START_BRAIN = {
  guid: generateId(),
  name: 'Start',
  type: 'start',
  id: -1,
}
