<template>
  <div class="avatar-name-container">
    <FlotoUserAvatar :size="size" class="avatar" :avatar="useIcon ? undefined : avatar" />
    <span class="availability-status">
      <slot name="availability-status" />
    </span>
    <span class="name-container">
      <MTooltip v-if="showTooltip">
        <template #trigger>
          <span class="name-text">
            {{ name }}
          </span>
        </template>
        {{ name }}
      </MTooltip>
      <span v-else class="name-text">
        {{ name }}
      </span>
    </span>
    <div class="load-indicator">
      <slot />
    </div>
  </div>
</template>

<script setup>
import { defineProps } from 'vue'

defineOptions({
  name: 'FlotoAvatarName',
})

defineProps({
  size: { type: [String, Number], default: 'small' },
  avatar: { type: String, default: undefined },
  useIcon: { type: Boolean, default: false },
  name: { type: String, required: true },
  showTooltip: { type: Boolean, default: false },
})
</script>
<style scoped>
.avatar-name-container {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  cursor: pointer !important;
  width: 100% !important;
  min-width: 0 !important;
  padding-right: 12px !important;
}

.avatar {
  margin-right: 4px !important;
  flex-shrink: 0 !important;
}

.availability-status {
  display: flex !important;
  align-items: center !important;
  flex-shrink: 0 !important;
}

.name-container {
  flex: 1 !important;
  display: flex !important;
  align-items: center !important;
  min-width: 0 !important;
  overflow: hidden !important;
  margin-right: 4px !important;
  font-weight: 400 !important;
}

.name-text {
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
  display: block !important;
  width: 100% !important;
  margin: 0 4px !important;
}

.load-indicator {
  flex-shrink: 0 !important;
  margin-left: auto !important;
  padding-left: 8px !important;
  display: flex !important;
  align-items: center !important;
}
</style>
