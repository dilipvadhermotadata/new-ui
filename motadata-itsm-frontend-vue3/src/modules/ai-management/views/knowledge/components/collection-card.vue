<template>
  <MCard
    class="h-full cursor-pointer hover:shadow-sm knowledge-card transition-shadow pii-card hover:border-primary"
    @click="handleCardClick"
    @mouseenter="isHovered = true"
    @mouseleave="isHovered = false"
  >
    <div class="flex items-start justify-between">
      <div class="flex items-center gap-3">
        <h6 class="font-medium mb-0 text-base m-0">
          {{ collection.name || collection.title }}
        </h6>
      </div>

      <KnowledgeActionMenu
        module-name="ai_knowledgeset"
        :item="collection"
        :is-archived="isArchived"
        @click.stop
        @edit="handleEdit"
        @delete="handleDelete"
        @archive="(item) => emit('archive', item)"
        @restore="(item) => emit('restore', item)"
        @move-to-folder="(item) => emit('move-to-folder', item)"
        @sync-now="(item) => emit('sync-now', item)"
      />
    </div>

    <p class="text-neutral-darker font-normal text-sm mb-4 line-clamp-2">
      {{ collection.description || '---' }}
    </p>

    <!-- Stats Row: Articles, Websites, Files -->
    <div class="flex items-center gap-4 mb-4 text-sm">
      <div class="flex items-center gap-1">
        <MIcon name="knowledge-article" size="md" class="text-neutral-light" />
        <span>{{ t('count_articles', { count: collection.totalKb || 0 }) }}</span>
      </div>
      <div class="flex items-center gap-1">
        <MIcon name="globe" size="md" class="text-neutral-light" />
        <span>{{ t('count_websites', { count: collection.totalWebsite || 0 }) }}</span>
      </div>
      <div class="flex items-center gap-1">
        <MIcon name="conversation-note" size="md" class="text-neutral-light" />
        <span>{{ t('count_files', { count: collection.totalFile || 0 }) }}</span>
      </div>
    </div>

    <!-- Footer: Used by Agents and Status -->
    <div class="flex items-center justify-between pt-3 border-t border-neutral-lighter">
      <div class="flex items-center gap-2" @click.stop @mousedown.stop>
        <span class="text-sm text-neutral-darker">{{ t('status') }}:</span>
        <MSwitch
          :model-value="collection.enabled"
          size="small"
          @click.stop
          @mousedown.stop
          @update:model-value="handleStatusChange"
        />
      </div>
    </div>
  </MCard>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import KnowledgeActionMenu from './knowledge-action-menu.vue'

defineOptions({
  name: 'CollectionCard',
})

const props = defineProps({
  collection: {
    type: Object,
    required: true,
    default: () => ({
      id: null,
      title: '',
      description: '',
      articlesCount: 0,
      websitesCount: 0,
      filesCount: 0,
      agentsCount: 0,
      enabled: true,
    }),
  },
  isArchived: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits([
  'click',
  'edit',
  'delete',
  'status-change',
  'move-to-folder',
  'sync-now',
  'restore',
  'archive',
])

const { t } = useI18n()

// Hover state for folder icon
const isHovered = ref(false)

const handleCardClick = () => {
  if (props.isArchived) return
  emit('click', props.collection)
}

const handleEdit = () => {
  emit('edit', props.collection)
}

const handleDelete = () => {
  emit('delete', props.collection)
}

const handleStatusChange = (value) => {
  emit('status-change', { collection: props.collection, status: value })
}
</script>

<style scoped>
.collection-card :deep(.ant-card-body) {
  padding: 12px;
}
</style>
