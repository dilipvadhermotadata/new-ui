<template>
  <MRow :gutter="0" class="mb-4">
    <MCol :size="12">
      <FlotoFormItem
        id="welcome-message-input"
        v-model="welcomeMessage"
        rules="subject"
        :placeholder="t('welcome_message')"
        :disabled="disabled"
      >
        <template #label>
          <div class="flex items-center gap-1">
            <span>{{ t('welcome_message') }}</span>
            <MTooltip>
              <template #trigger>
                <MIcon name="info-circle" class="text-primary" />
              </template>
              {{ t('welcome_message_help') }}
            </MTooltip>
          </div>
        </template>
      </FlotoFormItem>

      <FlotoFormItem class="mt-4">
        <template #label>
          <div class="flex items-center gap-1">
            <span>{{ t('suggested_actions') }}</span>
            <MTooltip>
              <template #trigger>
                <MIcon name="info-circle" class="text-primary" />
              </template>
              {{ t('suggested_actions_help') }}
            </MTooltip>
          </div>
        </template>
        <div v-if="actions.length" class="space-y-3">
          <div v-for="(item, index) in actions" :key="item.guid || index" class="mt-1 flex gap-2">
            <div class="flex-1">
              <!-- Action Name -->
              <FlotoFormItem
                :id="`action-name-${index}`"
                :vid="`action-name-${index}`"
                :model-value="item?.actionName || ''"
                :placeholder="t('action_name_placeholder')"
                hide-label
                rules="short_text"
                :disabled="disabled"
                @update:modelValue="(val) => updateAction(index, { actionName: val ?? '' })"
              />

              <!-- Prompt -->
              <FlotoFormItem
                :id="`action-prompt-${index}`"
                :vid="`action-prompt-${index}`"
                :model-value="item?.prompt || ''"
                :placeholder="t('action_prompt_placeholder')"
                type="textarea"
                :rows="2"
                rules="max_value:1000"
                :disabled="disabled"
                @update:modelValue="(val) => updateAction(index, { prompt: val ?? '' })"
              >
                <template #label>
                  {{ t('full_prompt') }}
                </template>
              </FlotoFormItem>
            </div>

            <!-- Delete -->
            <div v-if="!disabled && actions.length > 1" class="w-8 flex items-start pt-1">
              <FlotoAnchorLink
                :aria-label="t('delete')"
                @click="() => removeAction(index)"
                class="cursor-pointer"
              >
                <MIcon name="trash-alt" class="text-secondary-red" size="lg" />
              </FlotoAnchorLink>
            </div>
          </div>
        </div>

        <div v-else class="text-secondary-600 text-sm">
          {{ t('no_actions_message') }}
        </div>

        <div v-if="!disabled" class="mt-3 flex items-center justify-between">
          <MButton
            variant="default"
            :aria-label="addActionLabel"
            class="!flex items-center w-fit"
            @click="addAction"
          >
            <MIcon name="plus" class="mr-1" />
            {{ addActionLabel }}
          </MButton>
        </div>
      </FlotoFormItem>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@/utils/id'
import { useNotifications } from '@/composables/useNotifications'

const { errorNotification } = useNotifications()

const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({
      welcomeMessage: '',
      suggestedActions: [],
    }),
  },
  disabled: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue'])

const { t } = useI18n()

const defaultActionPayload = Object.freeze({
  actionName: '',
  prompt: '',
})

const createEmptyAction = () => ({
  guid: generateId(),
  ...defaultActionPayload,
})

function normalizeAction(action = {}) {
  return {
    guid: action.guid || generateId(),
    actionName: typeof action.actionName === 'string' ? action.actionName : '',
    prompt: typeof action.prompt === 'string' ? action.prompt : '',
  }
}

const welcomeMessage = ref('')
const actions = ref([])
let skipSync = false
let hasHydrated = false
let skipSyncResetHandle

const addActionLabel = computed(() => t('add_action'))

const ensureDefaultAction = () => {
  if (props.disabled) return
  if (actions.value.length === 0) {
    actions.value = [createEmptyAction()]
  }
}

const syncFromModelValue = (value = props.modelValue) => {
  const nextWelcome = typeof value?.welcomeMessage === 'string' ? value.welcomeMessage : ''
  const nextActions = Array.isArray(value?.suggestedActions)
    ? value.suggestedActions.map(normalizeAction)
    : []

  welcomeMessage.value = nextWelcome
  actions.value = nextActions
  ensureDefaultAction()
}

watch(
  () => props.modelValue,
  (newValue) => {
    if (skipSync) {
      skipSync = false
      if (skipSyncResetHandle) {
        clearTimeout(skipSyncResetHandle)
        skipSyncResetHandle = null
      }
      return
    }
    syncFromModelValue(newValue)
    hasHydrated = true
  },
  { immediate: true, deep: true }
)

const emitModelValue = () => {
  if (!hasHydrated) return
  skipSync = true
  emit('update:modelValue', {
    ...props.modelValue,
    welcomeMessage: welcomeMessage.value,
    suggestedActions: actions.value.map(normalizeAction),
  })
  if (skipSyncResetHandle) {
    clearTimeout(skipSyncResetHandle)
  }
  skipSyncResetHandle = setTimeout(() => {
    skipSync = false
    skipSyncResetHandle = null
  }, 0)
}
syncFromModelValue(props.modelValue)
watch(welcomeMessage, emitModelValue)
watch(actions, () => emitModelValue(), { deep: true })

const addAction = () => {
  if (actions.value.length >= 5) {
    errorNotification({
      duration: 5,
      message: t('max_actions_message'),
      description: t('max_actions_description', {
        count: 5,
      }),
    })
    return
  }
  actions.value = [...actions.value, createEmptyAction()]
}

const removeAction = (index) => {
  if (index < 0 || index >= actions.value.length) return
  actions.value = actions.value.filter((_, idx) => idx !== index)
  ensureDefaultAction()
}

const updateAction = (index, patch = {}) => {
  if (index < 0 || index >= actions.value.length) return
  const updated = {
    ...actions.value[index],
    ...patch,
  }
  actions.value.splice(index, 1, normalizeAction(updated))
}

watch(
  () => props.disabled,
  (isReadonly) => {
    if (!isReadonly) {
      ensureDefaultAction()
    }
  }
)
</script>
