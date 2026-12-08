<template>
  <div class="inline-block relative" :class="{ 'pr-2': showOnlineStatus }">
    <MTooltip v-if="showTooltip">
      <template #trigger>
        <span>
          <MAvatar
            :size="size"
            :src="userAvatar"
            :class="{ calling: isCalling }"
            v-bind="$attrs"
            shape="square"
          >
            <!-- Ant Avatar renders icon over default slot, so an empty icon must omit the slot -->
            <template v-if="icon" #icon>
              <UserOutlined />
            </template>
            <slot />
          </MAvatar>
        </span>
      </template>
      {{ fullUser.name || defaultText }}
    </MTooltip>
    <MAvatar
      v-else
      :size="size"
      :src="userAvatar"
      shape="square"
      :class="{ calling: isCalling, 'on-call': onCall }"
    >
      <template v-if="icon" #icon>
        <UserOutlined />
      </template>
      <slot />
    </MAvatar>
    <div v-if="showOnlineStatus" class="chat-status" :class="{ online: isOnline }" />
    <slot name="after-avatar" :user="fullUser"></slot>
  </div>
</template>

<script setup>
import { ref, computed, useAttrs } from 'vue'
import { UserOutlined } from '@ant-design/icons-vue'
import { useTechnicianComputed } from '@state/technician/helpers'
import { useI18n } from '@/composables/useI18n'
import { getGlobalUserApi } from '@modules/users/users-api'

defineOptions({
  name: 'FlotoUserAvatar',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  userId: { type: Number, default: undefined },
  size: { type: [String, Number], default: undefined },
  avatar: { type: String, default: undefined },
  icon: { type: String, default: 'user' },
  showOnlineStatus: { type: Boolean, default: false },
  isOnline: { type: Boolean, default: false },
  isCalling: { type: Boolean, default: false },
  onCall: { type: Boolean, default: false },
  showTooltip: { type: Boolean, default: false },
  defaultText: { type: String, default: 'system' },
})

// Composables
const { technician } = useTechnicianComputed()
const { tc } = useI18n()
const $attrs = useAttrs()

// Constants
const systemUserId = -93102
const guestUserId = -93103

// Reactive data
const fullUser = ref({})
const loading = ref(true)

// Computed properties
const mainUser = computed(() => fullUser.value)

const userAvatar = computed(() => {
  if (props.avatar) {
    return props.avatar
  }
  if (!props.userId) {
    return undefined
  }
  return fullUser.value.avatar
})

// Get default text with translation
const defaultTextComputed = computed(() => {
  return props.defaultText === 'system' ? tc('system') : props.defaultText
})

// Resolve user immediately during setup (equivalent to Vue 2 created())
if (props.userId) {
  const user = technician.value(props.userId)
  if (user && user.id) {
    fullUser.value = user
    loading.value = false
  } else {
    if (props.userId === systemUserId || props.userId === guestUserId) {
      loading.value = false
    } else {
      getGlobalUserApi(props.userId, { archived: true }).then((user) => {
        fullUser.value = user
        loading.value = false
      })
    }
  }
}
</script>

<style scoped>
.ant-avatar:has(.anticon-user) {
  background-color: var(--neutral-light) !important;
  color: var(--page-background-color) !important;
}

.chat-status {
  position: absolute;
  right: -5px;
  bottom: 0;
  width: 10px;
  min-width: 10px;
  height: 10px;
  background-color: var(--neutral-light);
  border-radius: 50%;
}

.chat-status.online {
  background-color: var(--secondary-green);
}

@keyframes play {
  0% {
    transform: scale(1);
  }

  15% {
    box-shadow: 0 0 0 5px rgba(255, 255, 255, 0.4);
  }

  25% {
    box-shadow:
      0 0 0 10px rgba(255, 255, 255, 0.4),
      0 0 0 20px rgba(255, 255, 255, 0.2);
  }

  25% {
    box-shadow:
      0 0 0 15px rgba(255, 255, 255, 0.4),
      0 0 0 30px rgba(255, 255, 255, 0.2);
  }
}
</style>
