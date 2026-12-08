<template>
  <AnalyticsCard
    icon="monitor"
    color="var(--page-link-color)"
    :title="title"
    :subtitle="t('count_total_devices_patched', { count: totalDevices || 0 })"
    title-size="md"
    head-spacing="md"
  >
    <template #title-extra>
      <SuccessRatePill class="ml-auto" :rate="overallSuccessRate" overall />
    </template>

    <div v-if="platforms.length" class="grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-4">
      <BreakdownDonutTile
        v-for="platform in platforms"
        :key="platform.key"
        :title="tc(platform.key)"
        :status-data="platform.statusdata"
        :success-rate="platform.successRate"
      >
        <template #icon>
          <CustomIcon :name="OS_ICON[platform.key] || 'otherIcon'" size="sm" />
        </template>
      </BreakdownDonutTile>
    </div>
    <div v-else class="text-body text-neutral-regular">{{ NO_VALUE }}</div>
  </AnalyticsCard>
</template>

<script setup>
import { computed } from 'vue'
import constants from '@/constants'
import { useI18n } from '@/composables/useI18n'
import { NO_VALUE } from '@components/overview/overview-helpers'
import CustomIcon from '@components/custom-icon/custom-icon.vue'
import AnalyticsCard from './analytics-card.vue'
import BreakdownDonutTile from './breakdown-donut-tile.vue'
import SuccessRatePill from './success-rate-pill.vue'

defineOptions({ name: 'PlatformStatusCard' })

const props = defineProps({
  /** `platformSummary` from the analytics API, keyed by OS family. */
  platformSummary: { type: Object, default: () => ({}) },
  totalDevices: { type: Number, default: 0 },
  overallSuccessRate: { type: [String, Number], default: 0 },
  moduleName: { type: String, default: constants.PATCH_REMOTE_DEPLOYMENT },
})

const { t, tc } = useI18n()

// The server folds every Linux distro into `unix`, so these three are the only keys it sends.
const OS_ORDER = ['windows', 'mac', 'unix']
const OS_ICON = { windows: 'windowsIcon', mac: 'macosIcon', unix: 'linuxIcon' }

const TITLE_KEY = {
  [constants.REGISTRY_REMOTE_DEPLOYMENT]: 'os_wise_registry_status',
  [constants.PACKAGES_REMOTE_DEPLOYMENT]: 'os_wise_packages_status',
}

const title = computed(() => tc(TITLE_KEY[props.moduleName] || 'os_wise_patching_status'))

const platforms = computed(() => {
  const summary = props.platformSummary || {}
  const known = OS_ORDER.filter((key) => summary[key])
  const rest = Object.keys(summary).filter((key) => !OS_ORDER.includes(key) && summary[key])
  return [...known, ...rest].map((key) => ({
    key,
    statusdata: summary[key].statusdata || {},
    successRate: summary[key].successRate || 0,
  }))
})
</script>
