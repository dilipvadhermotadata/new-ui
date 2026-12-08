<template>
  <!-- Labelled segments keep the app's standard as-button radio skin
       (form.less); only the icon-only list toggle carries the bordered look. -->
  <MRadioGroup
    :class="{ 'view-mode-toggle': !showLabels }"
    as-button
    :model-value="modelValue"
    @update:model-value="select"
  >
    <template v-for="option in resolvedOptions" :key="option.value">
      <!-- Ant wraps the slot in its own span, so the icon/label row is aligned
           here rather than on the wrapper. -->
      <MRadio v-if="showLabels" type="button" :value="option.value">
        <span class="inline-flex items-center gap-1.5 leading-none">
          <MIcon v-if="option.icon" :name="option.icon" />
          <span>{{ option.label }}</span>
        </span>
      </MRadio>
      <MTooltip v-else>
        <template #trigger>
          <MRadio type="button" :value="option.value">
            <MIcon :name="option.icon" />
          </MRadio>
        </template>
        {{ option.label }}
      </MTooltip>
    </template>
  </MRadioGroup>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'ViewModeToggle' })

const { t } = useI18n()

const props = defineProps({
  modelValue: { type: String, default: 'list' },
  // When set, the last picked mode is remembered per list under this key.
  storageKey: { type: String, default: '' },
  // Dynamic modes: pass 2, 3, or 4 (or any number of) { value, icon?, label } entries.
  // Defaulted below rather than here: defineProps is hoisted out of setup(), so
  // a default cannot call t().
  options: { type: Array, default: undefined },
  // Icon/label segments (detail view switches, tab sub-views) instead of icon-only + tooltip.
  showLabels: { type: Boolean, default: false },
})

const resolvedOptions = computed(
  () =>
    props.options || [
      { value: 'card', icon: 'layout-grid', label: t('card_view') },
      { value: 'list', icon: 'list', label: t('list_view') },
    ]
)

const emit = defineEmits(['update:modelValue'])

const select = (mode) => {
  if (props.storageKey) {
    localStorage.setItem(props.storageKey, mode)
  }
  emit('update:modelValue', mode)
}

onMounted(() => {
  const saved = props.storageKey && localStorage.getItem(props.storageKey)
  if (saved && saved !== props.modelValue) {
    emit('update:modelValue', saved)
  }
})
</script>

<style lang="less" scoped>
// The reference draws this as a bordered segmented control with a link-tinted
// active segment, not the solid navy radio-button group the form skin paints.
// The base skin sets margin/border/radius with !important, so these must too.
.view-mode-toggle.@{ant-prefix}-radio-group {
  display: inline-flex;
  gap: 0 !important;
  padding: 0 !important;
  overflow: hidden;
  background: transparent;
  border: 1px solid var(--border-color);
  border-radius: 4px !important;

  // form.less only strips Ant's wrapper border/separator inside drawers, so on a page the
  // checked segment would otherwise draw its own box; flex centring makes line-height moot.
  :deep(.@{ant-prefix}-radio-button-wrapper) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 30px !important;
    margin: 0 !important;
    padding: 0 !important;
    border: 0 !important;
    border-radius: 0 !important;
    box-shadow: none !important;
    color: var(--detail-text);
    background: var(--page-background-color);

    &::before {
      display: none;
    }

    &:not(:first-child) {
      border-left: 1px solid var(--border-color) !important;
    }

    &:not(.@{ant-prefix}-radio-button-wrapper-checked):hover {
      color: var(--detail-text);
      background: var(--primary-faded);
    }

    &.@{ant-prefix}-radio-button-wrapper-checked,
    &.@{ant-prefix}-radio-button-wrapper-checked:hover {
      color: var(--primary);
      background: color-mix(in srgb, var(--primary) 10%, transparent);

      & span {
        color: var(--primary);
      }
    }
  }
}
</style>
