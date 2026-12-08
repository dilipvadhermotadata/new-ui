<template>
  <FlotoContentLoader :loading="loading">
    <template #waiting>
      <FlotoOverviewSkeleton :sections="[{ kind: 'stat', count: 4, columns: 2 }]" />
    </template>
    <OverviewLayout :sections="sections" @navigate="navigate" />
  </FlotoContentLoader>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getQuantitiesApi } from '../../api/quantity-api'
import OverviewLayout from '@components/overview/overview-layout.vue'
import { NO_VALUE } from '@components/overview/overview-helpers'
import { stockLevel, STOCK_LEVEL_LABEL_KEY, STOCK_LEVEL_TONE } from '../../helpers/stock-level'

defineOptions({ name: 'AssetConsumableOverview' })

const props = defineProps({
  resourceId: { type: Number, required: true },
  moduleName: { type: String, required: true },
  resource: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  pendingApprovalCount: { type: Number, default: 0 },
  visibleTabIds: { type: Array, default: () => [] },
})

const emit = defineEmits(['navigate-tab', 'refresh'])

const { t } = useI18n()

const loading = ref(true)
const totalQuantity = ref(null)

const canOpen = (tabId) => (props.visibleTabIds || []).includes(tabId)

const navigate = (tabId) => {
  if (canOpen(tabId)) {
    emit('navigate-tab', tabId)
  }
}

const available = computed(() =>
  props.resource.availableQuantity === undefined ? null : props.resource.availableQuantity
)

const allocated = computed(() =>
  totalQuantity.value === null || available.value === null
    ? null
    : Math.max(0, totalQuantity.value - available.value)
)

const level = computed(() =>
  stockLevel({
    available: available.value,
    total: totalQuantity.value ?? props.resource.totalQuantity,
    minQuantity: props.resource.minQuantity,
    minQuantityType: props.resource.minQuantityType,
  })
)

const stockStatus = computed(() => {
  if (!level.value) {
    return { value: NO_VALUE, hint: t('total_stock'), tone: undefined }
  }
  return {
    value: t(STOCK_LEVEL_LABEL_KEY[level.value]),
    hint: {
      out: t('nothing_left_to_allocate'),
      low: t('only_count_left', { count: available.value }),
      in: t('count_ready_to_allocate', { count: available.value }),
    }[level.value],
    tone: STOCK_LEVEL_TONE[level.value],
  }
})

const canAddStock = computed(() => !props.disabled && canOpen('consumable_property'))

const stockCards = computed(() => [
  {
    id: 'stock_status',
    label: t('stock_status'),
    icon: level.value === 'out' || level.value === 'low' ? 'triangle-alert' : 'package',
    value: stockStatus.value.value,
    hint: stockStatus.value.hint,
    tone: stockStatus.value.tone,
    action: canAddStock.value ? { label: t('add_stock'), tab: 'consumable_property' } : undefined,
  },
])

const quantityCards = computed(() => [
  {
    id: 'total_quantity',
    label: t('total_quantity'),
    icon: 'layers',
    value: totalQuantity.value === null ? NO_VALUE : totalQuantity.value,
    hint: t('total_stock'),
  },
  {
    id: 'available',
    label: t('available'),
    icon: 'circle-check-big',
    value: available.value === null ? NO_VALUE : available.value,
    hint: t('ready_to_allocate'),
    // The reference reds the count as soon as stock is low, not only when out.
    tone: level.value === 'out' || level.value === 'low' ? 'error' : undefined,
  },
  {
    id: 'allocated',
    label: t('allocated'),
    icon: 'share-2',
    value: allocated.value === null ? NO_VALUE : allocated.value,
    hint: t('currently_in_use'),
  },
])

const sections = computed(() =>
  [
    {
      type: 'stats',
      id: 'stock',
      columns: 2,
      cards: [...stockCards.value, ...quantityCards.value],
    },
  ].filter(Boolean)
)

// Stock added over time is a list of quantity records; the asset itself only
// carries what is still available.
const loadTotalQuantity = () =>
  getQuantitiesApi(props.resourceId)
    .then((data) => {
      totalQuantity.value = (data.items || []).reduce((sum, i) => sum + (i.quantity || 0), 0)
    })
    .catch(() => {})

onMounted(() => {
  loadTotalQuantity().finally(() => {
    loading.value = false
  })
})
</script>
