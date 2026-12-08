<template>
  <div class="absolute right-3 bottom-3 z-[5] flex flex-col items-end gap-2">
    <!-- Legend and minimap are independent cards, so both can be open at once. -->
    <div
      v-if="legendOpen"
      class="relationship-panels__legend w-[190px] rounded-xl border border-[color:var(--border-color)] bg-[var(--page-background-color)] px-4 py-3.5 shadow-[var(--shadow-feature-card)]"
    >
      <div class="mb-2.5 flex items-center justify-between">
        <span
          class="relationship-panels__title text-[length:var(--text-sm)] font-semibold text-[color:var(--detail-text)]"
          >{{ t('types') }}</span
        >
        <MButton
          shape="circle"
          size="small"
          variant="transparent"
          :shadow="false"
          class="relationship-panels__close"
          :aria-label="t('close')"
          @click="emit('update:legendOpen', false)"
        >
          <MIcon name="chevron-down" size="sm" />
        </MButton>
      </div>
      <div class="space-y-2.5">
        <div
          v-for="item in legend"
          :key="item.id"
          class="relationship-panels__row flex items-center gap-2.5"
        >
          <span
            class="relationship-panels__swatch h-[18px] w-[18px] flex-none rounded-md border"
            :style="{
              backgroundColor: `color-mix(in srgb, ${item.colour} 15%, transparent)`,
              borderColor: `color-mix(in srgb, ${item.colour} 50%, transparent)`,
            }"
          />
          <span class="text-[length:var(--text-body)] text-[color:var(--detail-text)]">{{
            t(item.labelKey)
          }}</span>
        </div>
      </div>
    </div>

    <!-- v-show: the minimap must stay mounted or Vue Flow loses its viewport
         registration. -->
    <div
      v-show="minimapOpen"
      class="relationship-panels__card w-[220px] overflow-hidden rounded-lg border border-[color:var(--border-color)] bg-[var(--page-background-color)] shadow-[var(--shadow-feature-card)]"
    >
      <div
        class="flex items-center justify-between px-3 py-1.5"
        :class="{ 'border-b border-[color:var(--border-color)]': !collapsed }"
      >
        <span
          class="relationship-panels__title text-[length:var(--text-sm)] font-semibold text-[color:var(--detail-text)]"
          >{{ t('minimap') }}</span
        >
        <MTooltip>
          <template #trigger>
            <MButton
              shape="circle"
              size="small"
              variant="transparent"
              :shadow="false"
              class="relationship-panels__collapse"
              :aria-label="collapsed ? t('expand') : t('collapse')"
              @click="collapsed = !collapsed"
            >
              <MIcon :name="collapsed ? 'chevron-up' : 'chevron-down'" size="sm" />
            </MButton>
          </template>
          {{ collapsed ? t('expand') : t('collapse') }}
        </MTooltip>
      </div>
      <div v-show="!collapsed" class="relationship-panels__body relationship-panels__minimap">
        <slot name="minimap" />
      </div>
    </div>

    <div class="flex items-center gap-2">
      <MTooltip v-for="t_ in TABS" :key="t_.id">
        <template #trigger>
          <MButton
            shape="circle"
            :variant="t_.open() ? 'primary' : 'neutral-lighter'"
            :shadow="false"
            class="relationship-panels__tab"
            :class="{ 'relationship-panels__tab--on': t_.open() }"
            :aria-label="t(t_.titleKey)"
            :aria-pressed="t_.open()"
            @click="t_.toggle()"
          >
            <MIcon :name="t_.icon" size="md" />
          </MButton>
        </template>
        {{ t(t_.titleKey) }}
      </MTooltip>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'RelationshipPanels' })

const props = defineProps({
  // [{ id, colour, labelKey }]
  legend: { type: Array, default: () => [] },
  // Owned by the host so the L / M shortcuts can drive the same state.
  legendOpen: { type: Boolean, default: false },
  minimapOpen: { type: Boolean, default: true },
})

const emit = defineEmits(['update:legendOpen', 'update:minimapOpen'])

const { t } = useI18n()

const TABS = [
  {
    id: 'legend',
    icon: 'list',
    titleKey: 'types',
    open: () => props.legendOpen,
    toggle: () => emit('update:legendOpen', !props.legendOpen),
  },
  {
    id: 'minimap',
    icon: 'map',
    titleKey: 'minimap',
    open: () => props.minimapOpen,
    toggle: () => emit('update:minimapOpen', !props.minimapOpen),
  },
]

// Header-only fold of the minimap card; the card itself stays open.
const collapsed = ref(false)
</script>

<style scoped>
/* The minimap sizes itself; this just gives it the card's inner box. */
.relationship-panels__minimap :deep(.vue-flow__minimap) {
  position: static !important;
  margin: 0 !important;
  width: 100% !important;
  height: 138px !important;
  background: transparent;
}
</style>
