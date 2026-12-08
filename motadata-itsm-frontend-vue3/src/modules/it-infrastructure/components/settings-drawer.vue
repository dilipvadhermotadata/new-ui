<template>
  <a @click="trigger">
    <slot>
      <MButton id="settings-btn" variant="default">
        {{ tc('setting', 2) }}
      </MButton>
    </slot>
    <FlotoDrawerForm
      ref="drawerRef"
      :open="isDrawerOpen"
      @cancel="cancelAction"
      @submit="handleSubmit"
    >
      <template v-slot:header> {{ tc('setting', 2) }} </template>
      <FlotoFormItem
        id="allow-virtual-agent-support-switch"
        :label="tc('allow_virtual_agent_support')"
      >
        <MSwitch
          :checked="formData.botSupport"
          size="small"
          @change="
            (v) => {
              formData.botSupport = v
            }
          "
        />
      </FlotoFormItem>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            v-if="formData.botSupport"
            id="greeting-flow-input"
            :label="tc('greeting_flow')"
            :placeholder="tc('greeting_flow')"
          >
            <FlotoDropdownPicker
              v-model="formData.greetingStoryId"
              searchable
              as-input
              :options="dropdownOptions"
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6">
          <FlotoFormItem
            v-if="formData.botSupport"
            id="fallback-flow-input"
            :label="tc('fallback_flow')"
            :placeholder="tc('fallback_flow')"
          >
            <FlotoDropdownPicker
              v-model="formData.fallbackStoryId"
              searchable
              as-input
              :options="dropdownOptions"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MDivider />
      <h5 class="mb-4">{{ tc('fallback_flow') }}</h5>
      <MRow v-for="option in appliedChatTypeOptions" :key="option.key">
        <MCol :size="6"> {{ tc(option.text) }} </MCol>
        <MCol :size="6">
          <FlotoFormItem id="applicable-type-fallback-flow-input">
            <FlotoDropdownPicker
              v-model="formData[option.key]"
              searchable
              as-input
              :options="getApplicableFallbackOptions(option.text)"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <template v-slot:actions="{ submit, hide, processing }">
        <MButton id="save-btn" :loading="processing" @click="submit">
          {{ tc('save') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ tc('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </a>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  getChatConfigApi,
  updateChatConfigApi,
  getApplicableActionTypeDataApi,
} from '@/modules/it-infrastructure/it-infrastructure-api'

defineOptions({ name: 'SettingsDrawer' })

const props = defineProps({
  items: {
    type: Array,
    default() {
      return []
    },
  },
})

const { tc } = useI18n()

const drawerRef = ref(null)
const isDrawerOpen = ref(false)
const formData = ref({})
const dropdownOptions = ref([])
const appliedChatTypeFallbackData = ref({})
const appliedChatTypeOptions = ref([])

function trigger() {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
  getChatConfigApi().then((data) => {
    formData.value = data
  })
  getApplicableActionTypeDataApi().then((data) => {
    appliedChatTypeOptions.value = Object.keys(data)
      .map((m) => ({
        text: m,
        key: getValue(m),
      }))
      .filter((f) => f.text !== 'web')
    const webOptions = data['web']
    dropdownOptions.value = webOptions.map((a) => ({
      ...props.items.find((m) => {
        if (m.id === a) {
          return {
            ...m,
            text: m.name,
            key: m.id,
          }
        }
      }),
    }))
    appliedChatTypeFallbackData.value = data
  })
}

function cancelAction() {
  isDrawerOpen.value = false
}

function handleSubmit() {
  updateChatConfigApi(formData.value).then((data) => {
    formData.value = data
  })
  isDrawerOpen.value = false
}

function getApplicableFallbackOptions(option) {
  const fallbackOptions = appliedChatTypeFallbackData.value[option]
  const options = fallbackOptions.map((a) => ({
    ...props.items.find((m) => {
      if (m.id === a) {
        return {
          ...m,
          text: m.name,
          key: m.id,
        }
      }
    }),
  }))
  return options
}

function getValue(type) {
  if (type === 'facebook_messenger') {
    return `messengerFallbackStoryId`
  }
  if (type === 'whatsapp') {
    return `whatsAppFallbackStoryId`
  }
  if (type === 'google_chat') {
    return `googleChatFallbackStoryId`
  } else {
    return `${type}FallbackStoryId`
  }
}
</script>
