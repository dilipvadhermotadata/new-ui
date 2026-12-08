<template>
  <div class="message" :class="{ 'my-message': isMyMessage }" @click="toggleSendTime">
    <!-- <div class="message-user">
      {{ isMyMessage && user.id === senderId ? t('me') : senderName }}
    </div> -->
    <div
      v-if="!(attachments || []).length"
      class="flex min-w-0"
      :class="{ 'justify-end': isMyMessage }"
    >
      <component
        :is="messageComponent"
        :message="message"
        :is-my-message="isMyMessage"
        :confirmation-message="confirmationMessage"
        :class="{ 'justify-end': isMyMessage }"
        class="min-w-0"
        @send-message="$emit('send-message', $event)"
      >
        <template v-if="!isMyMessage" #bot-avatar>
          <div class="flex flex-col items-center justify-end mx-2">
            <img
              loading="lazy"
              v-if="chatConfig.chatFavicon !== undefined && (chatConfig.chatFavicon || []).length"
              :src="chatConfig.chatFaviconSrc"
              :height="size"
              :width="size"
              class="self-center"
            />
            <img
              loading="lazy"
              v-else
              :src="motadataLogo"
              :height="size"
              :width="size"
              class="self-center"
            />
          </div>
        </template>
        <template v-if="isMyMessage" #sender-avatar>
          <div class="flex flex-col items-center justify-end mx-2">
            <FlotoUserAvatar :size="size" :user-id="senderId" />
          </div>
        </template>
      </component>
    </div>
    <div
      v-else-if="attachments && (attachments || []).length"
      class="content cursor-pointer link"
      :class="{ 'my-message': isMyMessage }"
      @click="handleFileDownload(attachments[0])"
    >
      <MIcon name="file-alt" /> {{ attachments[0].realName }}
    </div>
    <div class="message-datetime md-text-xs px-12 py-1">
      {{ datetime(date) }}
    </div>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
// AIDEV-NOTE: Migrated from Vue 2 to Vue 3 Composition API
import { ref, computed } from 'vue'
import { useTechnicianStore } from '@/state/technician/technicianStore'
import { useAuthStore } from '@/state/auth/authStore'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { transformAttachment } from '@/data/attachment'
import { chatBrainType } from '@/data/ai-bot'
import datetime from '@/filters/datetime'
// Import message renderer components
// Note: These components need to be migrated separately
import UserTextMessage from './message-renderer/user-text-message.vue'
import UserDateMessage from './message-renderer/user-date-message.vue'
import UserStaticChoiceMessage from './message-renderer/user-static-choice-message.vue'
import UserRefChoiceMessage from './message-renderer/user-ref-choice-message.vue'
import BotResponseTextMessage from './message-renderer/bot-response-text-message.vue'
import BotResponseButtonMessage from './message-renderer/bot-response-button-message.vue'
import UtilityPluginMessage from './message-renderer/utility-plugin-message.vue'
import UtilityTransferChatMessage from './message-renderer/utility-transfer-chat-message.vue'
const { t, tc } = useI18n()

const props = defineProps({
  message: { type: Object, required: true },
  senderId: { type: Number, required: true },
  senderName: { type: String, default: '' },
  isMyMessage: { type: Boolean, default: false },
  date: { type: [Number, Object], default: undefined },
  requester: { type: Object, default: undefined },
  participant: { type: Object, default: undefined },
  attachments: { type: Array, default: undefined },
  confirmationMessage: { type: String, default: undefined },
  chatConfig: {
    type: Object,
    default: () => ({}),
  },
})

const emit = defineEmits(['send-message'])

// Stores
const technicianStore = useTechnicianStore()
const authStore = useAuthStore()

// Reactive data
const showSendTime = ref(false)

// Constants
const size = 30

const { theme } = usePreferenceComputed()
const motadataLightLogo = new URL('@assets/images/logo/motadata-light.png', import.meta.url).href
const motadataDarkLogo = new URL('@assets/images/logo/motadata-dark.png', import.meta.url).href
const motadataLogo = computed(() =>
  theme?.value === 'dark_theme' ? motadataDarkLogo : motadataLightLogo
)

// Computed
const messageComponent = computed(() => {
  if (props.message.responseType === chatBrainType.USER_INPUT_DATE) {
    return UserDateMessage
  }
  if (props.message.responseType === chatBrainType.USER_STATIC_CHOICE) {
    return UserStaticChoiceMessage
  }
  if (props.message.responseType === chatBrainType.USER_REF_CHOICE) {
    return UserRefChoiceMessage
  }
  if (props.message.responseType === chatBrainType.BOT_RESPONSE_TEXT) {
    return BotResponseTextMessage
  }
  if (props.message.responseType === chatBrainType.BUTTON) {
    return BotResponseButtonMessage
  }
  if (
    props.message.responseType === chatBrainType.PLUGIN_UTILITY ||
    props.message.responseType === chatBrainType.SEARCH_UTILITY ||
    props.message.responseType === chatBrainType.ACTION_UTILITY
  ) {
    return UtilityPluginMessage
  }
  if (props.message.responseType === chatBrainType.TRANSFER_TO_TECHNICIAN) {
    return UtilityTransferChatMessage
  }
  return UserTextMessage
})

// Methods
const handleFileDownload = (attachment) => {
  const a = transformAttachment(
    attachment,
    !!authStore.loggedIn,
    !!(authStore.isPortalLogin && !authStore.publicAccessToken)
  )
  window.open(
    `${a.url}${authStore.loggedIn ? authStore.accessToken : authStore.publicAccessToken}`,
    '_blank'
  )
}

const toggleSendTime = () => {
  showSendTime.value = !showSendTime.value
}
</script>

<style lang="less" scoped>
.link {
  text-decoration: underline;
  cursor: pointer;
}
</style>
