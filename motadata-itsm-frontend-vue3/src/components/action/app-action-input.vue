<template>
  <div>
    <MRow :gutter="0">
      <MCol :size="6" class="pr-2">
        <FlotoFormItem
          id="app-type"
          :model-value="formData.appActionType"
          :label="tc('app_type')"
          rules="required"
        >
          <FlotoDropdownPicker
            v-model="formData.appActionType"
            as-input
            :allow-clear="false"
            :placeholder="tc('select')"
            :options="appOptions"
            @update:model-value="handleAppActionTypeChange"
          />
        </FlotoFormItem>
      </MCol>

      <MCol v-if="formData.appActionType && selectedAppSupportedDataDetails.length > 0">
        <FlotoFormItem
          id="app-type"
          :model-value="formData.appAction"
          :label="tc('app_action_type')"
          :rules="{
            required: formData.appActionType,
          }"
        >
          <FlotoDropdownPicker
            v-model="formData.appAction"
            as-input
            :allow-clear="false"
            :placeholder="tc('select')"
            :options="selectedAppSupportedDataDetails || []"
            @update:model-value="handleAppActionChange"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
    <TeamActionInput
      v-if="formData.appActionType === 'teams' && formData.appAction"
      :key="appRenderCount"
      :model-value="formData.teams"
      :available-keywords="teamsSupportedKeywords"
      :parent-id="parentId"
      :module-name="moduleName"
      :use-email="formData.appAction === 'send_an_notification'"
      :use-technician-group="formData.appAction === 'send_an_notification'"
      :use-email-content="useEmailContent"
      @update:model-value="((formData.teams = $event), handleChange())"
    />

    <WhatsAppActionInput
      v-if="formData.appActionType === 'whatsapp' && formData.appAction"
      :key="appRenderCount"
      :model-value="formData.whatsApp"
      :available-keywords="teamsSupportedKeywords"
      :parent-id="parentId"
      :module-name="moduleName"
      :use-email="formData.appAction === 'send_an_notification'"
      :use-technician-group="formData.appAction === 'send_an_notification'"
      :use-email-content="useEmailContent"
      @update:model-value="((formData.whatsApp = $event), handleChange())"
    />

    <GoogleChatActionInput
      v-if="formData.appActionType === 'google_chat' && formData.appAction"
      :key="appRenderCount"
      :model-value="formData.googleChat"
      :available-keywords="teamsSupportedKeywords"
      :parent-id="parentId"
      :module-name="moduleName"
      :use-email="formData.appAction === 'send_a_notification'"
      :use-technician-group="formData.appAction === 'send_a_notification'"
      :use-email-content="useEmailContent"
      @update:model-value="((formData.googleChat = $event), handleChange())"
    />
  </div>
</template>

<script setup>
import { ref, computed, onBeforeMount } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getKeywordsApi } from '@/state/keyword/api'
import TeamActionInput from '@/components/action/app-actions/team-action-input.vue'
import WhatsAppActionInput from '@/components/action/app-actions/whatsapp-action-input.vue'
import GoogleChatActionInput from '@/components/action/app-actions/google-chat-action-input.vue'

defineOptions({ name: 'AppActionInput' })

const props = defineProps({
  modelValue: { type: Object, default: undefined },
  appActionSupportedData: {
    type: Array,
    default() {
      return []
    },
  },
  valueSize: { type: Number, default: 4 },
  availableKeywords: { type: Object, default: undefined },
  parentId: { type: Number, default: undefined },
  moduleName: { type: String, default: undefined },
  useEmailContent: { type: Boolean, required: true },
})

const emit = defineEmits(['update:modelValue', 'updateAppDescription'])

const { tc } = useI18n()

const appActionDescription = ref('')
const appRenderCount = ref(1)
const teamsSupportedKeywords = ref({})
const selectedAppSupportedDataDetails = ref([])

const appOptions = computed(() => {
  return props.appActionSupportedData.map((i) => ({
    text: tc(i.appActionType.toLowerCase()),
    key: i.appActionType.toLowerCase(),
  }))
})

const formData = computed({
  get() {
    return props.modelValue
  },
  set(v) {
    emit('update:modelValue', v)
  },
})

onBeforeMount(() => {
  getKeywords()
  setAppActionDetails(formData.value.appActionType || appOptions.value[0].key)
})

function handleChange() {
  emit('update:modelValue', formData.value)
  setDescriptionValue()
}

function handleAppActionTypeChange(type) {
  setAppActionDetails(type)
  handleChange()
}

function setAppActionDetails(type) {
  selectedAppSupportedDataDetails.value = props.appActionSupportedData.find(
    (i) => i.appActionType.toLowerCase() === type
  ).actionDetails
}

function setDescriptionValue() {
  appActionDescription.value = formData.value.appAction ? tc((formData.value || {}).appAction) : ''
  emit('updateAppDescription', appActionDescription.value)
}

function handleAppActionChange() {
  setDescriptionValue()
  formData.value = {
    ...formData.value,
    teams: {
      teamsContent: '',
      notifyEmails: [],
      groupIds: [],
      configurableKeywordForTeams: [],
    },
    whatsapp: {
      whatsAppContent: '',
      whatsAppTemplateName: '',
      notifyNumbers: [],
      technicianIds: [],
      groupIds: [],
    },
  }
  appRenderCount.value++
}

function getKeywords() {
  getKeywordsApi(props.moduleName, undefined, {
    definedPropertyType: 'teams',
  }).then((data) => {
    teamsSupportedKeywords.value = data
  })
}
</script>
