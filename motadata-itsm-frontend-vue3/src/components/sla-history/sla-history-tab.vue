<template>
  <!-- scrollable: the container only renders a FlotoScrollView when this is on.
       With it off, FlotoFixedView also loses its `h-0` bound while still applying
       `overflow-y-hidden`, so a list taller than the drawer was clipped with no
       scrollable ancestor at all. use-padding off because the 24px gutter is
       .sht-pad's job — leaving it on adds a second 16px inset. -->
  <FlotoCrudContainer
    ref="crudContainerRef"
    :fetch-fn="getSlaHistoryData"
    :scrollable="true"
    :use-padding="false"
    :show-no-data="true"
    :immediate="true"
    :sortable="false"
  >
    <template #add-controls>
      <div class="sht-pad sht-pad--top px-3 pt-2">
        <div class="sht-penalty-card">
          <span class="sht-penalty-icon">
            <MIcon name="dollar-sign" size="md" />
          </span>
          <div>
            <div class="sht-penalty-label">{{ t('total_penalty_amount') }}</div>
            <div class="sht-penalty-value">
              {{ formatCurrency(totalPenaltyAmount || 0, undefined) }}
            </div>
          </div>
        </div>
      </div>
    </template>
    <template #form><span /></template>

    <!-- Same empty state as every other detail tab, rather than the crud
         container's generic inline "No Data Found". -->
    <template #no-data>
      <DetailEmptyState
        icon="lucide-clock"
        :title="t('no_sla_history_yet')"
        :subtitle="t('no_sla_history_yet_subtitle', { module: tc(moduleName) })"
      />
    </template>

    <template #list-items="{ items }">
      <div class="sht-pad sht-pad--bottom px-3 pb-2">
        <SlaHistoryCard v-for="item in items" :key="item.id" :item="item" />
      </div>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import SlaHistoryCard from './sla-history-card.vue'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import { getSlaHistory, getSlaTotalPenaltyApi } from './sla-history-api'
import { useCurrencyFormatter } from '@/composables/useCurrencyFormatter'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'SlaHistoryTab',
})

const props = defineProps({
  resourceId: { type: Number, required: true },
  moduleName: { type: String, required: true },
})

const { t, tc } = useI18n()
const { formatCurrency } = useCurrencyFormatter()

const totalPenaltyAmount = ref(0)
const crudContainerRef = ref(null)

const getSlaHistoryData = (limit, offset) => {
  return getSlaHistory(props.moduleName, props.resourceId, limit, offset)
    .then((data) => ({
      items: data.items || [],
      total: data.total || 0,
    }))
    .catch((error) => {
      console.error('Error fetching SLA history:', error)
      return { items: [], total: 0 }
    })
}

onMounted(() => {
  getSlaTotalPenaltyApi(props.moduleName, props.resourceId).then((data) => {
    totalPenaltyAmount.value = data
  })
})
</script>

<style scoped>
/* Split across #add-controls/#list-items (two separate siblings inside
   FlotoCrudContainer, not one wrapping the other) so the drawer's own
   24px/20px side/vertical padding (measured against the prototype) reads as
   one continuous inset around the penalty card + cards list, without
   doubling up the vertical gap between those two slots. */
/* Card chrome matched to every other card on the detail surface: the shared
   border token, 10px radius and a flat edge. This was the last of the five
   divergent card treatments (it sat at 14px with a shadow). */
.sht-penalty-card {
  display: flex;
  align-items: center;
  gap: 12px;
  border: 1px solid var(--detail-border);
  border-radius: 10px;
  padding: 12px 14px;
  margin-bottom: 12px;
  background: var(--page-background-color);
}

.sht-penalty-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 8px;
  background: var(--ai-shadow-soft);
  color: var(--ai-color-primary);
  flex-shrink: 0;
}

.sht-penalty-label {
  font-size: var(--text-sm);
  color: var(--neutral-regular);
}

.sht-penalty-value {
  font-size: var(--text-lg);
  font-weight: 700;
  color: var(--ai-color-primary);
}
</style>
