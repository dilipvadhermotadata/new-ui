<template>
  <!-- Not `collapsible`: the progress bar and the elapsed/due/overdue summary
       stay visible while collapsed, so they cannot live in a collapse body.
       DetailCard supplies the chrome; the expand toggle stays local. -->
  <DetailCard :padded="false">
    <div class="shc-collapsed px-4 pt-4 pb-3.5">
      <MButton variant="default" :shadow="false" class="shc-header" @click="expanded = !expanded">
        <span class="shc-header-main flex min-w-0 items-center gap-2">
          <span class="shc-target">{{ targetLabel }}</span>
          <MTag class="shc-type-tag" variant="neutral-lighter" :closable="false">{{
            typeLabel
          }}</MTag>
        </span>
        <span class="shc-header-side flex shrink-0 items-center gap-2">
          <MTag :variant="statusVariant" :closable="false" :confirmable="false">{{
            statusLabel
          }}</MTag>
          <MIcon :name="expanded ? 'chevron-up' : 'chevron-down'" size="sm" class="shc-chevron" />
        </span>
      </MButton>
      <div class="shc-subtitle">{{ item.slaName }}</div>

      <div class="shc-progress mt-2">
        <div class="shc-progress-label">
          <span>SLA consumed</span>
          <span class="shc-progress-value font-semibold" :style="{ color: statusColor }"
            >{{ item.slaPercentage }}%</span
          >
        </div>
        <ProgressViewer
          :model-value="Math.min(item.slaPercentage, 100)"
          type="line"
          :show-info="false"
          :stroke-color="statusColor"
          :size="6"
        />
      </div>

      <div class="shc-summary mt-2 grid grid-cols-3 gap-2">
        <div class="shc-summary-cell min-w-0">
          <div class="shc-summary-label">{{ tc('elapsed_time') }}</div>
          <div class="shc-summary-value">{{ duration(item.elapsedTime) }}</div>
        </div>
        <div class="shc-summary-cell min-w-0">
          <div class="shc-summary-label">{{ tc('due_in') }}</div>
          <div class="shc-summary-value">{{ item.dueIn ? duration(item.dueIn) : '---' }}</div>
        </div>
        <div class="shc-summary-cell min-w-0">
          <div class="shc-summary-label">{{ tc('overdue') }}</div>
          <div class="shc-summary-value" :class="{ 'shc-overdue-yes': item.overdue }">
            {{ item.overdue ? tc('yes') : tc('no') }}
          </div>
        </div>
      </div>
    </div>

    <div v-if="expanded" class="shc-details">
      <div class="shc-details-cell min-w-0">
        <div class="shc-summary-label">{{ tc('updated_by') }}</div>
        <FlotoUserDrawer :user-id="item.updatedBy" />
      </div>
      <div class="shc-details-cell min-w-0">
        <div class="shc-summary-label">{{ tc('start_time') }}</div>
        <div class="shc-summary-value">{{ datetime(item.startTime) }}</div>
      </div>
      <div class="shc-details-cell min-w-0">
        <div class="shc-summary-label">{{ tc('last_pause_time') }}</div>
        <div class="shc-summary-value">
          {{ item.lastPauseTime ? datetime(item.lastPauseTime) : '---' }}
        </div>
      </div>
      <div class="shc-details-cell min-w-0">
        <div class="shc-summary-label">{{ tc('pause_duration') }}</div>
        <div class="shc-summary-value">
          {{ item.pauseDuration ? duration(item.pauseDuration) : '---' }}
        </div>
      </div>
      <div class="shc-details-cell min-w-0">
        <div class="shc-summary-label">{{ tc('stop_time') }}</div>
        <div class="shc-summary-value">{{ item.stopTime ? datetime(item.stopTime) : '---' }}</div>
      </div>
      <div class="shc-details-cell min-w-0">
        <div class="shc-summary-label">{{ tc('type') }}</div>
        <div class="shc-summary-value">{{ typeLabel }}</div>
      </div>
      <div class="shc-details-cell min-w-0">
        <div class="shc-summary-label">{{ tc('breached_duration') }}</div>
        <div class="shc-summary-value">
          {{ item.breachedDuration ? duration(item.breachedDuration) : '---' }}
        </div>
      </div>
      <div class="shc-details-cell min-w-0">
        <div class="shc-summary-label">{{ tc('slaModule.penalty_amount') }}</div>
        <div class="shc-summary-value">
          {{
            item.penaltyAmount ? formatCurrency(item.penaltyAmount, item.currencyId, 'code') : '---'
          }}
        </div>
      </div>
      <div class="shc-details-cell min-w-0">
        <div class="shc-summary-label">{{ t('technician_group') }}</div>
        <FlotoTechnicianGroupPicker
          v-if="item.technicianGroup"
          :value="item.technicianGroup"
          class="cursor-default"
          text-only
          placeholder="---"
          disabled
        />
        <div v-else class="shc-summary-value">---</div>
      </div>
      <div class="shc-details-cell min-w-0">
        <div class="shc-summary-label">{{ tc('slaModule.operational_hours_type') }}</div>
        <div class="shc-summary-value">{{ operationalHourLabel }}</div>
      </div>
      <div class="shc-details-cell min-w-0">
        <div class="shc-summary-label">{{ tc('update_count') }}</div>
        <div class="shc-summary-value">{{ item.updateCount || 0 }}</div>
      </div>
    </div>
  </DetailCard>
</template>

<script setup>
import { ref, computed } from 'vue'
import { colors } from '@/utils/color'
import ProgressViewer from '@/components/numeric-slider/progress-viewer.vue'
import DetailCard from '@/components/detail-card/detail-card.vue'
import { useCurrencyFormatter } from '@/composables/useCurrencyFormatter'
import { useI18n } from '@/composables/useI18n'
import duration from '@/filters/duration'
import datetime from '@/filters/datetime'
import {
  slaTypeOptions as getSlaTypeOptions,
  slaTargateTypeOptions as getSlaTargateTypeOptions,
  slaTargateStatusOptions as getSlaTargateStatusOptions,
  slaOperationalHourTypeOptions as getSlaOperationalHourTypeOptions,
} from './option-map.js'

defineOptions({
  name: 'SlaHistoryCard',
})

const props = defineProps({
  item: { type: Object, required: true },
})

const { tc, t } = useI18n()
const { formatCurrency } = useCurrencyFormatter()

const slaTypeOptions = getSlaTypeOptions()
const slaTargateTypeOptions = getSlaTargateTypeOptions()
const slaTargateStatusOptions = getSlaTargateStatusOptions()
const slaOperationalHourTypeOptions = getSlaOperationalHourTypeOptions()

const expanded = ref(false)

const targetLabel = computed(
  () => (slaTargateTypeOptions.find((o) => o.key === props.item.target) || {}).text || '---'
)
const typeLabel = computed(
  () => (slaTypeOptions.find((o) => o.key === props.item.slaType) || {}).text || '---'
)
const operationalHourLabel = computed(
  () =>
    (slaOperationalHourTypeOptions.find((o) => o.key === props.item.operationalHourType) || {})
      .text || '---'
)

// Status drives both the badge and the progress-bar color — matches the
// prototype (a 100%-consumed Breached bar renders red, not the amber a raw
// percentage-bucket rule would give a merely-high-but-not-over value).
const STATUS_VARIANT = {
  running: 'warning',
  achieved: 'success',
  breached: 'error',
  paused: 'warning',
  canceled: 'neutral-lighter',
}
const STATUS_COLOR = {
  running: colors.warning,
  achieved: colors.success,
  breached: colors.error,
  paused: colors.warning,
  canceled: colors['neutral-regular'],
}

const statusLabel = computed(
  () => (slaTargateStatusOptions.find((o) => o.key === props.item.targetStatus) || {}).text || '---'
)
const statusVariant = computed(() => STATUS_VARIANT[props.item.targetStatus] || 'neutral-lighter')
const statusColor = computed(
  () => STATUS_COLOR[props.item.targetStatus] || colors['neutral-regular']
)
</script>

<style scoped>
/* An MButton flattened into a full-width collapse header. `height: auto` and
   the !importants undo `.ant-btn`'s 32px floor, its !important font-size and
   antd's `.ant-btn-default:not(:disabled):hover` fill. */
.shc-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  height: auto !important;
  padding: 0 !important;
  border: none !important;
  background: none !important;
  box-shadow: none !important;
  cursor: pointer;
  text-align: left;
  white-space: normal;
}

.shc-header:hover {
  background: none !important;
  border-color: transparent !important;
}

.shc-target {
  font-size: var(--text-base);
  font-weight: 600;
  color: var(--page-text-color);
}

.shc-type-tag {
  font-size: var(--text-micro);
  margin-left: 4px;
}

.shc-chevron {
  color: var(--neutral-regular);
}

.shc-subtitle {
  margin-top: 2px;
  font-size: var(--text-sm);
  color: var(--neutral-regular);
}

.shc-progress-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--text-sm);
  color: var(--neutral-regular);
  margin-top: 12px;
}

.shc-summary-label {
  font-size: var(--text-micro);
  font-weight: 600;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  color: var(--neutral-regular);
  margin-bottom: 2px;
}

.shc-summary-value {
  font-size: var(--text-sm);
  color: var(--page-text-color);
}

.shc-overdue-yes {
  color: var(--secondary-red);
  font-weight: 600;
}

.shc-details {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px 24px;
  padding: 12px 16px 16px;
  border-top: 1px solid var(--detail-border);
}
</style>
