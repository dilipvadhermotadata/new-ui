<template>
  <FlotoDrawer
    v-if="canEdit"
    ref="drawerRef"
    :mask-closable="false"
    :closable="false"
    default-open
    :width="drawerWidth"
    @hide="handleHide"
  >
    <template v-slot:title>
      <h5 class="mb-0">
        {{
          typeof currentActiveBrain.id !== 'string'
            ? t('edit_module', { module: currentActiveBrain.title })
            : t('add_module', { module: currentActiveBrain.title })
        }}
      </h5>
    </template>
    <FlotoForm ref="editFormRef" layout="vertical" @submit="handleFieldSave" @reset="handleCancel">
      <component
        :is="currentFieldPropertyComponent"
        :model-value="currentActiveBrain"
        :in-progress="inProgress"
        :chat-flow-data="chatFlowData"
        @update:model-value="currentActiveBrain = $event"
        @submit="submitForm"
        @cancel="handleCancel"
      />
      <template v-slot:submit>
        <span />
      </template>
    </FlotoForm>
    <template v-slot:actions>
      <MRow>
        <MCol class="text-right">
          <MButton :loading="inProgress" @click="submitForm">
            {{ t(typeof currentActiveBrain.id !== 'string' ? 'update' : 'add') }}
          </MButton>
          <MButton variant="default" class="ml-2" @click="handleCancel">
            {{ t('cancel') }}
          </MButton>
        </MCol>
      </MRow>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { ref, computed, watch, inject } from 'vue'
import { useI18n } from '@/composables/useI18n'
import BrainForm from './brain-properties/forms/brain-form.vue'
import UserTextBrainProperties from './brain-properties/user-text.vue'
import UserDateBrainProperties from './brain-properties/user-date.vue'
import UserStaticChoiceBrainProperties from './brain-properties/user-static-choice.vue'
import UserRefChoiceBrainProperties from './brain-properties/user-ref-choice.vue'
import BotTextBrainProperties from './brain-properties/bot-text.vue'
import BotButtonBrainProperties from './brain-properties/bot-button.vue'
import BotMultiFlowBrainProperties from './brain-properties/bot-multi-flow.vue'
import UtilityActionBrainProperties from './brain-properties/utility-action.vue'
import UtilityPluginActionBrainProperties from './brain-properties/utility-plugin-action.vue'
import UtilityGotoBrainProperties from './brain-properties/utility-goto.vue'
import UtilityChatFlowBrainProperties from './brain-properties/utility-chat-flow.vue'
import UtilityTransferChatBrainProperties from './brain-properties/utility-transfer-chat.vue'
import UtilityDecisionBrainProperties from './brain-properties/utility-decision.vue'
import UtilitySearchBrainProperties from './brain-properties/utility-search.vue'
import { brainTypeConstants } from '@/data/ai-bot'

defineOptions({ name: 'EditBrain' })

const props = defineProps({
  chatFlowData: { type: Object, required: true },
})

const canvasContext = inject('canvasContext')
const { t } = useI18n()

const inProgress = ref(false)
const drawerRef = ref(null)
const editFormRef = ref(null)

const currentActiveBrain = computed({
  get() {
    return canvasContext.currentActiveBrain
  },
  set(newValue) {
    canvasContext.setCurrentActiveBrain(newValue)
  },
})

const canEdit = computed(() => {
  return currentActiveBrain.value && currentActiveBrain.value.id !== -1
})

const currentFieldPropertyComponent = computed(() => {
  if (!currentActiveBrain.value) return BrainForm
  const type = currentActiveBrain.value.type
  if (type === brainTypeConstants.USER_TEXT) return UserTextBrainProperties
  if (type === brainTypeConstants.USER_DATE) return UserDateBrainProperties
  if (type === brainTypeConstants.USER_STATIC_CHOICE) return UserStaticChoiceBrainProperties
  if (type === brainTypeConstants.USER_REF_CHOICE) return UserRefChoiceBrainProperties
  if (type === brainTypeConstants.BOT_TEXT) return BotTextBrainProperties
  if (type === brainTypeConstants.BOT_BUTTON) return BotButtonBrainProperties
  if (type === brainTypeConstants.BOT_MULTIFLOW) return BotMultiFlowBrainProperties
  if (type === brainTypeConstants.UTILITY_ACTION) return UtilityActionBrainProperties
  if (type === brainTypeConstants.PLUGIN_UTILITY) return UtilityPluginActionBrainProperties
  if (type === brainTypeConstants.UTILITY_GOTO) return UtilityGotoBrainProperties
  if (type === brainTypeConstants.UTILITY_CHAT_FLOW) return UtilityChatFlowBrainProperties
  if (type === brainTypeConstants.UTILITY_DECISION) return UtilityDecisionBrainProperties
  if (type === brainTypeConstants.SEARCH_UTILITY) return UtilitySearchBrainProperties
  if (type === brainTypeConstants.UTILITY_TRANSFER_TO_TECHNICIAN)
    return UtilityTransferChatBrainProperties
  return BrainForm
})

const drawerWidth = computed(() => undefined)

watch(
  () => currentActiveBrain.value?.name,
  (newValue, oldValue) => {
    if (
      newValue !== oldValue &&
      currentActiveBrain.value &&
      typeof currentActiveBrain.value.id === 'string'
    ) {
      currentActiveBrain.value = {
        ...currentActiveBrain.value,
        variableName: newValue.replace(/[^A-Z0-9]/gi, '_'),
      }
    }
  }
)

watch(
  () => currentActiveBrain.value?.model,
  (newValue, oldValue) => {
    if (
      oldValue &&
      newValue !== oldValue &&
      currentActiveBrain.value &&
      typeof currentActiveBrain.value.id === 'string'
    ) {
      currentActiveBrain.value = {
        ...currentActiveBrain.value,
        outputField: [],
      }
    }
  }
)

function submitForm() {
  editFormRef.value?.submit()
}

function handleCancel() {
  drawerRef.value?.hide()
  setTimeout(() => canvasContext.cancelAddingBrain(), 500)
}

function handleFieldSave() {
  inProgress.value = true
  canvasContext
    .convertCurrentActiveBrainToField()
    .then(() => {
      drawerRef.value?.hide()
      setTimeout(() => canvasContext.clearCurrentActiveBrain(), 500)
    })
    .catch(() => (inProgress.value = false))
}

function handleHide() {
  inProgress.value = false
}
</script>
