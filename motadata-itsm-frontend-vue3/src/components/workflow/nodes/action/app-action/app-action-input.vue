<template>
  <div class="app-action-input relative">
    <!-- For visual indication only !! -->
    <FlotoFormItem id="app-type" :label="tc('app_type')" :model-value="selectedAppAction">
      <FlotoDropdownPicker
        :model-value="selectedAppAction"
        as-input
        disabled
        :allow-clear="false"
        :placeholder="tc('select')"
        :options="appOptions"
      />
    </FlotoFormItem>

    <FlotoFormItem id="app-action-type" :label="tc('app_action_type')" :model-value="appAction">
      <FlotoDropdownPicker
        v-model="appAction"
        as-input
        searchable
        :placeholder="tc('select')"
        :options="supportedAppActionOptions"
      />
    </FlotoFormItem>

    <TeamActionInput
      v-if="selectedAppAction === 'teams' && appAction"
      :key="appRenderCount"
      v-model="formData.teams"
      :available-keywords="teamsSupportedKeywords"
      :parent-id="parentId"
      :module-name="moduleName"
      :use-email="appAction === 'send_a_notification'"
      :use-technician-group="appAction === 'send_a_notification'"
      use-email-content
      @update:model-value="handleChange"
    />

    <WhatsAppActionInput
      v-if="selectedAppAction === 'whatsapp' && appAction"
      :key="appRenderCount"
      v-model="formData.whatsApp"
      :available-keywords="teamsSupportedKeywords"
      :parent-id="parentId"
      :module-name="moduleName"
      :use-email="appAction === 'send_a_notification'"
      :use-technician-group="appAction === 'send_a_notification'"
      use-email-content
      @update:model-value="handleChange"
    />

    <GoogleChatActionInput
      v-if="selectedAppAction === 'google_chat' && appAction"
      :key="appRenderCount"
      v-model="formData.googleChat"
      :available-keywords="teamsSupportedKeywords"
      :parent-id="parentId"
      :module-name="moduleName"
      :use-email="appAction === 'send_a_notification'"
      :use-technician-group="appAction === 'send_a_notification'"
      use-email-content
      @update:model-value="handleChange"
    />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getKeywordsApi } from '@state/keyword/api'
import TeamActionInput from './team-action-input.vue'
import WhatsAppActionInput from './whatsapp-action-input.vue'
import GoogleChatActionInput from './google-chat-action-input.vue'

defineOptions({ name: 'AppActionInput' })

const props = defineProps({
  modelValue: { type: Object, required: true },
  showLabels: { type: Boolean, default: false },
  availableKeywords: { type: Array, default: () => [] },
  moduleName: { type: String, default: undefined },
  subModuleName: { type: String, default: undefined },
  keywordPlacement: { type: String, default: 'bottom' },
  fieldActionTypeMap: { type: Object, default: () => ({}) },
  fieldDetailsMap: { type: Object, default: () => ({}) },
  supportedAppActions: { type: Object, default: () => ({}) },
  parentId: { type: Number, default: undefined },
  useEmailContent: { type: Boolean, required: true },
  selectedAppAction: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue', 'updateAppDescription'])

const { t, tc } = useI18n()

const appRenderCount = ref(1)
const teamsSupportedKeywords = ref({})

const appOptions = computed(() => [
  { text: tc('teams'), key: 'teams' },
  { text: tc('whatsapp'), key: 'whatsapp' },
  { text: tc('google_chat'), key: 'google_chat' },
])

const supportedAppActionOptions = computed(() => {
  return props.supportedAppActions.appActions || []
})

const formData = computed({
  get() {
    return props.modelValue || {}
  },
  set(value) {
    emit('update:modelValue', { ...props.modelValue, ...value })
  },
})

const appAction = computed({
  get() {
    return props.modelValue.appAction
  },
  set(value) {
    emit('update:modelValue', { ...formData.value, appAction: value })
    appRenderCount.value += 1
  },
})

function handleChange() {
  emit('update:modelValue', formData.value)
  setDescriptionValue()
}

function setDescriptionValue() {
  const appActionDescription = appAction.value ? tc((formData.value || {}).appAction) : ''
  emit('updateAppDescription', appActionDescription)
}

function getKeywords() {
  getKeywordsApi(props.moduleName, undefined, {
    definedPropertyType: 'teams',
  }).then((data) => {
    teamsSupportedKeywords.value = data
  })
}

// created
getKeywords()
</script>
