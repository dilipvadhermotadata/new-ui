<template>
  <div class="flex w-full">
    <slot name="bot-avatar"></slot>
    <div class="content" :class="{ 'my-message': isMyMessage }">
      <div class="flex flex-col" v-html="sanitizeHtml(message.message)"></div>
      <div class="flex flex-col">
        <div class="flex">
          <FlotoValueInput
            v-model="formData.value"
            :input-type="inputType"
            only-leaf-node-selectable
            :module-name="message.model || constants.REQUEST"
            :options="messageOptions"
            :advanced-searchable="false"
            v-bind="{ ...additionalProps }"
            :get-popup-container="popupContainer"
            @selected="itemSelected"
            @file-list-updated="fileList = $event"
          />
          <div
            v-if="
              (inputType === 'multiSelectDropdown' && formData.value) ||
              ((inputType === 'attachmentField' || inputType === 'attachment') && fileList.length)
            "
            class="flex justify-end items-center"
          >
            <a>
              <MTooltip>
                <template v-slot:trigger>
                  <MIcon name="send-msg" size="lg" class="mx-1 send-icon" @click="handleSend" />
                </template>
                {{ t('send') }}
              </MTooltip>
            </a>
          </div>
        </div>
      </div>
    </div>
    <slot name="sender-avatar"></slot>
  </div>
</template>

<script setup>
import { ref, computed, getCurrentInstance } from 'vue'
import { sanitizeHtml } from '@/composables/useSanitize'
import { useI18n } from '@/composables/useI18n'
import { refChoiceTypeMap } from '@/components/flowbuilder/helpers/option-map'
import constants from '@/constants'

// Props
const props = defineProps({
  isMyMessage: { type: Boolean, default: false },
  message: { type: Object, required: true },
})

// Emits
const emit = defineEmits(['send-message'])

// Composables
const { t } = useI18n()
const instance = getCurrentInstance()

// Reactive data
const formData = ref({})
const fileList = ref([])

// Computed properties
const inputType = computed(() => {
  return (props.message || {}).inputType
    ? refChoiceTypeMap[(props.message || {}).inputType]
    : 'dropdown'
})

const messageOptions = computed(() => {
  return props.message.options ? props.message.options[0].response : []
})

const additionalProps = computed(() => {
  if (inputType.value === refChoiceTypeMap.technician && props.message.groupId) {
    return { groupId: props.message.groupId }
  }
  return {}
})

// Methods
const itemSelected = (valueOption) => {
  if (!valueOption) {
    return
  }
  if (inputType.value === 'multiSelectDropdown') {
    return
  }
  const text = valueOption.text || valueOption.name || valueOption.label
  const message = text
  emit('send-message', {
    message,
    chatBrainValue: valueOption.id || valueOption.value || valueOption.key,
    chatBrainId: props.message.chatBrainId,
  })
}

const handleSend = () => {
  if (inputType.value === 'multiSelectDropdown') {
    handleMultiSelectSend()
  }
  if (inputType.value === 'attachment' || inputType.value === 'attachmentField') {
    handleFileUpload()
  }
}

const handleMultiSelectSend = () => {
  const valueMap = {}
  const message = []
  const value = formData.value.value || []
  value.forEach((i) => {
    const selectedItem = messageOptions.value.find((o) => o.key === i) || {}
    valueMap[selectedItem.text] = selectedItem.key
    message.push(selectedItem.text)
  })
  emit('send-message', {
    message: message.join(', '),
    chatBrainId: props.message.chatBrainId,
    multiSelectMap: valueMap,
  })
}

const handleFileUpload = () => {
  if (inputType.value === 'attachment' || inputType.value === 'attachmentField') {
    const valueMap = {}
    const message = []
    const files = (fileList.value || []).map((l) => l.response)
    files.forEach((file) => {
      valueMap[file.realName] = file.id
      message.push(file.realName)
    })
    emit('send-message', {
      message: message.join(', '),
      multiSelectMap: valueMap,
      chatBrainId: props.message.chatBrainId,
    })
  }
}

const popupContainer = () => {
  const element = instance?.proxy?.$el?.closest('.scroll-wrapper')
  if (element) {
    return element
  }
  return document.body
}
</script>
