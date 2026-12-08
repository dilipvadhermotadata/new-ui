<template>
  <div class="message" :class="{ 'my-message': isMyMessage }">
    <div class="flex" :class="{ 'justify-end': isMyMessage }">
      <div v-if="!isMyMessage" class="flex flex-col items-center justify-end mx-2">
        <template v-if="senderId === -93101 || !loggedIn">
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
        </template>
        <FlotoUserAvatar v-else :size="size" :user-id="owner.id" />
      </div>
      <UtilityPluginMessage
        v-if="
          [
            chatBrainType.PLUGIN_UTILITY,
            chatBrainType.SEARCH_UTILITY,
            chatBrainType.ACTION_UTILITY,
          ].indexOf(message.responseType) >= 0
        "
        :class="{ 'justify-end': isMyMessage }"
        :message="message"
        :is-my-message="isMyMessage"
      />
      <div
        v-else-if="[chatBrainType.BOT_RESPONSE_TEXT].indexOf(message.responseType) >= 0"
        class="content"
        :class="{ 'my-message': isMyMessage }"
        v-html="sanitizeHtml(message.message)"
      />
      <div
        v-else-if="!(attachments || []).length"
        class="content"
        :class="{ 'my-message': isMyMessage }"
        v-html="sanitizeHtml(message.message || message)"
      />
      <div
        v-else-if="attachments && (attachments || []).length"
        class="content cursor-pointer link"
        :class="{ 'my-message': isMyMessage }"
        @click="handleFileDownload(attachments[0])"
      >
        <MIcon name="file-alt" /> {{ attachments[0].realName }}
      </div>
      <div v-if="isMyMessage" class="flex flex-col items-center justify-end mx-2">
        <template v-if="senderId === -93101">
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
        </template>
        <FlotoUserAvatar v-else :size="size" :user-id="loggedIn ? senderId : undefined" />
      </div>
    </div>
    <div class="message-datetime md-text-xs px-12 py-1">
      {{ datetime(date) }}
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { sanitizeHtml } from '@/composables/useSanitize'
import datetime from '@/filters/datetime'
import { useAuthComputed } from '@/state/auth/helpers'
import { useTechnicianComputed } from '@/state/technician/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { transformAttachment } from '@data/attachment'
import UtilityPluginMessage from '@/components/chat/ai-bot/message-renderer/utility-plugin-message.vue'
import { chatBrainType } from '@/data/ai-bot'

// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-24
// Original: /vue2-code/src/components/chat/chat-box/message.vue
// Changes: Converted to Composition API, matched Vue 2 UI exactly
// Verified: Message display, file attachments, avatar display

defineOptions({
  name: 'Message',
})

const props = defineProps({
  message: {
    type: [String, Object],
    default: undefined,
  },
  senderId: {
    type: Number,
    required: true,
  },
  isMyMessage: {
    type: Boolean,
    default: false,
  },
  date: {
    type: [Number, Object, String],
    default: undefined,
  },
  requester: {
    type: Object,
    default: undefined,
  },
  participant: {
    type: Object,
    default: undefined,
  },
  attachments: {
    type: Array,
    default: undefined,
  },
  chatConfig: {
    type: Object,
    default: () => ({}),
  },
})

const { loggedIn, isPortalLogin, accessToken, publicAccessToken } = useAuthComputed()
const { technicianOptions } = useTechnicianComputed()
const { theme } = usePreferenceComputed()

const motadataLightLogo = new URL('@assets/images/logo/motadata-light.png', import.meta.url).href
const motadataDarkLogo = new URL('@assets/images/logo/motadata-dark.png', import.meta.url).href
const motadataLogo = computed(() =>
  theme?.value === 'dark_theme' ? motadataDarkLogo : motadataLightLogo
)

// Constants
const size = 30

const owner = computed(() => {
  const id = props.senderId
  const requester = props.requester
  if (requester && requester.id === id) {
    return requester
  }
  const participant = props.participant
  if (participant && participant.id === id) {
    return participant
  }
  const u = technicianOptions.value.find((t) => t.id === id)
  return u || {}
})

// Methods
const handleFileDownload = (attachment) => {
  const a = transformAttachment(
    attachment,
    !!loggedIn.value,
    !!(isPortalLogin.value && !publicAccessToken.value)
  )
  window.open(`${a.url}${loggedIn.value ? accessToken.value : publicAccessToken.value}`, '_blank')
}
</script>

<style lang="less" scoped>
.link {
  text-decoration: underline;
  cursor: pointer;
}
</style>
<style lang="less">
.message {
  a {
    text-decoration: underline;
    cursor: pointer;
  }
}

.message.my-message {
  a {
    color: var(--white-regular);
  }
}
</style>
