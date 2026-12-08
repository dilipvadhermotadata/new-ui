<template>
  <!-- Direct delete icon (replaces the old kebab edit/delete/view menu).
       Editing a node is done by clicking it (opens the edit drawer); this icon
       only deletes. `nodrag nopan` + @click.stop keep Vue Flow from hijacking it. -->
  <div
    v-if="canDelete && !viewMode"
    class="node-action-menu-wrapper nodrag nopan inline-flex items-center"
    @click.stop
  >
    <MTooltip>
      <template #trigger>
        <MButton
          variant="transparent"
          class="small-icon-button node-delete-btn"
          @click="emit('delete')"
        >
          <MIcon name="trash-alt" type="fal" size="sm" class="text-secondary-red" />
        </MButton>
      </template>
      {{ t('delete') }}
    </MTooltip>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'NodeActionMenu' })

const { t } = useI18n()

defineProps({
  canDelete: {
    type: Boolean,
    // eslint-disable-next-line
    default: true,
  },
  viewMode: {
    type: Boolean,
    default: false,
  },
})

// Kept 'edit'/'view' for API compatibility with existing consumers, though only
// 'delete' fires now (editing/viewing happens via clicking the node).
const emit = defineEmits(['edit', 'delete', 'view'])
</script>
