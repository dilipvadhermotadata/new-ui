<template>
  <div
    class="section-rail py-1 overflow-y-auto bg-[var(--widget-background)] border border-[var(--rail-border)] rounded-[10px] shadow-xs"
  >
    <MButton
      v-for="item in items"
      :key="item.value"
      variant="text"
      block
      :shadow="false"
      :rounded="false"
      class="section-rail-item !flex gap-2 !rounded-none items-center !h-auto !px-4 !py-2 font-500 !leading-[19.5px] !text-left"
      :class="
        active === item.value
          ? 'is-active'
          : '!text-[var(--rail-text)] hover:!bg-[var(--rail-surface)]'
      "
      @click="emit('select', item.value)"
    >
      <MIcon :name="item.icon" size="md" class="section-rail-icon shrink-0 text-primary" />
      <span class="min-w-0 flex-1 truncate">{{ item.text }}</span>
      <MIcon
        v-if="checked.includes(item.value)"
        name="check"
        class="shrink-0 text-secondary-green"
      />
    </MButton>
  </div>
</template>

<script setup>
// The side list of the 8.8.0 asset Hardware tab, kept identical so pages share one look.
defineOptions({ name: 'SectionRail' })

defineProps({
  // [{ value, text, icon }]
  items: { type: Array, required: true },
  active: { type: [String, Number], default: null },
  // Values that get a green tick, e.g. the sections already configured.
  checked: { type: Array, default: () => [] },
})

const emit = defineEmits(['select'])
</script>

<style lang="less" scoped>
// 8.8.0's detail tokens, falling back to theme variables (dark values included) until those land here.
.section-rail {
  --rail-text: var(--detail-text, var(--page-text-color));
  --rail-border: var(--detail-border, var(--steps-neutral-lightest));
  --rail-surface: var(--detail-surface, var(--neutral-lightest));
}

.section-rail-item {
  font-size: var(--text-body, 0.8125rem) !important;
}

.section-rail-item.is-active {
  color: var(--primary);
  background: var(--primary-faded-bg);

  .section-rail-icon {
    color: var(--primary);
  }
}
</style>
