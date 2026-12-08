<template>
  <div class="setting-row w-full py-3" :class="stacked ? 'flex flex-col' : 'flex items-center'">
    <div class="min-w-0" :class="stacked ? 'w-full' : 'flex-1 pr-4'">
      <div class="text-[13px] font-medium text-regular">{{ title }}</div>
      <div v-if="description" class="mt-1 text-[11px] text-neutral-light">{{ description }}</div>
    </div>
    <div class="flex items-center" :class="stacked ? 'mt-3' : 'shrink-0'">
      <slot />
    </div>
  </div>
</template>

<script setup>
defineOptions({ name: 'SettingRow' })

defineProps({
  title: { type: String, required: true },
  description: { type: String, default: undefined },
  stacked: { type: Boolean, default: false },
})
</script>

<style lang="less" scoped>
// Tailwind has no sibling-divider utility in this setup
.setting-row + .setting-row {
  border-top: 1px solid var(--border-color);
}

.setting-row:first-child {
  padding-top: 0;
}

.setting-row:last-child {
  padding-bottom: 0;
}
</style>
