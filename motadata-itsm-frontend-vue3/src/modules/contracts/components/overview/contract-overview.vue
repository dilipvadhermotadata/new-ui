<template>
  <FlotoContentLoader :loading="loading">
    <template #waiting>
      <FlotoOverviewSkeleton
        :sections="[
          { kind: 'text', count: 1 },
          { kind: 'stat', count: 3 },
          { kind: 'stat', count: 3 },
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
import { NO_VALUE, daysUntil, expiryTone } from '@components/overview/overview-helpers'
import { getChildContractsApi } from '../../contracts-api'

defineOptions({ name: 'ContractOverview' })

const props = defineProps({
  resourceId: { type: Number, required: true },
  moduleName: { type: String, required: true },
  resource: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  visibleTabIds: { type: Array, default: () => [] },
  /** Resolved from their ids in detail.vue, shared with the meta bar. */
  vendorName: { type: String, default: '' },
  contractTypeName: { type: String, default: '' },
})

const emit = defineEmits(['navigate-tab', 'refresh'])

const { t, tc } = useI18n()
const { formatCurrency } = useCurrencyFormatter()

const loading = ref(true)
const childContractCount = ref(0)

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

const expiryDays = computed(() => daysUntil(props.resource.activationEndTime))

const statCards = computed(() => {
  const r = props.resource
  const days = expiryDays.value
  return [
    {
      id: 'contractType',
      label: t('contract_type'),
      icon: 'lucide-file-text',
      value: props.contractTypeName || NO_VALUE,
      hint: t('contract_type'),
      tone: 'info',
    },
    {
      id: 'cost',
      label: tc('cost'),
      icon: 'dollar-sign',
      value: r.maintainceCost ? formatCurrency(r.maintainceCost, r.currencyId) : NO_VALUE,
      unit: r.maintainceCost ? currencyCode.value : '',
      hint: t('total_cost'),
      tone: 'success',
    },
    {
      id: 'vendor',
      label: tc('vendor'),
      icon: 'building',
      value: props.vendorName || NO_VALUE,
      hint: t('supplier'),
      tone: 'info',
    },
    {
      id: 'expires',
      label: t('contract_expires'),
      icon: 'clock',
      value: days === null ? NO_VALUE : days > 0 ? days : t('expired'),
      unit: days > 0 ? tc('days', days) : '',
      hint: t('until_expiry'),
      tone: expiryTone(days),
    },
    {
      id: 'childContracts',
      label: tc('child_contract', 2),
      icon: 'lucide-copy',
      value: childContractCount.value,
      hint: t('linked_contracts'),
      tone: 'success',
    },
  ]
})

const sections = computed(() =>
  [
    {
      type: 'stats',
      id: 'stats',
      cards: statCards.value,
    },
  ].filter(Boolean)
)

// Only the child count needs a request; everything else rides on the record.
const loadSupportData = () =>
  getChildContractsApi(props.resourceId, 1, 0)
    .then(({ total }) => {
      childContractCount.value = total || 0
    })
    .catch(() => {})

onMounted(() => {
  loadSupportData().finally(() => {
    loading.value = false
  })
})
</script>
