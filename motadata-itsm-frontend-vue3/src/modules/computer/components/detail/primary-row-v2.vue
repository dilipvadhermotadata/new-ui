<template>
  <DetailMetaRow :entries="metaEntries" :tags="statusTags">
    <template #entry-icon="{ entry }">
      <MIcon v-if="entry.icon" :name="entry.icon" size="sm" class="text-primary" />
      <FlotoDot v-else-if="entry.color" :size="8" :bg="entry.color" />
    </template>
  </DetailMetaRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import datetime from '@/filters/datetime'
import { useLicenseComputed } from '@/state/license/helpers'
import { systemHealthColor } from '@/modules/computer/helpers/options-map'
import DetailMetaRow from '@/components/detail-card/detail-meta-row.vue'

defineOptions({ name: 'ComputerPrimaryRowV2' })

const props = defineProps({
  resource: { type: Object, required: true },
})

const { tc } = useI18n()
const { availableModules } = useLicenseComputed()

// Shared with useComputerFields.js so the strip and the sidebar dot can't
// render the same health state in two different colors.
const HEALTH_COLOR = systemHealthColor()

const hasPatchLicense = computed(() => (availableModules.value || []).includes(Constants.PATCH))

const metaEntries = computed(() => {
  const r = props.resource
  const entries = []
  if (hasPatchLicense.value) {
    entries.push({
      key: 'healthType',
      label: tc('system_health'),
      color: HEALTH_COLOR[r.healthType],
      value: r.healthType ? tc(r.healthType) : '---',
    })
  }
  entries.push({ key: 'osName', label: tc('os_name'), value: r.osName || '---' })
  entries.push({ key: 'ipAddress', label: tc('ip_address'), value: r.ipAddress || '---' })
  if (hasPatchLicense.value) {
    // Reference paints a non-zero missing count red as the one warning in the strip.
    entries.push({
      key: 'missingPatch',
      label: tc('missing_patch', 2),
      value: String(r.missingPatch || 0),
      valueStyle: r.missingPatch ? { color: 'var(--secondary-red)' } : undefined,
    })
  }
  entries.push({
    key: 'lastRefreshCallTime',
    label: tc('last_scan'),
    value: r.lastRefreshCallTime ? datetime(r.lastRefreshCallTime) : '---',
  })
  return entries
})

// A pending reboot is an alert, not a field: it shows only when one is due.
const statusTags = computed(() =>
  hasPatchLicense.value && props.resource.rebootRequired
    ? [{ key: 'rebootRequired', label: tc('reboot_required'), tone: 'danger', icon: 'rotate-ccw' }]
    : []
)
</script>
