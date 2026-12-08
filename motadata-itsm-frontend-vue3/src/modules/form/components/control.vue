<template>
  <div :id="`control-${control.type}`" class="control-row" :data-field-type="control.type">
    <div class="flex items-center w-full py-2 rounded hover:bg-neutral-100 transition cursor-move">
      <!-- Icon -->
      <span class="mr-2 flex items-center">
        <MIcon :name="control.icon" size="lg" class="text-primary" />
      </span>
      <!-- Label -->
      <span class="flex-1 text-neutral">
        {{ translatedValue }}
      </span>
      <!-- Drag Handle -->
      <span class="ml-2 text-light drag-handle">
        <MIcon name="drag" size="sm" />
      </span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'Control',
})

const props = defineProps({
  control: { type: Object, required: true },
  system: { type: Boolean, required: false, default: false },
})

const { t } = useI18n()

const translatedValue = computed(() => t(props.control.name))
</script>

<style lang="less" scoped>
.control-row {
  margin-right: 0.5rem !important;
  user-select: none;

  // Scoped instead of `px-2`: the admin shell flattens px-* utilities (admin-ui.less),
  // and the drag ghost leaves the sidebar DOM, so a class-based exemption can't cover it.
  > div {
    padding-inline: 0.5rem;
  }

  :hover {
    background-color: var(--neutral-lightest) !important;
  }
}

.text-color {
  color: var(--page-text-color);
}

.drag-handle {
  display: flex;
  align-items: center;
  font-size: 1.2em;
  cursor: grab;
}
</style>
