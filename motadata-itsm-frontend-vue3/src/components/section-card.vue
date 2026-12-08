<template>
  <MCard
    :bordered="bordered"
    class="section-card w-full"
    :style="backgroundColor ? { '--section-card-bg': backgroundColor } : undefined"
  >
    <template v-if="title || description || $slots['header-action']" v-slot:header>
      <div class="flex items-start">
        <div class="flex-1 min-w-0">
          <div v-if="title" class="text-[14px] font-medium text-regular">{{ title }}</div>
          <div v-if="description" class="text-[12px] text-neutral-light">{{ description }}</div>
        </div>
        <div v-if="$slots['header-action']" class="shrink-0 flex items-center">
          <slot name="header-action" />
        </div>
      </div>
    </template>
    <div class="section-body">
      <slot />
    </div>
  </MCard>
</template>

<script setup>
defineOptions({ name: 'SectionCard' })

defineProps({
  title: { type: String, default: undefined },
  description: { type: String, default: undefined },
  bordered: { type: Boolean, default: false },
  // overrides the default tinted surface (border-color @ 20%)
  backgroundColor: { type: String, default: undefined },
})
</script>

<style lang="less" scoped>
// Figma spec: surface = border color at 20% opacity, radius 12, padding 12/16/16.
// ant-card's own head/body chrome (56px head, divider, 24px padding) is reset below.
.section-card {
  // !important so the surface also wins over card.less's `.card-shadow` bg override;
  // --section-card-bg is set inline by the backgroundColor prop
  background: var(
    --section-card-bg,
    color-mix(in srgb, var(--border-color) 20%, transparent)
  ) !important;
  border-radius: 12px;

  :deep(.@{ant-prefix}-card-head) {
    min-height: 0;
    padding: 12px 16px 0;
    border-bottom: 0;
    background: transparent;
    // ant gives the head margin-bottom -1px (divider merge) — costs 1px of the 20
    margin-bottom: 0;
  }

  :deep(.@{ant-prefix}-card-head-title) {
    padding: 0;
    white-space: normal;
  }

  :deep(.@{ant-prefix}-card-body) {
    padding: 16px;
  }
}

// Figma header→content = 20px to the first text: form items bring their own 4px top
// padding, setting rows don't — compensate so both land on 20
.section-body > :deep(.setting-row:first-child) {
  padding-top: 4px;
}

.section-body :deep(.@{ant-prefix}-form-item) {
  // Figma row rhythm: 16px between rows — the item's own 4px top+bottom padding
  // (app-global) makes up the rest
  margin-bottom: 8px;
  // the app-global `.ant-form-item { padding: 4px }` wins on specificity — force it off
  padding-inline: 0 !important;
}
</style>
