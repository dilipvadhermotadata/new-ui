<template>
  <div class="flex flex-col items-start gap-4 py-4">
    <!-- Agent Avatar -->
    <div class="flex flex-col items-start gap-2">
      <div class="relative">
        <div
          class="w-10 h-10 rounded-xl flex items-center justify-center overflow-hidden bg-[var(--ai-color-primary-light)]"
        >
          <img
            loading="lazy"
            v-if="agentIcon && !imageError"
            :src="agentIcon"
            :alt="t('agent')"
            class="w-full h-full object-cover"
            @error="imageError = true"
          />
          <MIcon
            v-else
            :name="isTeam ? 'users' : 'robot'"
            class="text-2xl text-[var(--ai-color-primary)]"
          />
        </div>
      </div>
    </div>

    <div class="text-regular">
      <div class="message-content text-base font-semibold leading-relaxed">
        {{ formatedName }}
      </div>
    </div>

    <!-- Welcome Message -->
    <div class="text-regular">
      <div class="message-content text-sm leading-relaxed">
        {{ formattedWelcome }}
      </div>
    </div>

    <!-- Suggested Actions -->
    <div v-if="actions.length > 0" class="w-full mt-5">
      <div class="text-[14px] font-semibold text-regular mb-3">
        {{ t('suggested_actions') }}
      </div>
      <div class="flex flex-col gap-2">
        <span
          v-for="(action, index) in displayedActions"
          :key="index"
          variant="text"
          class="!px-3 !py-1.5 !text-sm !text-regular !w-fit rounded"
          :class="
            disabled
              ? 'opacity-50 cursor-not-allowed'
              : 'hover:!bg-[var(--neutral-lightest)] cursor-pointer'
          "
          @click="!disabled && handleActionClick(action)"
        >
          <span>{{ action.actionName || action.prompt }}</span>
        </span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { buildSecureImageUrl } from '@/modules/ai-management/ai-management-api'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth'

defineOptions({
  name: 'WelcomeMessage',
})

const props = defineProps({
  agent: {
    type: Object,
    default: () => ({}),
  },
  isTeam: {
    type: Boolean,
    default: false,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['action-click'])
const { user } = useAuthComputed()

const { t } = useI18n()

const imageError = ref(false)

// Get agent icon URL - use avatar property from transformed agent
const agentIcon = computed(() => {
  const refFileName = props.agent?.iconAttachment?.refFileName
  if (!refFileName) return null
  return buildSecureImageUrl(refFileName)
})

// Format welcome message with markdown
const formattedWelcome = computed(() => {
  const message = props.agent?.welcomeMessage || t('welcome_default')
  return message
})

const formatedName = computed(() => {
  const { value: loggedInUser } = user
  return (
    t('hi') +
    ' ' +
    `${loggedInUser?.name || loggedInUser.userLogOnName || loggedInUser.email}` +
    ' 👋,'
  )
})

// Get suggested actions (max 4)
const actions = computed(() => {
  const suggestedActions = props.agent?.suggestedActions || []
  return suggestedActions
})

const displayedActions = computed(() => actions.value)

// Handle action click
const handleActionClick = (action) => {
  emit('action-click', action.prompt || action.actionName)
}
</script>
