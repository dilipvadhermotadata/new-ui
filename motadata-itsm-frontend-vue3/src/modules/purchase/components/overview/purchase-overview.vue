<template>
  <FlotoContentLoader :loading="loading">
    <template #waiting>
      <FlotoOverviewSkeleton
        :sections="[
          { kind: 'text', count: 1 },
          { kind: 'stat', count: 3 },
          { kind: 'stat', count: 3 },
          { kind: 'card', count: 1 },
        ]"
      />
    </template>
    <OverviewLayout :sections="sections" @navigate="navigate" />
  </FlotoContentLoader>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useCurrencyFormatter } from '@/composables/useCurrencyFormatter'
import OverviewLayout from '@components/overview/overview-layout.vue'
import { NO_VALUE, relatedChipsFrom, relatedSection } from '@components/overview/overview-helpers'
import { getInvoicesApi } from '../../invoice-api'
import { getPaymentApi } from '../../payment-api'

defineOptions({ name: 'PurchaseOverview' })

const props = defineProps({
  resourceId: { type: Number, required: true },
  moduleName: { type: String, required: true },
  resource: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  relationCountByModule: { type: Object, default: () => ({}) },
  visibleTabIds: { type: Array, default: () => [] },
  /** Resolved from its id in detail.vue, shared with the meta bar. */
  vendorName: { type: String, default: '' },
})

const emit = defineEmits(['navigate-tab', 'refresh'])

const { t, tc } = useI18n()
const { formatCurrency } = useCurrencyFormatter()

const loading = ref(true)
const invoiceCount = ref(0)
const paymentCount = ref(0)

const canOpen = (tabId) => (props.visibleTabIds || []).includes(tabId)

const navigate = (tabId) => {
  if (canOpen(tabId)) {
    emit('navigate-tab', tabId)
  }
}

// The card renders the code as a muted unit beside the number, so the two are
// split: the plain amount, and the code the 'code' mode appends after it.
const currencyCode = computed(() =>
  formatCurrency(0, props.resource.currencyId, 'code')
    .replace(/^[\d.,\s]+/, '')
    .trim()
)
const money = (amount) =>
  amount === undefined || amount === null
    ? NO_VALUE
    : formatCurrency(amount, props.resource.currencyId)
const unit = (amount) => (amount === undefined || amount === null ? '' : currencyCode.value)

const outstanding = computed(() => {
  const { totalCost, totalPaymentAmount } = props.resource
  if (totalCost === undefined || totalCost === null) return null
  return Math.max(0, totalCost - (totalPaymentAmount || 0))
})

const statCards = computed(() => {
  const r = props.resource
  const items = (r.itemList || []).length
  return [
    {
      id: 'items',
      label: t('purchased_items'),
      icon: 'shopping-cart',
      value: items,
      hint: t('items_in_this_order'),
      tone: 'info',
    },
    {
      id: 'total',
      label: t('total_cost'),
      icon: 'dollar-sign',
      value: money(r.totalCost),
      unit: unit(r.totalCost),
      hint: t('order_total'),
      tone: 'info',
    },
    {
      id: 'invoiced',
      label: t('invoiced'),
      icon: 'file-invoice',
      value: money(r.totalInvoiceAmount),
      unit: unit(r.totalInvoiceAmount),
      hint: tc('invoices_billed', invoiceCount.value, { count: invoiceCount.value }),
      tone: 'purple',
    },
    {
      id: 'paid',
      label: t('paid'),
      icon: 'circle-check',
      value: money(r.totalPaymentAmount),
      unit: unit(r.totalPaymentAmount),
      hint: tc('payments_made', paymentCount.value, { count: paymentCount.value }),
      tone: 'success',
    },
    {
      id: 'outstanding',
      label: t('outstanding'),
      icon: 'clock',
      value: money(outstanding.value),
      unit: unit(outstanding.value),
      hint: t('yet_to_pay'),
      tone: outstanding.value > 0 ? 'orange' : 'success',
    },
    {
      id: 'vendor',
      label: tc('vendor'),
      icon: 'building',
      value: props.vendorName || NO_VALUE,
      hint: t('supplier'),
      tone: 'success',
    },
  ]
})

const relatedChips = computed(() =>
  relatedChipsFrom(props.relationCountByModule, tc, canOpen('relation') ? 'relation' : undefined)
)

const sections = computed(() =>
  [
    { type: 'stats', id: 'stats', cards: statCards.value },
    // Six counters fill two rows, so the chips take a full-width card below.
    relatedSection(t('open_related_records_for_this_purchase'), relatedChips.value),
  ].filter(Boolean)
)

// Counts back the hints ("2 invoices billed"); the amounts already ride on the
// record, and the vendor name arrives resolved from detail.vue.
const loadSupportData = () => {
  return Promise.all([
    canOpen('settlements')
      ? getInvoicesApi(props.resourceId, {}, 1, 0).then(({ total }) => {
          invoiceCount.value = total || 0
        })
      : Promise.resolve(),
    canOpen('settlements')
      ? getPaymentApi(props.resourceId, {}, 1, 0).then(({ total }) => {
          paymentCount.value = total || 0
        })
      : Promise.resolve(),
  ]).catch(() => {})
}

onMounted(() => {
  loadSupportData().finally(() => {
    loading.value = false
  })
})
</script>
