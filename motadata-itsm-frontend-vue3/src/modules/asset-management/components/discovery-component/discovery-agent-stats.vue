<template>
  <div>
    <MRow class="mb-3 w-full" :gutter="6">
      <MCol :size="4">
        <div
          class="bg-gradient rounded p-4 border border-solid border-neutral-lighter h-full flex flex-col justify-between"
        >
          <div class="text-neutral font-semibold mb-1">{{ tc('total_machines') }}</div>
          <div class="text-xl font-semibold">{{ kpi.totalAgents || 0 }}</div>
          <div class="mt-1">
            <span class="text-neutral font-semibold">+{{ kpi.recentlyCreatedAgents || 0 }}</span>
            <span class="text-light ml-1">{{ t('in_the_last_24_hours') }}</span>
          </div>
        </div>
      </MCol>
      <MCol :size="4">
        <div
          class="bg-gradient rounded p-4 border border-solid border-neutral-lighter h-full flex flex-col justify-between"
        >
          <div class="text-neutral font-semibold mb-1">{{ tc('agent_availability') }}</div>
          <div class="text-xl font-semibold text-success mb-0">{{ fleetHealthPercent }}%</div>
          <ProgressViewer
            type="line"
            :model-value="fleetHealthPercent"
            :size="6"
            :stroke-width="2"
            :show-info="false"
            :stroke-color="'var(--secondary-green)'"
          />
          <div class="text-light flex justify-between">
            <span
              >{{ tc('online') }}:
              <span class="text-neutral font-semibold">{{ kpi.activeAgents || 0 }}</span></span
            >
            <span
              >{{ tc('offline') }}:
              <span class="text-neutral font-semibold">{{ kpi.inactiveAgents || 0 }}</span></span
            >
          </div>
        </div>
      </MCol>
      <MCol :size="4">
        <div
          class="bg-gradient rounded p-4 border border-solid border-neutral-lighter h-full flex flex-col justify-between"
        >
          <div class="text-neutral font-semibold mb-1">{{ tc('active_upgrades') }}</div>
          <div class="text-xl font-semibold">{{ kpi.activeUpgrades || 0 }}</div>
          <div class="text-light flex justify-between">
            <span
              >{{ tc('in_progress') }}:
              <span class="text-neutral font-semibold">{{
                kpi.inProgressUpgrades || 0
              }}</span></span
            >
            <span
              >{{ tc('queued') }}:
              <span class="text-neutral font-semibold">{{ kpi.queuedUpgrades || 0 }}</span></span
            >
          </div>
        </div>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getAgentOverviewKpiApi } from '../../api/discovery-agents-api'
import ProgressViewer from '@/components/numeric-slider/progress-viewver.vue'

defineOptions({
  name: 'DiscoveryAgentStats',
})

const { t, tc } = useI18n()

const kpi = ref({})

const fleetHealthPercent = computed(() => {
  const total = kpi.value.totalAgents || 0
  const active = kpi.value.activeAgents || 0
  if (total <= 0) return 0
  const pct = (active / total) * 100
  return Math.max(0, Math.min(100, Number(pct.toFixed(2))))
})

const fetchKpi = () => {
  return getAgentOverviewKpiApi().then((data) => {
    kpi.value = data || {}
    return kpi.value
  })
}

defineExpose({ fetchKpi })

onMounted(() => {
  fetchKpi()
})
</script>
