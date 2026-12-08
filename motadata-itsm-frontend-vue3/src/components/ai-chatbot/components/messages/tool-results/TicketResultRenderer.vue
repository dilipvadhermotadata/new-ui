<template>
  <div>
    <div
      class="px-4 py-3.5 bg-[var(--nav-panel-bg)] rounded-xl border border-[var(--border-color)] cursor-pointer transition-all duration-200 hover:border-primary hover:shadow-md max-w-[ %]"
      @click="handleViewTicket"
    >
      <!-- Ticket ID and Subject -->
      <div class="text-sm font-semibold mb-1.5 leading-snug">
        <span v-if="displayId" class="!text-[var(--page-text-color)]">{{ displayId }}:</span>
        {{ ticketSubject }}
      </div>

      <!-- Date/Time -->
      <div
        v-if="formattedDate"
        class="flex items-center gap-1.5 text-xs text-[var(--neutral-regular)] mb-3"
        :class="{ 'pb-3 border-b border-[var(--border-color)]': hasAnyDetails }"
      >
        <MIcon name="clock" size="xs" />
        <span>{{ formattedDate }}</span>
      </div>

      <!-- Details Grid -->
      <div v-if="hasAnyDetails" class="flex flex-col gap-2 mb-3">
        <div v-if="requester" class="flex items-center gap-3">
          <span class="text-[13px] text-[var(--neutral-regular)] min-w-[70px]"
            >{{ t('requester') }}:</span
          >
          <span class="flex items-center gap-1.5 text-[13px] text-[var(--neutral-dark)]">
            <MIcon name="user" size="md" />
            {{ requester }}
          </span>
        </div>
        <div v-if="priority" class="flex items-center gap-3">
          <span class="text-[13px] text-[var(--neutral-regular)] min-w-[70px]"
            >{{ t('priority') }}:</span
          >
          <span class="px-2.5 py-0.5 rounded text-xs font-medium" :style="priorityBadgeStyle">{{
            priority
          }}</span>
        </div>
        <div v-if="status" class="flex items-center gap-3">
          <span class="text-[13px] text-[var(--neutral-regular)] min-w-[70px]"
            >{{ t('status') }}:</span
          >
          <span class="px-2.5 py-0.5 rounded text-xs font-medium" :style="statusBadgeStyle">{{
            status
          }}</span>
        </div>
        <div v-if="assignee" class="flex items-center gap-3">
          <span class="text-[13px] text-[var(--neutral-regular)] min-w-[70px]"
            >{{ t('assignee') }}:</span
          >
          <span class="flex items-center gap-1.5 text-[13px] text-[var(--neutral-dark)]">
            <MIcon name="user" size="xs" />
            {{ assignee }}
          </span>
        </div>
      </div>

      <!-- Notification Note -->
      <div
        v-if="showNotification"
        class="text-xs text-[var(--neutral-regular)] italic pt-2.5 border-t border-[var(--border-color)]"
      >
        {{ t('email_notifications_ticket_updates') }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import { formatRelativeDate } from '@/utils/date'
import { isPortalLogin } from '@/utils/auth'
import moment from 'moment'
import Constants from '@/constants'
import { getPriorityBadgeStyle, getStatusBadgeStyle } from '../../../utils/badge'
import { parseToolResult, getRecordId } from '../../../utils/result-parser'

const { t } = useI18n()
const router = useRouter()
const modulesStore = useModulesStore()

defineOptions({
  name: 'TicketResultRenderer',
})

const props = defineProps({
  result: {
    type: [Object, String],
    default: () => ({}),
  },
})

const emit = defineEmits(['view-ticket'])

// Parse result - it may come as a JSON string from tool call
const parsedResult = computed(() => parseToolResult(props.result, {}))

// Get the arguments object if it exists (for create_request responses)
const args = computed(() => parsedResult.value?.arguments || {})

// Check if this is a success response
const isSuccess = computed(() => parsedResult.value?.status === 'success')

// Extract ticket fields - check both top-level and arguments
const displayId = computed(
  () =>
    parsedResult.value?.ID || // From create_incident response (e.g., "INC-47")
    parsedResult.value?.displayId ||
    parsedResult.value?.display_id ||
    parsedResult.value?.ticketNo ||
    args.value?.ticketNo
)

const ticketSubject = computed(
  () =>
    parsedResult.value?.Subject ||
    parsedResult.value?.subject ||
    args.value?.Subject ||
    args.value?.subject ||
    parsedResult.value?.name ||
    parsedResult.value?.title ||
    null
)

const priority = computed(() => {
  // Check result first (capitalized from create_incident response)
  const p =
    parsedResult.value?.Priority ||
    parsedResult.value?.priority ||
    args.value?.Priority ||
    args.value?.priority ||
    parsedResult.value?.priorityName
  return p || null
})

const status = computed(() => {
  // Check result first (from create_incident response)
  if (parsedResult.value?.Status) {
    return parsedResult.value.Status
  }
  // Check lowercase variants
  if (parsedResult.value?.status && parsedResult.value?.status !== 'success') {
    return parsedResult.value.status
  }
  // Check in args
  if (args.value?.Status) {
    return args.value.Status
  }
  if (args.value?.status) {
    return args.value.status
  }
  // Check statusName
  if (parsedResult.value?.statusName) {
    return parsedResult.value.statusName
  }
  // No default - return null if not found
  return null
})

const assignee = computed(() => {
  // Check Assignee from result (capitalized from create_incident response)
  const a = parsedResult.value?.Assignee
  // Filter out '---' which means unassigned
  return a && a !== '---' ? a : null
})

const requester = computed(() => {
  // Check Requester from result
  const r = parsedResult.value?.Requester || parsedResult.value?.requester
  // Filter out '---' which means no requester
  return r && r !== '---' ? r : null
})

const formattedDate = computed(() => {
  const date =
    parsedResult.value?.createdTime || parsedResult.value?.created_at || moment().valueOf()
  return formatRelativeDate(date, { showTimeForToday: true })
})

const showNotification = computed(() => true)

// Check if any detail fields exist to show the details section
const hasAnyDetails = computed(() => {
  return !!(requester.value || priority.value || status.value || assignee.value)
})

// Badge styles using CSS variables with inline styles
const priorityBadgeStyle = computed(() => getPriorityBadgeStyle(priority.value))
const statusBadgeStyle = computed(() => getStatusBadgeStyle(status.value))

// Extract URL from result for navigation
const ticketUrl = computed(() => parsedResult.value?.url)

// Extract ticket ID from URL or displayId using utility function
const ticketId = computed(() => getRecordId(ticketUrl.value, displayId.value))

const handleViewTicket = () => {
  // Use modulesStore to get the proper route for viewing the ticket
  // This renderer is for requests only (incidents and service requests)
  if (ticketId.value) {
    const isPortal = isPortalLogin()
    const moduleName = isPortal ? 'support-portal' : 'ticket'
    const routeAction = isPortal ? 'view-request' : 'view'

    // Prepare params based on context
    const params = { id: ticketId.value }
    if (!isPortal) {
      params.ticketType = Constants.REQUEST // Only needed for technician portal
    }

    const route = modulesStore.getModuleRoute(moduleName, routeAction, {
      params,
    })

    if (route && route.name) {
      router.push(route)
    }
  } else if (ticketUrl.value) {
    // Fallback to URL navigation if we couldn't extract the ID
    router.push(ticketUrl.value)
  }

  // Still emit the event for backward compatibility
  emit('view-ticket', parsedResult.value)
}
</script>
