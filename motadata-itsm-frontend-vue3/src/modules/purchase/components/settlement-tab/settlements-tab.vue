<template>
  <div class="settlements-tab flex flex-1 flex-col">
    <!-- Same counters the Overview shows, on the shared stat card. Amounts ride
         on the record; the invoice/payment counts behind the hints are fetched. -->
    <!-- flex-none: the layout root is flex-1 for a full-height Overview; here
         it is one row above the list and must not share the column's height. -->
    <OverviewLayout :sections="statSections" class="mb-5 flex-none!" />

    <CustomTabs v-model="currentTab" :tabs="tabs" class="flex-1">
      <template #buttons>
        <MButton v-if="!disabled" variant="primary" @click="activeContainer?.create()">
          {{ t(currentTab === 'invoice' ? 'add_invoice' : 'add_payment') }}
        </MButton>
      </template>

      <InvoiceContainer
        v-if="currentTab === 'invoice'"
        ref="invoiceRef"
        :disabled="disabled"
        :has-actions="!disabled"
        :resource="resource"
        :resource-id="resourceId"
        hide-add-controls
        v-bind="attrs"
        @refresh="handleRefresh(['settlements'])"
      />
      <PaymentContainer
        v-else
        ref="paymentRef"
        :disabled="disabled"
        :has-actions="!disabled"
        :resource="resource"
        :resource-id="resourceId"
        hide-add-controls
        v-bind="attrs"
        @refresh="handleRefresh(['settlements', 'payment'])"
      />
    </CustomTabs>
  </div>
</template>

<script setup>
import { ref, computed, watch, useAttrs, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useCurrencyFormatter } from '@/composables/useCurrencyFormatter'
import OverviewLayout from '@components/overview/overview-layout.vue'
import { NO_VALUE } from '@components/overview/overview-helpers'
import CustomTabs from '@/components/custom-tabs/custom-tabs.vue'
import { getInvoicesApi } from '../../invoice-api'
import { getPaymentApi } from '../../payment-api'
import InvoiceContainer from './invoice-container.vue'
import PaymentContainer from './payment-container.vue'

defineOptions({ name: 'SettlementsTab', inheritAttrs: false })

const props = defineProps({
  disabled: { type: Boolean, default: false },
  defaultActive: { type: String, default: undefined },
  resource: { type: Object, default: () => ({}) },
  resourceId: { type: Number, default: undefined },
})

const emit = defineEmits(['refresh', 'inner-tab-change'])

const { t, tc } = useI18n()
const { formatCurrency } = useCurrencyFormatter()
const attrs = useAttrs()

const currentTab = ref(props.defaultActive ? props.defaultActive : 'invoice')
const invoiceRef = ref(null)
const paymentRef = ref(null)
const invoiceCount = ref(0)
const paymentCount = ref(0)

const tabs = computed(() => [
  { key: 'invoice', label: tc('invoice', 2), icon: 'file-invoice' },
  { key: 'payment', label: tc('payment', 2), icon: 'circle-check' },
])

const activeContainer = computed(() =>
  currentTab.value === 'invoice' ? invoiceRef.value : paymentRef.value
)

// Number and code split, as the Overview does, so the card can mute the code.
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

const statSections = computed(() => {
  const r = props.resource
  return [
    {
      type: 'stats',
      id: 'settlement',
      columns: 4,
      cards: [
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
      ],
    },
  ]
})

const loadCounts = () => {
  if (!props.resourceId) return Promise.resolve()
  return Promise.all([
    getInvoicesApi(props.resourceId, {}, 1, 0).then(({ total }) => {
      invoiceCount.value = total || 0
    }),
    getPaymentApi(props.resourceId, {}, 1, 0).then(({ total }) => {
      paymentCount.value = total || 0
    }),
  ]).catch(() => {})
}

// The parent refetches the record (amounts); the counts are this tab's own.
function handleRefresh(tabs) {
  loadCounts()
  emit('refresh', tabs)
}

onMounted(loadCounts)

// The parent rebuilds this component on refresh and re-seeds it from defaultActive,
// so it has to be told which pane the user actually switched to.
watch(currentTab, (tab) => emit('inner-tab-change', tab))
</script>
