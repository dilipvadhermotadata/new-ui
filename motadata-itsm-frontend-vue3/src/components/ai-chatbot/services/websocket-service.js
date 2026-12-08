/**
 * AI Chatbot WebSocket Service
 * Connects to the AI service for elicitation requests using plain WebSocket
 * with custom STOMP-like JSON messaging.
 * @module ai-chatbot/services/websocket-service
 */

import { ref } from 'vue'
import { isLoggedIn } from '@utils/auth'
import { getWsHandshakeTokenApi, getWsConnectionUrl } from '../api'
import { getRootTranslator } from '@/utils/get-module-translator'

const t = getRootTranslator()

// Unified topic for agent session (subscribe + send)
const TOPICS = {
  AGENT_SESSION: '/app/agent-session',
  TOPIC_RAG_STATUS: '/topic/rag-status',
}

// Unified destination for all agent session communication
const DESTINATIONS = {
  AGENT_SESSION: '/app/agent-session',
}

// STOMP-like commands
const ClientCommand = {
  SUBSCRIBE: 'SUBSCRIBE',
  UNSUBSCRIBE: 'UNSUBSCRIBE',
  SEND: 'SEND',
  DISCONNECT: 'DISCONNECT',
}

const ServerCommand = {
  CONNECTED: 'CONNECTED',
  MESSAGE: 'MESSAGE',
  ERROR: 'ERROR',
  SUBSCRIBED: 'SUBSCRIBED',
}

// Configuration
const RECONNECT_DELAY = 5000
const DEFAULT_CONFIG = {
  reconnectAttempts: 5,
  reconnectDelay: RECONNECT_DELAY,
  connectionTimeout: 10000,
  monitorInterval: 5000,
}

// Connection states
export const ConnectionState = {
  DISCONNECTED: 'disconnected',
  CONNECTING: 'connecting',
  CONNECTED: 'connected',
  RECONNECTING: 'reconnecting',
  ERROR: 'error',
}

// Message types
export const MessageType = {
  ELICITATION_REQUEST: 'elicitation_request',
  ELICITATION_RESPONSE: 'elicitation_response',
  INIT_ACK: 'init_ack',
}

/**
 * Create AI WebSocket connection manager
 */
export function createAiWebSocket(options = {}) {
  const config = { ...DEFAULT_CONFIG, ...options }

  // Reactive state
  const connectionState = ref(ConnectionState.DISCONNECTED)
  const lastError = ref(null)
  const sessionId = ref(null)
  // WebSocket session ID (UUID per connection, per tab) — from STOMP CONNECTED frame
  const wsSessionId = ref(null)

  // Internal state
  let socket = null
  let reconnectCount = 0
  let reconnectTimer = null
  let messageHandlers = [] // Array of handlers
  let subscriptionCounter = 0
  const subscriptions = new Map()
  let elicitationSubscriptionId = null // Track agent session subscription
  let shouldSubscribeToElicitation = false // Track intent to subscribe
  let lastAgentSelection = null // Track last agent selection for restoration
  let monitorTimer = null // Connection state monitor
  const isElicitationSubscribed = ref(false) // Track if truly subscribed (server confirmed)
  const pendingSubscriptions = new Map() // id -> { resolve, reject }
  // null = pending (init sent, no ack yet), true = agent ready, false = init failed
  const agentInitReady = ref(null)

  // Get handshake token
  async function getHandshakeToken() {
    const data = await getWsHandshakeTokenApi()
    return data.token
  }

  // Connect to WebSocket
  async function connect() {
    if (!isLoggedIn()) return false
    if (connectionState.value === ConnectionState.CONNECTED) return true
    if (connectionState.value === ConnectionState.CONNECTING) return false

    connectionState.value = ConnectionState.CONNECTING
    lastError.value = null

    try {
      const handshakeToken = await getHandshakeToken()
      const wsUrl = getWsConnectionUrl(handshakeToken)

      return new Promise((resolve, reject) => {
        const connectionTimer = setTimeout(() => {
          reject(new Error(t('connection_timeout')))
        }, config.connectionTimeout)

        socket = new WebSocket(wsUrl)

        socket.onopen = () => clearTimeout(connectionTimer)

        socket.onclose = (event) => {
          clearTimeout(connectionTimer)
          handleDisconnect(event)
        }

        socket.onerror = (error) => {
          clearTimeout(connectionTimer)
          lastError.value = error
          connectionState.value = ConnectionState.ERROR
          reject(error)
        }

        socket.onmessage = (event) => {
          if (!handleServerMessage(event, resolve)) {
            handleUserMessage(event)
          }
        }
      })
    } catch (error) {
      lastError.value = error

      // If handshake/setup failed but we are active (chat open),
      // trigger the standard retry loop
      if (shouldSubscribeToElicitation) {
        handleDisconnect({ code: 1006, reason: 'Connection setup failed' })
      } else {
        connectionState.value = ConnectionState.ERROR
      }
      throw error
    }
  }

  // Handle server protocol messages
  function handleServerMessage(event, resolveConnect) {
    try {
      const message = JSON.parse(event.data)

      if (message.command === ServerCommand.CONNECTED) {
        connectionState.value = ConnectionState.CONNECTED
        reconnectCount = 0
        // Capture server-assigned session ID (STOMP spec: body.session)
        wsSessionId.value = message.body?.session || null
        // Start monitoring connection
        startMonitor()
        // Restore state after reconnection
        restoreState()

        if (resolveConnect) resolveConnect(true)
        return true
      }

      if (message.command === ServerCommand.ERROR) {
        lastError.value = new Error(message.body?.message || t('unknown_error'))
        return true
      }

      if (
        message.command === ServerCommand.SUBSCRIBE ||
        message.command === ServerCommand.SUBSCRIBED
      ) {
        // Handle subscription confirmation
        const id = message.body?.id || message.id
        if (id) {
          if (pendingSubscriptions.has(id)) {
            pendingSubscriptions.get(id).resolve()
            pendingSubscriptions.delete(id)
          }
          if (id === elicitationSubscriptionId) {
            isElicitationSubscribed.value = true
          }
        }
        return true
      }

      return false
    } catch {
      return false
    }
  }

  // Handle user messages
  function handleUserMessage(event) {
    try {
      const message = JSON.parse(event.data)
      if (message.command === ServerCommand.MESSAGE && message.body) {
        // Intercept init_ack before forwarding — used to gate the send button
        if (message.body.type === MessageType.INIT_ACK) {
          agentInitReady.value = message.body.success === true
          return // Do not forward to generic handlers
        }
        // Isolate each handler — one throwing handler must not abort the
        // remaining ones registered for the same channel.
        messageHandlers.forEach((handler) => {
          try {
            handler(message.body, message.destination)
          } catch {
            // Swallow per-handler errors; surfacing them via lastError would
            // be misleading since other handlers may have succeeded.
          }
        })
      }
    } catch (e) {
      lastError.value = new Error(t('message_parse_error'))
    }
  }

  // Subscribe to a topic
  function subscribeToTopic(destination) {
    if (!socket || connectionState.value !== ConnectionState.CONNECTED) return null

    const subscriptionId = `sub-${subscriptionCounter++}`
    socket.send(
      JSON.stringify({
        command: ClientCommand.SUBSCRIBE,
        destination,
        id: subscriptionId,
      })
    )
    subscriptions.set(subscriptionId, destination)

    // Create pending promise
    const promise = new Promise((resolve, reject) => {
      // Auto-expire after 10s to avoid memory leaks
      const timeout = setTimeout(() => {
        if (pendingSubscriptions.has(subscriptionId)) {
          pendingSubscriptions.delete(subscriptionId)
          resolve()
        }
      }, 10000)

      pendingSubscriptions.set(subscriptionId, { resolve, reject, timeout })
    })
    // Store promise for waiters
    pendingSubscriptions.get(subscriptionId).promise = promise

    return subscriptionId
  }

  // Unsubscribe from a topic
  function unsubscribeFromTopic(subscriptionId) {
    if (!socket || connectionState.value !== ConnectionState.CONNECTED) return

    socket.send(
      JSON.stringify({
        command: ClientCommand.UNSUBSCRIBE,
        id: subscriptionId,
      })
    )
    subscriptions.delete(subscriptionId)
  }

  // Unsubscribe from all topics
  function unsubscribeAll() {
    for (const [id] of subscriptions) {
      unsubscribeFromTopic(id)
    }
    subscriptions.clear()
  }

  // Subscribe to agent session (call when chat opens)
  function subscribeToElicitation() {
    shouldSubscribeToElicitation = true
    if (!elicitationSubscriptionId) {
      elicitationSubscriptionId = subscribeToTopic(TOPICS.AGENT_SESSION)
    }
    return elicitationSubscriptionId
  }

  // Unsubscribe from agent session (call when chat closes)
  function unsubscribeFromElicitation() {
    shouldSubscribeToElicitation = false
    if (elicitationSubscriptionId) {
      unsubscribeFromTopic(elicitationSubscriptionId)
      elicitationSubscriptionId = null
    }
  }

  // Handle disconnection and reconnection
  function handleDisconnect(event) {
    stopMonitor()
    socket = null
    sessionId.value = null
    wsSessionId.value = null // Cleared on disconnect — new UUID assigned on next CONNECTED
    elicitationSubscriptionId = null
    isElicitationSubscribed.value = false
    agentInitReady.value = null // Reset on disconnect — must re-init after reconnect
    subscriptions.clear()
    pendingSubscriptions.clear()

    // Stop retrying if:
    // 1. Normal closure (code 1000)
    // 2. OR Limit reached AND Chat panel is closed (not subscribed to elicitation)
    if (
      event?.code === 1000 ||
      (!shouldSubscribeToElicitation && reconnectCount >= config.reconnectAttempts)
    ) {
      connectionState.value = ConnectionState.DISCONNECTED
      return
    }

    reconnectCount++
    connectionState.value = ConnectionState.RECONNECTING
    reconnectTimer = setTimeout(() => {
      connect().catch(() => {})
    }, config.reconnectDelay)
  }

  // Disconnect from WebSocket
  function disconnect() {
    stopMonitor()
    if (reconnectTimer) {
      clearTimeout(reconnectTimer)
      reconnectTimer = null
    }

    if (socket?.readyState === WebSocket.OPEN) {
      try {
        socket.send(JSON.stringify({ command: ClientCommand.DISCONNECT }))
      } catch {
        // Ignore
      }
      socket.close(1000, t('client_disconnect'))
    }

    socket = null
    sessionId.value = null
    subscriptions.clear()
    elicitationSubscriptionId = null
    shouldSubscribeToElicitation = false
    lastAgentSelection = null
    isElicitationSubscribed.value = false
    connectionState.value = ConnectionState.DISCONNECTED
    reconnectCount = 0
  }

  // Send a message
  function send(body, destination = DESTINATIONS.AGENT_SESSION) {
    if (!socket) {
      return false
    }

    if (connectionState.value !== ConnectionState.CONNECTED) {
      return false
    }

    // Check if subscription is confirmed for Agent Session
    if (destination === DESTINATIONS.AGENT_SESSION && !isElicitationSubscribed.value) {
      return false
    }

    try {
      socket.send(
        JSON.stringify({
          command: ClientCommand.SEND,
          destination,
          body,
        })
      )
      return true
    } catch (error) {
      lastError.value = error
      return false
    }
  }

  // Send an elicitation response
  function sendElicitationResponse(requestId, action, content = {}) {
    return send(
      {
        type: 'elicitation_response',
        requestId,
        response: { action, content },
      },
      DESTINATIONS.AGENT_SESSION
    )
  }

  // Set message handler
  function onMessage(handler) {
    if (typeof handler !== 'function') return () => {}

    messageHandlers.push(handler)

    // Return unsubscribe function
    return () => {
      messageHandlers = messageHandlers.filter((h) => h !== handler)
    }
  }

  // Check if connected
  function isConnected() {
    return connectionState.value === ConnectionState.CONNECTED
  }

  // Send agent/team selection (call on agent/team change)
  async function sendAgentSelection(uuid, model, isCportal = false) {
    lastAgentSelection = { uuid, model, isCportal }
    // New agent selected — init is pending until we get init_ack
    agentInitReady.value = null

    // Wait for subscription if pending
    if (elicitationSubscriptionId && !isElicitationSubscribed.value) {
      await waitForConfirm(elicitationSubscriptionId)
    }

    const result = send(
      {
        type: 'init',
        uuid,
        model,
        isCportal,
      },
      DESTINATIONS.AGENT_SESSION
    )
    return result
  }

  // Restore state (subscriptions and init) after connection/reconnection
  async function restoreState() {
    // Restore elicitation subscription if needed
    if (shouldSubscribeToElicitation && !elicitationSubscriptionId) {
      elicitationSubscriptionId = subscribeToTopic(TOPICS.AGENT_SESSION)
    }

    // Wait for subscription confirmation
    if (elicitationSubscriptionId && !isElicitationSubscribed.value) {
      await waitForConfirm(elicitationSubscriptionId)
    }

    // Restore last agent selection if exists
    if (lastAgentSelection) {
      send(
        {
          type: 'init',
          uuid: lastAgentSelection.uuid,
          model: lastAgentSelection.model,
          isCportal: lastAgentSelection.isCportal,
        },
        DESTINATIONS.AGENT_SESSION
      )
    }
  }

  // Helper to wait for confirmation
  function waitForConfirm(id) {
    if (!pendingSubscriptions.has(id)) {
      // If not in pending but marked as subscribed, we are good
      if (isElicitationSubscribed.value && id === elicitationSubscriptionId)
        return Promise.resolve()
      // If not pending and not subscribed, we assume it's done or invalid, return resolved
      return Promise.resolve()
    }
    return pendingSubscriptions.get(id).promise
  }

  // Monitor connection health
  function startMonitor() {
    stopMonitor()
    monitorTimer = setInterval(() => {
      // If we think we're connected but socket is closing/closed/null
      if (
        connectionState.value === ConnectionState.CONNECTED &&
        (!socket || socket.readyState !== WebSocket.OPEN)
      ) {
        handleDisconnect({ code: 1006, reason: 'Connection monitor detected broken socket' })
      }
    }, config.monitorInterval)
  }

  function stopMonitor() {
    if (monitorTimer) {
      clearInterval(monitorTimer)
      monitorTimer = null
    }
  }

  return {
    connectionState,
    lastError,
    sessionId,
    wsSessionId,
    agentInitReady,
    connect,
    disconnect,
    send,
    sendElicitationResponse,
    sendAgentSelection,
    onMessage,
    isConnected,
    subscribeToTopic,
    unsubscribeFromTopic,
    subscribeToElicitation,
    unsubscribeFromElicitation,
    waitForConfirm,
  }
}

// Singleton instance
let aiWebSocketInstance = null

export function getAiWebSocket(options = {}) {
  if (!aiWebSocketInstance) {
    aiWebSocketInstance = createAiWebSocket(options)
  }
  return aiWebSocketInstance
}

export function resetAiWebSocket() {
  if (aiWebSocketInstance) {
    aiWebSocketInstance.disconnect()
    aiWebSocketInstance = null
  }
}
