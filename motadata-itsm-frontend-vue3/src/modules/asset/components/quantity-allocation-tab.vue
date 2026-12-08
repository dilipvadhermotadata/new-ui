<template>
  <!-- One tab for both views of the same stock (was the `consumable_property`
       and `allocation` tabs). The sub-tab bar, the available-quantity chip and
       the create action all share one row, so the lists themselves render no
       controls of their own. -->
  <div class="flex flex-col flex-1 min-h-0">
    <div class="qa-toolbar mb-4 flex flex-wrap items-center justify-between gap-3">
      <!-- Same pill switcher as the other detail tabs' sub-filters. -->
      <CustomTabs v-model="activeKey" :tabs="PANES" bare />

      <div class="flex items-center gap-3">
        <div class="qa-quantity-chip">
          <MIcon name="consumable-asset" size="lg" class="text-primary" />
          <span class="qa-quantity-label">{{ t('available_quantity') }}</span>
          <span class="qa-quantity-count" :style="stockCountStyle">{{ availableLabel }}</span>
        </div>
        <MTooltip v-if="!disabled && activeKey === 'quantity'">
          <template v-slot:trigger>
            <MButton
              variant="primary"
              shape="circle"
              :shadow="false"
              :aria-label="t('add_quantity')"
              @click="triggerCreate"
            >
              <MIcon name="plus" size="md" />
            </MButton>
          </template>
          {{ t('add_quantity') }}
        </MTooltip>
        <MButton
          v-else-if="!disabled"
          variant="primary"
          :disabled="(resource.availableQuantity || 0) <= 0"
          @click="triggerCreate"
        >
          {{ tc('allocate') }}
        </MButton>
      </div>
    </div>

    <QuantityList
      v-if="activeKey === 'quantity'"
      ref="quantityRef"
      :key="`quantity-${resourceId}`"
      hide-controls
      :resource-id="resourceId"
      :resource="resource"
      :disabled="disabled"
      @refresh="emit('refresh', $event)"
    />
    <AllocationList
      v-else
      ref="allocationRef"
      :key="`allocation-${resourceId}`"
      hide-controls
      :resource-id="resourceId"
      :resource="resource"
      :disabled="disabled"
      @refresh="emit('refresh', $event)"
    />
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import CustomTabs from '@/components/custom-tabs/custom-tabs.vue'
import QuantityList from './quantity-container/quantity-list.vue'
import AllocationList from './allocation-container/allocation-list.vue'
import { stockLevelOf, STOCK_LEVEL_COLOR } from '../helpers/stock-level'

defineOptions({ name: 'QuantityAllocationTab' })

const props = defineProps({
  resourceId: { type: Number, required: true },
  resource: { type: Object, required: true },
  moduleName: { type: String, default: undefined },
  updateApi: { type: Function, default: undefined },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['refresh', 'edit-property-tab'])

const { t, tc } = useI18n()

const PANES = [
  { key: 'quantity', label: tc('quantity_detail', 2) },
  { key: 'allocation', label: tc('allocation', 2) },
]

const activeKey = ref('quantity')
const quantityRef = ref(null)
const allocationRef = ref(null)

const availableLabel = computed(() =>
  props.resource.availableQuantity === undefined ? '---' : props.resource.availableQuantity
)

// Same colour as the meta-row Stock entry and the Overview card, tinted 10%
// like the Overview's icon chips.
const stockCountStyle = computed(() => {
  const color = STOCK_LEVEL_COLOR[stockLevelOf(props.resource)]
  return color
    ? { color, backgroundColor: `color-mix(in srgb, ${color} 10%, transparent)` }
    : undefined
})

const triggerCreate = () => {
  const list = activeKey.value === 'quantity' ? quantityRef.value : allocationRef.value
  list?.create()
}
</script>

<style lang="less" scoped>
.qa-quantity-chip {
  display: inline-flex;
  gap: 0.625rem;
  align-items: center;
  padding: 6px 8px 6px 12px;
  background: var(--detail-surface);
  border: 1px solid var(--border-color);
  border-radius: 4px;
}

.qa-quantity-label {
  font-size: var(--text-sm);
  color: var(--neutral-regular);
}

.qa-quantity-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 24px;
  height: 20px;
  padding: 0 6px;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--neutral-regular);
  background: var(--grid-header-hover-bg);
  border-radius: 8px;
}
</style>
