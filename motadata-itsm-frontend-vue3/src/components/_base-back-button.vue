<template>
  <FlotoLink id="main-content" class="back-button" :aria-label="t('back')" v-bind="$attrs">
    <MIcon :name="`chevron-${isRtl ? 'right' : 'left'}`" size="lg" style="position: unset" />
  </FlotoLink>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { useAuthStore } from '@/state/auth/authStore'
import { computed } from 'vue'
const { t } = useI18n()

defineOptions({
  name: 'FlotoBackButton',
  inheritAttrs: false,
})

const authStore = useAuthStore()

const isRtl = computed(() => authStore.isRtl)
</script>

<style lang="less">
.back-button {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 20px;
  height: 20px;
  margin-left: 0;
  font-size: 12px;
  border: 1px solid var(--border-color);
  border-radius: 4px;

  &:hover {
    color: var(--text-neutral-ligher);
  }
}
</style>
