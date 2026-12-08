<script setup>
import { ref, onMounted, onUnmounted, getCurrentInstance } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/state/auth/authStore'
// Core store, already in the main bundle app-wide — import statically so the
// import() here isn't an ineffective (non-splitting) dynamic import.
import { usePreferenceStore } from '@/state/preference/preferenceStore'
import SockJS from 'sockjs-client'
import Stomp from 'webstomp-client'
import Bus from '@utils/emitter'
import { getNotificationPermission, showDesktopNotification } from '@utils/desktop-notifications'
import { transformNotification } from '@data/notification'
import { getDetailLinkForModule } from '@utils/get-module-detail-link'
import { token, isLoggedIn, getCurrentUser } from '@utils/auth'
import { getMtdtHandshakeTokenApi } from '@modules/auth/auth-api'
import Constants from '@constants'

const CHANNEL = '/users/refreshvuex/key'
const CHAT_CHANNEL = '/users/refreshvuex/chat'
const CHAT_COUNT_CHANNEL = '/users/refreshvuex/pendingChatCount'
const RECONNECT_TIME = 2000 // in miliseconds
const UINOTIFICATION_CHANNEL = '/users/refreshvuex/webnotification'
const UINOTIFICATIONCOUNT_CHANNEL = '/users/refreshvuex/webnotification/count'
const DOWNLOAD_CHANNEL = '/users/refreshvuex/downloadhistory/status'

const ActionsMap = [
  { serverKey: 'branding', vuexKey: 'branding', action: 'fetch' },
  { serverKey: 'form_request', vuexKey: 'form/request', action: 'fetch' },
  { serverKey: 'form_problem', vuexKey: 'form/problem', action: 'fetch' },
  { serverKey: 'form_change', vuexKey: 'form/change', action: 'fetch' },
  { serverKey: 'form_release', vuexKey: 'form/release', action: 'fetch' },
  { serverKey: 'form_asset', vuexKey: 'form/asset', action: 'fetch' },
  { serverKey: 'form_user', vuexKey: 'form/user', action: 'fetch' },
  { serverKey: 'form_feedback', vuexKey: 'form/feedback', action: 'fetch' },
  { serverKey: 'form_purchase', vuexKey: 'form/purchase', action: 'fetch' },
  { serverKey: 'form_task', vuexKey: 'form/task', action: 'fetch' },
  { serverKey: 'form_project', vuexKey: 'form/project', action: 'fetch' },
  { serverKey: 'form_contract', vuexKey: 'form/contract', action: 'fetch' },
  {
    serverKey: 'form_msp_company',
    vuexKey: 'form/msp_company',
    action: 'fetch',
  },
  { serverKey: 'impact', vuexKey: 'impact', action: 'fetch' },
  { serverKey: 'location', vuexKey: 'location', action: 'fetch' },
  { serverKey: 'organization', vuexKey: 'organization', action: 'fetch' },
  {
    serverKey: 'savedqualification_request',
    vuexKey: 'page/request',
    action: 'fetch',
  },
  {
    serverKey: 'savedqualification_problem',
    vuexKey: 'page/problem',
    action: 'fetch',
  },
  {
    serverKey: 'savedqualification_change',
    vuexKey: 'page/change',
    action: 'fetch',
  },

  {
    serverKey: 'savedqualification_release',
    vuexKey: 'page/release',
    action: 'fetch',
  },
  {
    serverKey: 'savedqualification_asset_hardware',
    vuexKey: 'page/asset_hardware',
    action: 'fetch',
  },
  {
    serverKey: 'savedqualification_asset_software',
    vuexKey: 'page/asset_software',
    action: 'fetch',
  },
  {
    serverKey: 'savedqualification_asset_non_it',
    vuexKey: 'page/asset_non_it',
    action: 'fetch',
  },
  {
    serverKey: 'savedqualification_asset_consumable',
    vuexKey: 'page/asset_consumable',
    action: 'fetch',
  },
  {
    serverKey: 'savedqualification_task',
    vuexKey: 'page/task',
    action: 'fetch',
  },
  {
    serverKey: 'savedqualification_purchase',
    vuexKey: 'page/purchase',
    action: 'fetch',
  },
  {
    serverKey: 'savedqualification_contract',
    vuexKey: 'page/contract',
    action: 'fetch',
  },
  {
    serverKey: 'savedqualification_project',
    vuexKey: 'page/project',
    action: 'fetch',
  },
  {
    serverKey: 'tenantpreference',
    vuexKey: 'preference',
    action: 'fetchTenantPreference',
  },
  {
    serverKey: 'priority',
    vuexKey: 'priority',
    action: 'fetch',
  },
  {
    serverKey: 'source',
    vuexKey: 'source',
    action: 'fetch',
  },
  { serverKey: 'status_request', vuexKey: 'status/request', action: 'fetch' },
  { serverKey: 'status_problem', vuexKey: 'status/problem', action: 'fetch' },
  { serverKey: 'status_change', vuexKey: 'status/change', action: 'fetch' },
  { serverKey: 'status_release', vuexKey: 'status/release', action: 'fetch' },
  {
    serverKey: 'supportportal_config',
    vuexKey: 'supportPortalConfig',
    action: 'fetch',
  },
  {
    serverKey: 'sso_config',
    vuexKey: 'ssoConfig',
    action: 'fetch',
  },
  {
    serverKey: 'technician',
    vuexKey: 'technician',
    action: 'fetch',
  },
  {
    serverKey: 'urgency',
    vuexKey: 'urgency',
    action: 'fetch',
  },
  {
    serverKey: 'group',
    vuexKey: 'userGroup/technician',
    action: 'fetch',
  },
  {
    serverKey: 'group',
    vuexKey: 'userGroup/requester',
    action: 'fetch',
  },
  { serverKey: 'department', vuexKey: 'department', action: 'fetch' },
  {
    serverKey: 'category_request',
    vuexKey: 'category/request',
    action: 'fetch',
  },
  {
    serverKey: 'category_problem',
    vuexKey: 'category/problem',
    action: 'fetch',
  },
  { serverKey: 'category_change', vuexKey: 'category/change', action: 'fetch' },
  {
    serverKey: 'category_release',
    vuexKey: 'category/release',
    action: 'fetch',
  },
  {
    serverKey: 'field_mapping',
    vuexKey: 'fieldMapping/request',
    action: 'fetch',
  },
  {
    serverKey: 'software_type',
    vuexKey: 'softwareType',
    action: 'fetch',
  },
  {
    serverKey: 'msp_config',
    vuexKey: 'mspConfig',
    action: 'fetch',
  },
  {
    serverKey: 'logout',
    vuexKey: 'auth',
    action: 'logout',
  },
  {
    serverKey: 'logoutconcurrent',
    vuexKey: 'auth',
    action: 'logoutconcurrent',
  },
  {
    serverKey: 'currency',
    vuexKey: 'currency',
    action: 'fetch',
  },
  {
    serverKey: 'ai_governance_config',
    vuexKey: 'aiGovernance',
    action: 'fetchConfig',
  },
]

// Props
const props = defineProps({
  supportedVuexActions: { type: Array, default: undefined },
})

// Router, Store and Instance
const router = useRouter()
const authStore = useAuthStore()
const instance = getCurrentInstance()

// Reactive data
const connected = ref(false)
const executableActionMap = ref(new Map())
const immediateSync = ref(false)
const socket = ref(null)
const stompClient = ref(null)
let vuexQueueCallInterval = null

// Methods
const fetchSocketToken = () => {
  return getMtdtHandshakeTokenApi()
    .then(({ token }) => token)
    .catch((error) => {
      console.error('Failed to fetch MTDT handshake token:', error)
      throw error
    })
}

const reconnect = () => {
  setTimeout(() => {
    connect()
  }, RECONNECT_TIME)
}

const makeSocket = () => {
  if (isLoggedIn()) {
    return fetchSocketToken()
      .then((mtdtToken) => {
        const URL = `${window.location.origin}/api/public/mtdtsocket?mtdt=${mtdtToken}`
        socket.value = new SockJS(URL)
        stompClient.value = Stomp.over(socket.value)

        // Disable STOMP debug in production
        stompClient.value.debug = () => {}

        return stompClient.value
      })
      .catch((error) => {
        console.error('Failed to create socket:', error)
        throw error
      })
  }
  return Promise.resolve(null)
}

const connect = () => {
  if (!isLoggedIn()) {
    return
  }

  makeSocket()
    .then((client) => {
      if (!client) {
        return
      }

      client.connect(
        {
          Authorization: `Bearer ${token()}`,
        },
        (frame) => {
          Bus.emit('socket_connected')
          connected.value = true

          stompClient.value.subscribe(CHANNEL, (payload) => {
            if (immediateSync.value) {
              // Trigger refetch of action
              triggerAction(payload.body)
            } else {
              const parts = payload.body.split('|')
              const eventType = parts[0]
              const executionOn = parts[1]

              // For logoutconcurrent, process immediately (no queue)
              if (eventType && eventType.toLowerCase().startsWith('logoutconcurrent')) {
                // Forward the original eventType (may include token suffix)
                triggerAction(eventType)
                return
              }

              const eventObj = {
                eventType,
                executionOn,
              }

              // check action already in queue or not
              if (!executableActionMap.value.has(eventObj.eventType)) {
                executableActionMap.value.set(eventObj.eventType, eventObj)
              }
            }
          })
          stompClient.value.subscribe(CHAT_CHANNEL, (payload) => {
            let body
            if (typeof payload.body === 'string') {
              body = JSON.parse(payload.body)
            } else {
              body = payload.body
            }
            Bus.emit('chat_channel_updated', body)
          })
          stompClient.value.subscribe(CHAT_COUNT_CHANNEL, (payload) => {
            Bus.emit('pending_chat_count_updated', parseInt(payload.body))
          })
          stompClient.value.subscribe(UINOTIFICATION_CHANNEL, (payload) => {
            let body
            if (typeof payload.body === 'string') {
              body = JSON.parse(payload.body)
            } else {
              body = payload.body
            }
            getNotificationPermission()
              .then(() => {
                if (authStore.user?.id === body.userId) {
                  showDesktopNotification('', body.title, () => {
                    const notification = transformNotification(body)
                    const link = getDetailLinkForModule(
                      notification.refModel,
                      notification.linkId,
                      instance?.appContext.config.globalProperties.$modules,
                      notification.type
                    )
                    if (link.link) {
                      router.push(link.link)
                    }
                  })
                }
              })
              .catch(() => {
                Bus.emit('ui_notification_updated', body)
              })
          })
          stompClient.value.subscribe(UINOTIFICATIONCOUNT_CHANNEL, (payload) => {
            let body
            if (typeof payload.body === 'string') {
              body = JSON.parse(payload.body)
            } else {
              body = payload.body
            }
            Bus.emit('ui_notification_count_updated', body)
          })
          stompClient.value.subscribe(DOWNLOAD_CHANNEL, (payload) => {
            let body
            if (typeof payload.body === 'string') {
              body = JSON.parse(payload.body)
            } else {
              body = payload.body
            }
            Bus.emit('download_status_updated', body)
          })
        },
        (error) => {
          connected.value = false
          reconnect()
        }
      )
    })
    .catch((error) => {
      connected.value = false
      reconnect()
    })
}

const disconnect = () => {
  if (stompClient.value) {
    stompClient.value.disconnect()
  }
  connected.value = false
}

// Map Vuex-style actions to Pinia store actions
const dispatchToPiniaStore = async (vuexKey, actionName) => {
  // Store mapping from Vuex keys to Pinia store imports
  const storeMapping = {
    branding: () => import('@/state/branding/brandingStore').then((m) => m.useBrandingStore),
    impact: () => import('@/state/impact/impactStore').then((m) => m.useImpactStore),
    location: () => import('@/state/location/locationStore').then((m) => m.useLocationStore),
    organization: () =>
      import('@/state/organization/organizationStore').then((m) => m.useOrganizationStore),
    preference: () => usePreferenceStore,
    priority: () => import('@/state/priority/priorityStore').then((m) => m.usePriorityStore),
    source: () => import('@/state/source/sourceStore').then((m) => m.useSourceStore),
    supportPortalConfig: () =>
      import('@/state/support-portal-config/supportPortalConfigStore').then(
        (m) => m.useSupportPortalConfigStore
      ),
    ssoConfig: () => import('@/state/sso-config/ssoConfigStore').then((m) => m.useSsoConfigStore),
    technician: () =>
      import('@/state/technician/technicianStore').then((m) => m.useTechnicianStore),
    urgency: () => import('@/state/urgency/urgencyStore').then((m) => m.useUrgencyStore),
    department: () =>
      import('@/state/department/departmentStore').then((m) => m.useDepartmentStore),
    softwareType: () =>
      import('@/state/software-type/softwareTypeStore').then((m) => m.useSoftwareTypeStore),
    mspConfig: () => import('@/state/msp-config/mspConfigStore').then((m) => m.useMspConfigStore),
    currency: () => import('@/state/currency/currencyStore').then((m) => m.useCurrencyStore),
    auth: () => Promise.resolve(() => authStore),
    aiGovernance: () =>
      import('@/state/ai-governance/aiGovernanceStore').then((m) => m.useAiGovernanceStore),
  }

  // Check if this is a dynamic store (form/*, status/*, category/*, page/*, userGroup/*, fieldMapping/*)
  const isDynamicStore = vuexKey.includes('/')

  if (isDynamicStore) {
    const [storeType, moduleName] = vuexKey.split('/')

    // Map to the correct store based on store type
    let storeImporter = null
    let dynamicModuleName = moduleName

    // Map module names to constants
    const moduleNameToConstant = {
      request: Constants.REQUEST,
      problem: Constants.PROBLEM,
      change: Constants.CHANGE,
      release: Constants.RELEASE,
      asset: Constants.ASSET,
      user: Constants.USER,
      feedback: Constants.FEEDBACK,
      purchase: Constants.PURCHASE,
      task: Constants.TASK,
      project: Constants.PROJECT,
      contract: Constants.CONTRACT,
      msp_company: Constants.MSP_COMPANY,
      asset_hardware: Constants.ASSET_HARDWARE,
      asset_software: Constants.ASSET_SOFTWARE,
      asset_non_it: Constants.ASSET_NON_IT,
      asset_consumable: Constants.ASSET_CONSUMABLE,
    }

    // Convert module name to constant if mapping exists
    if (moduleNameToConstant[moduleName]) {
      dynamicModuleName = moduleNameToConstant[moduleName]
    }

    switch (storeType) {
      case 'form':
        storeImporter = () => import('@/state/form/formStore').then((m) => m.useFormStore)
        break
      case 'status':
        storeImporter = () => import('@/state/status/statusStore').then((m) => m.useStatusStore)
        break
      case 'category':
        storeImporter = () =>
          import('@/state/category/categoryStore').then((m) => m.useCategoryStore)
        break
      case 'page':
        storeImporter = () => import('@/state/page/pageStore').then((m) => m.usePageStore)
        break
      case 'userGroup':
        storeImporter = () =>
          import('@/state/user-group/userGroupStore').then((m) => m.useUserGroupStore)
        break
      case 'fieldMapping':
        storeImporter = () =>
          import('@/state/field-mapping/fieldMappingStore').then((m) => m.useFieldMappingStore)
        break
      default:
        console.warn(`Unknown dynamic store type: ${storeType}`)
        return
    }

    if (storeImporter) {
      try {
        const useStore = await storeImporter()
        const store = useStore()

        // Socket events should force re-fetch to bypass cache
        const forcePayload = { force: true, skipidlecheck: true }

        // For dynamic stores, call fetch with module name
        if (actionName === 'fetch' && typeof store.fetch === 'function') {
          await store.fetch(dynamicModuleName, forcePayload)
        } else if (typeof store[actionName] === 'function') {
          // Try calling the action directly
          await store[actionName](dynamicModuleName, forcePayload)
        }
      } catch (error) {
        console.warn(`Could not dispatch ${actionName} to dynamic store ${vuexKey}:`, error.message)
      }
    }
  } else {
    // Handle non-dynamic stores
    const storeImporter = storeMapping[vuexKey]
    if (!storeImporter) {
      console.warn(`No Pinia store mapping found for Vuex key: ${vuexKey}`)
      return
    }

    try {
      const useStore = await storeImporter()
      const store = useStore()

      // Socket events should force re-fetch to bypass cache
      const forcePayload = { force: true, skipidlecheck: true }

      // Handle special actions
      if (actionName === 'fetch') {
        if (typeof store.fetch === 'function') {
          await store.fetch(forcePayload)
        } else if (typeof store.fetchAll === 'function') {
          await store.fetchAll(forcePayload)
        }
      } else if (
        actionName === 'fetchTenantPreference' &&
        typeof store.fetchTenantPreference === 'function'
      ) {
        await store.fetchTenantPreference(forcePayload)
      } else if (actionName === 'logout' && vuexKey === 'auth') {
        store.logout()
      } else if (actionName === 'logoutconcurrent' && vuexKey === 'auth') {
        // In Vue 2, logoutconcurrent action doesn't exist in auth store, so it's ignored
        // Only the socket event emission happens (see lines 603-607)
        // Don't call store.logout() here to match Vue 2 behavior
      } else if (typeof store[actionName] === 'function') {
        await store[actionName](forcePayload)
      }
    } catch (error) {
      // Store might not exist or action might not be available
      console.warn(`Could not dispatch ${actionName} to store ${vuexKey}:`, error.message)
    }
  }
}

const triggerAction = async (key) => {
  const action = ActionsMap.filter(
    (x) =>
      x.serverKey.toLowerCase() === key.toLowerCase() ||
      key.toLowerCase() === `${x.serverKey}-${token()}`.toLowerCase() // will validate the local token with the token received from server
  )

  // if this action is not supported then skip it.
  if (action.length) {
    for (const a of action) {
      if (props.supportedVuexActions && props.supportedVuexActions.indexOf(a.vuexKey) === -1) {
        continue
      }

      try {
        // Map Vuex-style action to Pinia store action
        await dispatchToPiniaStore(a.vuexKey, a.action)
      } catch (error) {
        console.warn(`Failed to dispatch action ${a.vuexKey}/${a.action}:`, error)
      }

      if (a.serverKey === 'logout') {
        const currentUser = getCurrentUser()
        Bus.emit('auth:logout', currentUser)
      }
      if (a.serverKey === 'logoutconcurrent') {
        // User security -> disable concurrent login
        const currentUser = getCurrentUser()
        Bus.emit('logout_concurrent', currentUser)
      }
    }
  }
}

const executeVuexCallActions = () => {
  if (executableActionMap.value.size > 0) {
    executableActionMap.value.forEach((eventObj, key) => {
      if (eventObj.executionOn) {
        setTimeout(() => {
          executableActionMap.value.delete(key)
          triggerAction(key)
        }, eventObj.executionOn * 1000)
      } else {
        executableActionMap.value.delete(key)
        triggerAction(key)
      }
    })
  }
}

// Lifecycle hooks
const logoutHandler = (data) => {
  disconnect()
}

onMounted(() => {
  Bus.on('auth:logout', logoutHandler)
  getNotificationPermission()
  connect()

  if (!immediateSync.value) {
    // 6 seconds interval for batch processing
    vuexQueueCallInterval = setInterval(() => {
      executeVuexCallActions()
    }, 60000)
  }
})

onUnmounted(() => {
  Bus.off('auth:logout', logoutHandler)
  disconnect()
  if (vuexQueueCallInterval) {
    clearInterval(vuexQueueCallInterval)
    vuexQueueCallInterval = null
  }
})
</script>

<template>
  <slot :connected="connected" />
</template>
