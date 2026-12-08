<template>
  <MCard
    class="h-full cursor-pointer hover:shadow-sm knowledge-card transition-shadow pii-card hover:border-neutral-light"
    @click="handleCardClick"
    @mouseenter="isHovered = true"
    @mouseleave="isHovered = false"
  >
    <div class="flex items-start justify-between mb-3">
      <div class="flex items-center gap-3">
        <div class="relative h-8 w-8 bg-primary/20 rounded-lg flex items-center justify-center">
          <MIcon
            name="folder"
            size="lg"
            class="absolute text-primary transition-all duration-300 ease-in-out"
            :class="isHovered ? 'opacity-0 scale-75' : 'opacity-100 scale-100'"
          />
          <MIcon
            name="folder-open"
            size="lg"
            class="absolute text-primary transition-all duration-300 ease-in-out"
            :class="isHovered ? 'opacity-100 scale-100' : 'opacity-0 scale-75'"
          />
        </div>

        <h6 class="font-semibold text-base m-0">
          {{ collection.name || collection.title }}
        </h6>
      </div>

      <KnowledgeActionMenu
        :module-name="constants.AI_KNOWLEDGE_SET_FOLDER"
        :item="collection"
        :is-archived="isArchived"
        @click="handleCardClick"
        @edit="handleEdit"
        @delete="handleDelete"
        @archive="(item) => emit('archive', item)"
        @restore="(item) => emit('restore', item)"
      />
    </div>

    <p class="text-neutral-lightest text-sm font-normal mb-4 line-clamp-2">
      {{ collection.description || '---' }}
    </p>

    <div class="text-neutral-light text-md font-medium">
      {{ collection.aiKnowledgeSetCount }}
      {{ tc('collection', collection.aiKnowledgeSetCount) }}
    </div>
  </MCard>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import KnowledgeActionMenu from './knowledge-action-menu.vue'
import constants from '@/constants'

defineOptions({
  name: 'KnowledgeCard',
})

const props = defineProps({
  collection: {
    type: Object,
    required: true,
    default: () => ({
      id: null,
      name: '',
      title: '',
      description: '',
      aiKnowledgeSetCount: 0,
    }),
  },
  isArchived: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['click', 'edit', 'delete', 'restore', 'archive'])

const { t, tc } = useI18n()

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
</script>

<style scoped>
.knowledge-card :deep(.ant-card-body) {
  padding: 12px;
}
</style>
