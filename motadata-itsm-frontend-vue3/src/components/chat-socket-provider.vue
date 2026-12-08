<template>
  <slot />
</template>

<script setup>
import { ref, computed, provide, onMounted, onBeforeUnmount } from 'vue'
import io from 'socket.io-client'
import { useAuthComputed } from '@/state/auth/helpers'
import { useOrganizationComputed } from '@/state/organization/helpers'
import Bus from '@utils/emitter'

// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-24
// Original: /vue2-code/src/components/chat-socket-provider.vue
// Changes: Converted to Composition API, updated state management to Pinia
// Verified: Socket.io connection, provider setup, reconnection logic

defineOptions({
  name: 'ChatSocketProvider',
})

const props = defineProps({
  socketPath: { type: String, required: true },
  isRequester: { type: Boolean, default: false },
})

const URL = window.location.origin

// State
const socket = ref(null)
const connected = ref(false)
const eventPrefix = ref('')

// Composables
const { user, accessToken } = useAuthComputed()
const { multiTenantEnvironment } = useOrganizationComputed()

// Methods
const onConnectHandler = () => {
  connected.value = true
  Bus.emit('socket_connected')
}

const onDisconnectHandler = () => {
  connected.value = false
  Bus.emit('socket_disconnected')
}

const onConnectErrorHandler = (error) => {
  console.error('[ChatSocketProvider] Connection error:', error)
  onDisconnectHandler()
}

// Create socket connection
onMounted(() => {
  // Store eventPrefix based on multi-tenant environment
  eventPrefix.value = multiTenantEnvironment.value ? window.location.host : ''

  const query = {
    id: user.value?.id,
    name: user.value?.name,
    useDomainEventPrefix: multiTenantEnvironment.value,
    eventPrefix: eventPrefix.value,
  }

  socket.value = io(URL, {
    path: `${import.meta.env.VITE_API_BASE_PATH || '/api'}${props.socketPath}`,
    reconnectionAttempts: 5,
    transports: ['websocket'],
    query,
    auth: (cb) => cb({ token: accessToken.value }),
  })

  socket.value.on('connect', onConnectHandler)
  socket.value.on('disconnect', onDisconnectHandler)
  socket.value.on('connect_error', onConnectErrorHandler)

  // If already connected when mounting
  if (socket.value.connected) {
    onConnectHandler()
  }
})

// Cleanup
onBeforeUnmount(() => {
  if (socket.value) {
    socket.value.off('connect', onConnectHandler)
    socket.value.off('disconnect', onDisconnectHandler)
    socket.value.off('connect_error', onConnectErrorHandler)
    socket.value.disconnect()
  }
})

// Provide socket context to children
const socketIOClientContext = computed(() => {
  const context = {
    eventPrefix: eventPrefix.value,
    socket: socket.value,
    connected: connected.value,
    socketExists: !!socket.value,
  }
  return context
})

provide('socketIOClientContext', socketIOClientContext)
</script>
