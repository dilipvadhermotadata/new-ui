<template>
  <div class="inline-flex items-center gap-2">
    <!-- Pill 1 — "Last Sync : <time-ago>" — always visible when we have a date. -->
    <MTooltip v-if="lastSyncDate">
      <template #trigger>
        <MTag
          :closable="false"
          class="cursor-default inline-flex items-center !bg-transparent !text-neutral-darker !border-neutral-lighter"
          data-status="last-sync-time"
          role="status"
        >
          <MIcon name="clock" size="sm" class="text-neutral-darker" />
          <span class="text-neutral-darker">
            {{ t('last_sync_time_label', { time: relativeTime }) }}
          </span>
        </MTag>
      </template>
      {{ absoluteTime }}
    </MTooltip>

    <!-- Pill 2 — status pill with per-state icon (success/failed/in_process). -->
    <MPopover
      v-if="visible && showFailurePopover"
      trigger="hover"
      placement="bottomRight"
      :arrow="false"
      :align="{ offset: [0, 8] }"
      :overlay-style="{ width: '340px' }"
    >
      <template #trigger>
        <MTag
          :closable="false"
          :style="statusTagStyle"
          class="cursor-default inline-flex items-center"
          :data-status="displayStatus"
          role="status"
        >
          <MIcon :name="statusIcon" size="sm" :class="['mr-1', statusIconClass]" />
          <span>{{ statusText }}</span>
        </MTag>
      </template>
      <template #title>
        <div class="flex flex-col gap-0.5">
          <span class="text-md font-semibold">
            {{ tc('patch_repository_sync_failed') }}
          </span>
        </div>
      </template>
      <template #content>
        <div class="flex flex-col gap-3 py-1 text-left">
          <section>
            <div class="text-sm font-semibold mb-1">
              {{ tc('internet_or_proxy_issue') }}
            </div>
            <div class="text-sm text-neutral-darker leading-snug">
              {{ tc('internet_or_proxy_issue_resolution') }}
            </div>
          </section>
          <div class="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-neutral-light">
            <div class="flex-1 border-t border-neutral-lighter"></div>
            <span>{{ tc('or') }}</span>
            <div class="flex-1 border-t border-neutral-lighter"></div>
          </div>
          <section>
            <div class="text-sm font-semibold mb-1">
              {{ tc('air_gap_environment_patch_db_missing') }}
            </div>
            <i18n-t
              keypath="air_gap_environment_patch_db_missing_resolution"
              tag="div"
              class="text-sm text-neutral-darker leading-snug"
            >
            <template v-slot:path>
              <code
                class="px-1 py-0.5 mx-0.5 bg-neutral-lightest border border-neutral-lighter rounded font-mono text-[11px] text-neutral-darker"
              >
                /main-server/config
              </code>
            </template>
              <template v-slot:setting>
                <b class="font-semibold text-neutral-darker">{{ tc('enable_schedule_setting') }}</b>
              </template>
            </i18n-t>
          </section>
        </div>
      </template>
    </MPopover>

    <!-- Non-failure status (success / in_process) — same pill shape, no popover. -->
    <MTag
      v-else-if="visible"
      :closable="false"
      :style="statusTagStyle"
      class="cursor-default inline-flex items-center"
      :data-status="displayStatus"
      role="status"
    >
      <MIcon :name="statusIcon" size="sm"  />
      <span>{{ statusText }}</span>
    </MTag>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { colors, getTagStyleFromColor } from '@/utils/color'
import { usePreferenceComputed } from '@/state/preference/helpers'
import timeagoFilter from '@/filters/timeago.js'
import datetimeFilter from '@/filters/datetime.js'

defineOptions({ name: 'LastSyncTag' })

const props = defineProps({
  // lastSyncStatus from API: 'success' | 'failed' | 'in_process' | null
  status: {
    type: String,
    default: null,
    validator: (v) => v === null || ['success', 'failed', 'in_process'].includes(v),
  },
  // Drives the trigger label: true → "Schedule", false → "Manual"
  isEnableSchedule: { type: Boolean, default: false },
  // Epoch ms — drives the always-visible "Last Sync : <time-ago>" pill.
  // The tooltip surfaces the absolute datetime.
  lastSyncDate: { type: Number, default: 0 },
})

const { t, tc } = useI18n()
const { theme } = usePreferenceComputed()

const displayStatus = computed(() => props.status)

// Pill 2 renders for any known status; on success it's a quiet "all good"
// confirmation, on failed it's a clickable warning, on in_process it's an
// animated indicator.
const visible = computed(() => Boolean(props.status))

const showFailurePopover = computed(() => displayStatus.value === 'failed')

const color = computed(() => {
  if (displayStatus.value === 'success') return colors.success
  if (displayStatus.value === 'failed') return colors.error
  if (displayStatus.value === 'in_process') return colors.warning
  return colors['neutral-light']
})

// Per-status icon — all FontAwesome names already used elsewhere in the codebase.
const statusIcon = computed(() => {
  if (displayStatus.value === 'success') return 'check-circle'
  if (displayStatus.value === 'failed') return 'exclamation-triangle'
  if (displayStatus.value === 'in_process') return 'sync'
  return ''
})

const statusTagStyle = computed(() => getTagStyleFromColor(color.value, theme.value) || {})

const triggerLabel = computed(() => (props.isEnableSchedule ? tc('schedule') : tc('manual')))

const relativeTime = computed(() => (props.lastSyncDate ? timeagoFilter(props.lastSyncDate) : ''))
const absoluteTime = computed(() => (props.lastSyncDate ? datetimeFilter(props.lastSyncDate) : ''))

// Status pill text. in_process is trigger-agnostic; success/failed both
// resolve through a single parameterised key (`last_sync_label`) so
// translators control word order, separator, and status capitalisation.
const statusText = computed(() => {
  if (displayStatus.value === 'in_process') return tc('sync_in_progress')
  if (displayStatus.value === 'success') {
    return t('last_sync_label', { status: tc('success'), trigger: triggerLabel.value })
  }
  if (displayStatus.value === 'failed') {
    return t('last_sync_label', { status: tc('failed'), trigger: triggerLabel.value })
  }
  return ''
})
</script>
