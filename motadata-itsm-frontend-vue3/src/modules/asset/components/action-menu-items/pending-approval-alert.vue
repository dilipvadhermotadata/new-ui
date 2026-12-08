<template>
  <MPopover
    ref="popover"
    :placement="popoverPlacment"
    transition-name="slide-up"
    overlay-class-name="picker-overlay"
    :overlay-style="{ zIndex: 999, maxHeight: '300px' }"
    :destroy-tooltip-on-hide="false"
    @hide="hide"
  >
    <template #trigger>
      <slot name="trigger">
        <MButton
          id="alert-btn"
          variant="neutral-lighter"
          :shadow="false"
          shape="circle"
          class="cursor-pointer"
        >
          <MIcon name="exclamation-triangle" class="text-secondary-orange" size="md" />
        </MButton>
      </slot>
    </template>
    <template #content>
      <div class="p-2">
        <span>
          {{ `${tc('used_by_approval_is_pending_for')} :` }}
        </span>
        <MDivider dark-variant />
        <div class="overflow-y-auto mb-2" :style="{ maxHeight: '150px' }">
          <span v-for="i in items || []" :key="i">
            <ul class="sorted-list">
              <li>
                <FlotoUserDrawer :user-id="i" />
              </li>
            </ul>
          </span>
        </div>
        <div class="flex justify-end">
          <MButton variant="primary" @click="handleMenuClick(() => (showDrawer = true))">
            {{ t('used_by_history') }}
          </MButton>
        </div>
      </div>
    </template>
  </MPopover>
  <UsedByHistoryDrawer
    :show="showDrawer"
    @update:show="showDrawer = $event"
    :asset="asset"
    :module-name="moduleName"
    @trigger="hide"
  />
</template>
<script setup>
import { ref, computed, inject } from 'vue'
import UsedByHistoryDrawer from './used-by-history-drawer.vue'
import { useI18n } from '@/composables/useI18n'
defineProps({
  asset: { type: Object, required: true },
  moduleName: { type: String, default: undefined },
  items: { type: Array, default: () => [] },
})

const { t, tc } = useI18n()
const isRtl = inject('isRtl', false)

const popover = ref(null)
const showDrawer = ref(false)

const popoverPlacment = computed(() => {
  return isRtl ? 'bottomRight' : 'bottomLeft'
})

function hide() {
  if (popover.value && typeof popover.value.hide === 'function') {
    popover.value.hide()
  }
}

const handleMenuClick = (fn) => {
  hide()
  fn?.()
}
</script>
