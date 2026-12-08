<template>
  <FlotoContentLoader :loading="loading">
    <div class="financials flex flex-1 flex-col overflow-x-hidden">
      <div class="flex items-center justify-between mb-6">
        <h3 class="financials__heading m-0 text-detail font-semibold">
          {{ tc('financial', 2) }}
        </h3>
        <MButton v-if="!disabled" id="add-cost-btn" class="flex!" @click="openAddCost">
          <MIcon name="lucide-plus" size="sm" />
          {{ t('add_cost') }}
        </MButton>
      </div>
      <div class="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
        <div
          v-for="metric in heroMetrics"
          :key="metric.label"
          class="p-4 border border-[var(--detail-border)] rounded-[10px] bg-page-bg"
        >
          <div class="mb-1.5 detail-text-muted text-sm">{{ metric.label }}</div>
          <div class="text-display text-detail font-semibold leading-none" :class="metric.class">
            {{ metric.value }}
          </div>
        </div>
      </div>

      <div class="grid grid-cols-[repeat(auto-fit,minmax(420px,1fr))] items-stretch gap-4 mt-6">
        <div
          v-if="showDepreciation"
          class="flex flex-col p-5 border border-[var(--detail-border)] rounded-[10px] bg-page-bg"
        >
          <div class="flex flex-wrap gap-2 items-center justify-between mb-1">
            <div class="flex items-baseline min-w-0">
              <h3 class="detail-section-title">
                {{ tc('depreciation') }}
              </h3>
              <span class="min-w-0 ml-2 truncate detail-text-muted text-caption">
                {{ t('book_value_over_useful_life') }}
              </span>
            </div>
            <div class="flex items-center">
              <MButton variant="outline" class="mr-2" @click="deprLogOpen = true">
                <MIcon name="lucide-clock" size="sm" />
                {{ t('log') }}
              </MButton>
              <AssetDepreciationDrawer
                :module-name="moduleName"
                :resource="resource"
                :resource-id="resourceId"
                :default-data="depreciationInfo"
                @refresh="refreshDepreciation"
              >
                <MButton variant="outline" :disabled="disabled">
                  <MIcon name="settings-2" size="sm" />
                  {{ t('configure') }}
                </MButton>
              </AssetDepreciationDrawer>
            </div>
          </div>

          <DepreciationChart
            v-if="chartPoints.length"
            :points="chartPoints"
            :x-title="t('depreciation_period')"
            :y-title="t('book_value')"
          />
          <div v-else class="py-10 detail-text-muted text-body text-center">
            {{ chartEmptyMessage }}
          </div>

          <div class="flex flex-wrap gap-2 mt-3">
            <span
              v-for="chip in depreciationChips"
              :key="chip.label"
              class="inline-flex gap-1.5 items-center px-2.5 py-1 rounded-[8px] bg-[var(--detail-surface)] text-sm"
            >
              <span class="mr-1.5 detail-text-muted">{{ chip.label }}:</span>
              <span class="text-detail font-500">{{ chip.value }}</span>
            </span>
          </div>
        </div>

        <div
          class="flex flex-col p-5 border border-[var(--detail-border)] rounded-[10px] bg-page-bg"
        >
          <h3 class="detail-section-title mb-4!">
            {{ t('cost_breakdown') }}
          </h3>
          <div class="flex flex-1 flex-col justify-between gap-3">
            <div v-for="factor in costBreakdown" :key="factor.label" class="flex items-center">
              <span class="shrink-0 w-[90px] text-detail-secondary text-sm">{{
                factor.label
              }}</span>
              <span
                class="flex-1 h-[10px] mx-3 overflow-hidden rounded-full bg-[var(--detail-tag-neutral-bg)]"
              >
                <span
                  class="block h-full rounded-full"
                  :style="{ width: `${factor.percent}%`, backgroundColor: factor.color }"
                />
              </span>
              <span class="shrink-0 w-[90px] text-detail text-sm font-500 text-right">
                {{ factor.formatted }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <FlotoCrudContainer
        ref="costListRef"
        prepend-new-item
        :scrollable="false"
        :fetch-fn="getFinancialCosts"
        :delete-fn="deleteFinancialCost"
        :create-fn="addFinancialCost"
        :update-fn="updateFinancialCost"
        :show-no-data="true"
      >
        <template #no-data>
          <DetailEmptyState
            icon="file-invoice"
            size="small"
            :title="t('no_cost_records_yet')"
            :subtitle="t('no_cost_records_yet_subtitle')"
          />
        </template>
        <!-- The add button lives in the tab header above (reference); it
             reaches the create form through costListRef. -->
        <template v-slot:add-controls>
          <h3 class="detail-section-title mt-6! mb-3!">
            {{ t('cost_records') }}
          </h3>
        </template>

        <template v-slot:form-header="{ item }">
          {{ t(item.id ? 'edit_cost' : 'add_cost') }}
        </template>
        <template v-slot:form-items="{ item }">
          <CostForm :form-data="item" :resource="resource" />
        </template>
        <template v-slot:form-actions="{ submit, cancel, item, processing }">
          <MButton id="add-update-btn" :loading="processing" @click="submit">
            {{ t(item.id ? 'update' : 'add') }}
          </MButton>
          <MButton id="cancel-btn" variant="default" @click="cancel">{{ t('cancel') }}</MButton>
        </template>

        <template v-slot:list-items="{ items, edit, remove }">
          <div class="flex flex-col gap-2">
            <div
              v-for="item in items"
              :key="item.id"
              class="group flex gap-3 items-start p-3 rounded-[10px] bg-[var(--detail-surface)]"
            >
              <span
                class="shrink-0 w-[10px] h-[10px] mt-0.5 rounded-full"
                :style="{ backgroundColor: factorColor(item.costFactor) }"
              />
              <div class="flex-1 min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="text-detail text-body font-semibold">
                    {{ formatCurrency(item.amount, item.currencyId, 'code') }}
                  </span>
                  <span
                    class="px-1.5 py-0.5 rounded text-micro font-semibold"
                    :style="{
                      color: factorColor(item.costFactor),
                      backgroundColor: factorTint(item.costFactor),
                    }"
                  >
                    {{ tc(item.costFactor) }}
                  </span>
                  <span class="ml-auto text-detail-faint text-caption">
                    {{ formatAcquireDate(item.acquireDate) }}
                  </span>
                </div>
                <div v-if="item.description" class="mt-0.5 truncate detail-text-muted text-sm">
                  {{ item.description }}
                </div>
              </div>
              <div class="financials__record-actions flex shrink-0 gap-2.5 items-center">
                <MTooltip>
                  <template v-slot:trigger>
                    <MButton
                      variant="icon"
                      :shadow="false"
                      :aria-label="t('edit')"
                      :disabled="disabled"
                      @click="edit(item)"
                    >
                      <MIcon name="pencil" />
                    </MButton>
                  </template>
                  {{ t('edit') }}
                </MTooltip>
                <FlotoDeleteBtn
                  only-icon
                  :disabled="disabled"
                  :class="{ invisible: !item.canDelete }"
                  :message="t('confirm_delete_item', { item: tc('cost') })"
                  @confirm="remove(item)"
                />
              </div>
            </div>
          </div>
        </template>
      </FlotoCrudContainer>
    </div>

    <MDrawer
      v-if="showDepreciation"
      v-model:open="deprLogOpen"
      :title="t('depreciation_log')"
      placement="right"
      :width="900"
    >
      <template #trigger><span /></template>
      <div class="px-6 py-4">
        <DepreciationDetailsTab
          v-if="deprLogOpen"
          table-only
          :disabled="disabled"
          :resource-id="resourceId"
          :resource="resource"
          :module-name="moduleName"
          :cost-info="costInfo"
        />
      </div>
    </MDrawer>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import Moment from 'moment'
import { useI18n } from '@/composables/useI18n'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import { useCurrencyFormatter } from '@/composables/useCurrencyFormatter'
import { useCurrencyMethods } from '@/state/currency/helpers'
import Constants from '@/constants'
import datetime from '@/filters/datetime'
import DepreciationChart from './depreciation-chart.vue'
import DepreciationDetailsTab from './depreciation-details-tab.vue'
import AssetDepreciationDrawer from './asset-depreciation-drawer.vue'
import CostForm from './cost-form.vue'
import {
  getAssetDepreciationCostInfoApi,
  getAssetDepreciationInfoApi,
  assetDepreciationTableApi,
  searchFinancialCostApi,
  deleteFinancialCostApi,
  updateFinancialCostApi,
  createFinancialCostApi,
} from '../../asset-api'

defineOptions({ name: 'FinancialTab' })

const props = defineProps({
  resourceId: { type: Number, required: true },
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
})

const { t, tc } = useI18n()
const { formatCurrency } = useCurrencyFormatter()
const { fetchCurrency } = useCurrencyMethods()

const loading = ref(true)
const costInfo = ref({})
const depreciationInfo = ref({})
const schedule = ref([])
const scheduleFailed = ref(false)
const deprLogOpen = ref(false)
const costListRef = ref(null)

const openAddCost = () => costListRef.value?.showCreateForm()

const showDepreciation = computed(() => props.moduleName !== Constants.ASSET_CONSUMABLE)

// Cost factors share the chart palette so the breakdown bars, record dots and
// record badges all read as one colour system.
const COST_FACTORS = [
  {
    key: 'purchaseAmount',
    factor: 'purchase',
    labelKey: 'purchase_cost',
    color: 'var(--chart-aqua)',
  },
  {
    key: 'operationalAmount',
    factor: 'operation',
    labelKey: 'operation_cost',
    color: 'var(--chart-emerald-green)',
  },
  { key: 'repairAmount', factor: 'repair', labelKey: 'repair_cost', color: 'var(--chart-amber)' },
  {
    key: 'upgradeAmount',
    factor: 'upgrade',
    labelKey: 'upgrade_cost',
    color: 'var(--chart-indigo)',
  },
  {
    key: 'disposalAmount',
    factor: 'disposal',
    labelKey: 'disposal_cost',
    color: 'var(--chart-electric-coral)',
  },
  {
    key: 'othersAmount',
    factor: 'others',
    labelKey: 'other_cost',
    color: 'var(--neutral-regular)',
  },
]

const currencyId = computed(() => depreciationInfo.value.currencyId || costInfo.value.currencyId)

const heroMetrics = computed(() => {
  const bookValue = costInfo.value.bookValue
  const hasBookValue = bookValue || bookValue === 0
  const purchase = costInfo.value.purchaseAmount || 0
  return [
    {
      label: t('total_cost'),
      value: formatCurrency(costInfo.value.totalAmount, currencyId.value, 'code'),
    },
    { label: t('purchase_cost'), value: formatCurrency(purchase, currencyId.value, 'code') },
    ...(showDepreciation.value
      ? [
          {
            label: t('current_book_value'),
            value: hasBookValue ? formatCurrency(bookValue, currencyId.value, 'code') : '---',
            class: 'text-detail-accent',
          },
          {
            label: tc('depreciation'),
            value:
              hasBookValue && purchase > 0
                ? `${Math.round((1 - bookValue / purchase) * 100)}%`
                : '---',
            class: 'text-secondary-orange',
          },
        ]
      : []),
  ]
})

const costBreakdown = computed(() => {
  const amounts = COST_FACTORS.map((f) => costInfo.value[f.key] || 0)
  const max = Math.max(...amounts, 1)
  return COST_FACTORS.map((f, i) => ({
    label: t(f.labelKey),
    color: f.color,
    percent: (amounts[i] / max) * 100,
    formatted: formatCurrency(amounts[i], currencyId.value, 'code'),
  }))
})

const chartPoints = computed(() =>
  schedule.value
    .filter((row) => row.bookValue || row.bookValue === 0)
    .map((row) => ({ label: formatPeriod(row.depreciationDate), value: row.bookValue }))
)

// The curve is the server's schedule, not a client-side straight line — only the
// backend knows which method (SLM/DB/SYD/DDB) applies. So when it is empty, say
// which precondition is missing instead of blaming configuration blindly.
const chartEmptyMessage = computed(() => {
  if (scheduleFailed.value) return 'Could not load the depreciation schedule.'
  const { depreciationDerivation, depreciationMethod } = depreciationInfo.value
  if (depreciationDerivation === 'do_not_deprecate') return 'This asset is set not to depreciate.'
  if (!depreciationMethod) return 'Configure depreciation to see the book value curve.'
  if (!costInfo.value.purchaseAmount) return 'Add a purchase cost to see the book value curve.'
  return 'No depreciation schedule has been generated for this asset yet.'
})

const depreciationChips = computed(() => {
  const info = depreciationInfo.value
  return [
    {
      label: t('acquisition_date'),
      value: info.acquitionTime ? datetime(info.acquitionTime) : '---',
    },
    {
      label: t('depreciation_method'),
      value: info.depreciationMethod ? tc(info.depreciationMethod) : '---',
    },
    { label: t('useful_life_or_depreciation_percent_year'), value: info.usefulLife || '---' },
    {
      label: tc('salvage_value_type'),
      value: info.salvageValueType ? tc(info.salvageValueType) : '---',
    },
    {
      label: tc('salvage_percentage'),
      value: info.salvagePercentage ? `${info.salvagePercentage}%` : '---',
    },
    {
      label: tc('salvage_value'),
      value: info.salvageAmount
        ? formatCurrency(info.salvageAmount, info.currencyId, 'code')
        : '---',
    },
  ]
})

// Schedule rows carry an ISO-ish date; the axis has room for five short labels.
function formatPeriod(value) {
  if (!value) return ''
  const parsed = Moment(Number.isFinite(value) ? Number(value) : value)
  return parsed.isValid() ? parsed.format('MMM YY') : String(value)
}

function factorColor(factor) {
  return (COST_FACTORS.find((f) => f.factor === factor) || {}).color || 'var(--neutral-regular)'
}

// Tint for the factor badge background — same hue as the dot, heavily faded.
function factorTint(factor) {
  return `color-mix(in srgb, ${factorColor(factor)} 12%, transparent)`
}

function formatAcquireDate(value) {
  return datetime(value, undefined, props.resource.origin !== 'purchase')
}

function getCostInfo() {
  return getAssetDepreciationCostInfoApi(props.moduleName, props.resourceId, {
    archived: props.resource.archived,
  }).then((data) => {
    costInfo.value = data
    loading.value = false
  })
}

function getDepreciationInfo() {
  if (!showDepreciation.value) return Promise.resolve()
  return getAssetDepreciationInfoApi(props.moduleName, props.resourceId, {
    archived: props.resource.archived,
  })
    .then((data) => {
      // The depreciation record carries its own acquisition time; only fall back
      // to the asset's when it has none, or a configured date reads as "---".
      depreciationInfo.value = {
        ...data,
        acquitionTime: data.acquitionTime || props.resource.acquitionTime,
      }
    })
    .catch(() => {
      depreciationInfo.value = {
        depreciationDerivation: 'product_level',
        acquitionTime: props.resource.acquitionTime,
      }
    })
}

function getSchedule() {
  if (!showDepreciation.value) return Promise.resolve()
  return assetDepreciationTableApi(props.moduleName, props.resourceId, {
    scheduleType: 'month',
    archived: props.resource.archived,
  })
    .then((data) => {
      schedule.value = data || []
      scheduleFailed.value = false
    })
    .catch(() => {
      schedule.value = []
      scheduleFailed.value = true
    })
}

function refreshDepreciation() {
  return Promise.all([getDepreciationInfo(), getSchedule(), getCostInfo()])
}

const getFinancialCosts = (limit, offset) =>
  searchFinancialCostApi(props.moduleName, props.resourceId, limit, offset)

const withRefresh = (promise) =>
  promise.then((data) => {
    refreshDepreciation()
    return data
  })

const deleteFinancialCost = ({ id }) =>
  withRefresh(deleteFinancialCostApi(props.moduleName, props.resourceId, id))

const updateFinancialCost = (data) =>
  withRefresh(updateFinancialCostApi(props.moduleName, props.resourceId, data))

const addFinancialCost = (data) =>
  withRefresh(createFinancialCostApi(props.moduleName, props.resourceId, data))

// The code list is loaded lazily by currency pickers; on a first visit none has
// mounted yet, so amounts would render without their currency code.
onMounted(() => {
  fetchCurrency()
  getCostInfo()
  getDepreciationInfo()
  getSchedule()
})
</script>

<style scoped>
/* <h3>: the global h3 rule is un-layered and beats Tailwind's text-title. */
.financials__heading {
  font-size: var(--text-title);
  line-height: 22.5px;
}

/* Opacity, not display, so Tab can still reach the actions; kept in CSS because
   the UI kit's un-layered .opacity-0 beats layered group-hover. */
.financials__record-actions {
  opacity: 0;
  transition: opacity 0.15s;
}
.group:hover .financials__record-actions,
.group:focus-within .financials__record-actions {
  opacity: 1;
}
</style>
