<template>
  <slot />
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, provide, readonly } from 'vue'
import { getChatConfigApi } from '@modules/it-infrastructure/it-infrastructure-api'
import emitter from '@utils/emitter'
import { usePreferenceStore } from '@state/preference/preferenceStore'
import { useAuthStore } from '@state/auth/authStore'
import { useLicenseComputed } from '@/state/license/helpers'
import constants from '@/constants'

defineOptions({
  name: 'ChatProvider',
})

// Emits
const emit = defineEmits(['chat-config'])

// Stores
const preferenceStore = usePreferenceStore()
const authStore = useAuthStore()
const { availableModules } = useLicenseComputed()

// Reactive data - matches Vue 2 behavior
const config = ref({})

// Computed properties from stores
const loggedIn = computed(() => authStore.loggedIn)

// Provide the config directly as a readonly ref
// This ensures child components can access the reactive value
provide('chatConfig', readonly(config))

// Methods
const getChatConfig = () => {
  const modules = availableModules.value || []
  if (modules.indexOf(constants.REQUEST) >= 0 && modules.indexOf(constants.CHAT) >= 0) {
    getChatConfigApi()
      .then((data) => {
        config.value = data || {}
        emit('chat-config', config.value)
      })
      .catch((error) => {
        console.error('[ChatProvider] Error fetching chat config:', error)
        // Keep empty config if API fails
      })
  } else {
  }
}

const fetchPreferences = () => {
  preferenceStore.fetch()
}

const init = () => {
  getChatConfig()
  const handler = () => {
    getChatConfig()
    fetchPreferences()
  }

  emitter.on('chat_config_updated', handler)

  // Cleanup function
  const cleanup = () => {
    emitter.off('chat_config_updated', handler)
  }

  // Store cleanup function for later use
  onBeforeUnmount(cleanup)
}

// Watchers
watch(loggedIn, (newValue) => {
  if (newValue) {
    init()
  }
})

// Lifecycle
onMounted(() => {
  init()
})
</script>
