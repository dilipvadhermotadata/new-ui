<template>
  <div>
    <div
      class="px-4 py-3.5 bg-[var(--nav-panel-bg)] rounded-xl border border-[var(--border-color)] cursor-pointer transition-all duration-200 hover:border-primary hover:shadow-md max-w-[80%]"
      @click="handleViewTask"
    >
      <!-- Task ID and Subject -->
      <div class="text-sm font-semibold mb-1.5 leading-snug">
        <span v-if="displayId" class="!text-[var(--page-text-color)]">{{ displayId }}:</span>
        {{ taskSubject }}
      </div>

      <MDivider v-if="hasAnyDetails" />

      <div v-if="hasAnyDetails" class="flex flex-col gap-2">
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
            <MIcon name="user" size="md" />
            {{ assignee }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import { isPortalLogin } from '@/utils/auth'
import moment from 'moment'
import { getPriorityBadgeStyle, getStatusBadgeStyle } from '../../../utils/badge'
import { parseToolResult, getRecordId } from '../../../utils/result-parser'

const { t } = useI18n()
const router = useRouter()
const modulesStore = useModulesStore()

defineOptions({
  name: 'TaskResultRenderer',
})

const props = defineProps({
  result: {
    type: [Object, String],
    default: () => ({}),
  },
})

const emit = defineEmits(['view-task'])

// Parse result - it may come as a JSON string from tool call
const parsedResult = computed(() => parseToolResult(props.result, {}))

// Extract task fields
const displayId = computed(() => parsedResult.value?.ID)

const taskSubject = computed(() => parsedResult.value?.Subject || null)

const priority = computed(() => parsedResult.value?.Priority)

const status = computed(() => parsedResult.value?.Status || null)

const assignee = computed(() => {
  const a = parsedResult.value?.Assignee
  // Filter out '---' which means unassigned
  return a && a !== '---' ? a : null
})

// Check if any detail fields exist to show the details section
const hasAnyDetails = computed(() => {
  return !!(priority.value || status.value || assignee.value)
})

// Badge styles using CSS variables with inline styles
const priorityBadgeStyle = computed(() => getPriorityBadgeStyle(priority.value))
const statusBadgeStyle = computed(() => getStatusBadgeStyle(status.value, 'task'))

// Extract URL from result for navigation
const taskUrl = computed(() => parsedResult.value?.url || null)

// Extract task ID from URL or displayId using utility function
const taskId = computed(() => getRecordId(taskUrl.value, displayId.value))

const handleViewTask = () => {
  if (taskId.value) {
    // Determine module and action based on portal context
    const moduleName = isPortalLogin() ? 'support-portal' : 'my-tasks'
    const action = isPortalLogin() ? 'view-task' : 'view'

    const route = modulesStore.getModuleRoute(moduleName, action, {
      params: {
        id: taskId.value,
      },
    })

    if (route && route.name) {
      router.push(route)
      return
    }
  }
}
</script>
