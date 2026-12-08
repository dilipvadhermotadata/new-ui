<template>
  <tr
    :key="item.id"
    :data-index="index"
    :class="{
      'active-item': selectedItemIds.indexOf(item.id) >= 0 || (activeItem || {}).id === item.id,
    }"
    class="cursor-pointer"
    @click="onRowClick(item)"
  >
    <td class="checkbox" style="z-index: 0">
      <MCheckbox
        :checked="selectedItemIds.indexOf(item.id) >= 0"
        @click.stop="(e) => e"
        @change="toggleSelectItem(item)"
      />
    </td>
    <td
      v-for="(column, columnIndex) in columns"
      :key="column.key"
      class="text-ellipsis"
      :class="column.class"
      :align="column.align"
      :style="columnWidths[columnIndex] ? { width: `${columnWidths[columnIndex]}px` } : {}"
    >
      <!-- Title Column -->
      <ResourceListTitle
        v-if="column.key === 'name' || column.key === 'title'"
        :name="item.name || item.title"
        external-link
        internal-link
        :link="
          modules.getModuleRoute('ai-knowledge', 'knowledge-detail', {
            params: { id: item.id },
          })
        "
      />

      <!-- Description Column -->
      <template v-else-if="column.key === 'description'">
        <span :title="item.description || '---'">
          {{ item.description || '---' }}
        </span>
      </template>

      <!-- Collection Count Column -->
      <template v-else-if="column.key === 'aiKnowledgeSetCount'">
        <span class="text-primary">
          {{ item.aiKnowledgeSetCount }}
          {{ tc('collection', item.aiKnowledgeSetCount) }}
        </span>
      </template>

      <!-- Actions Column -->
      <template v-else-if="column.key === 'actions'">
        <div class="flex justify-end">
          <KnowledgeActionMenu
            :module-name="constants.AI_KNOWLEDGE_SET_FOLDER"
            :item="item"
            :is-archived="isArchived"
            @edit="handleEdit"
            @delete="handleDelete"
            @archive="(item) => emit('archive', item)"
            @restore="(item) => emit('restore', item)"
          />
        </div>
      </template>

      <!-- Default Fallback -->
      <template v-else>
        {{ item[column.key] || '---' }}
      </template>
    </td>
  </tr>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import KnowledgeActionMenu from './knowledge-action-menu.vue'
import constants from '@/constants'

defineOptions({
  name: 'KnowledgeListTableRow',
  inheritAttrs: false,
})

const props = defineProps({
  item: { type: Object, required: true },
  index: { type: Number, required: true },
  columns: { type: Array, required: true },
  columnWidths: { type: Array, default: () => [] },
  selectedItemIds: { type: Array, required: true },
  activeItem: { type: Object, default: null },
  toggleSelectItem: { type: Function, required: true },
  onRowClick: { type: Function, required: true },
  update: { type: Function, required: true },
  remove: { type: Function, default: undefined },
  isArchived: { type: Boolean, default: false },
})

const emit = defineEmits(['edit', 'delete', 'restore', 'archive'])
const { t, tc } = useI18n()
const modules = useModules()

const handleEdit = () => {
  emit('edit', props.item)
}

const handleDelete = () => {
  emit('delete', props.item)
}
</script>
