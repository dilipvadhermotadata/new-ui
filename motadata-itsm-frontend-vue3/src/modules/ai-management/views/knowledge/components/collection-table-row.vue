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
        v-if="column.key === 'title'"
        :name="item.name || item.title"
        external-link
        internal-link
        :link="
          modules.getModuleRoute('ai-knowledge', 'collection-element', {
            params: { folderId: item.folderId, id: item.id },
          })
        "
      />

      <!-- Description Column -->
      <template v-else-if="column.key === 'description'">
        <span :title="item.description || '---'">
          {{ item.description || '---' }}
        </span>
      </template>

      <!-- Articles Count Column -->
      <template v-else-if="column.key === 'totalKb'">
        <div class="flex items-center gap-1">
          <MIcon name="articles" size="sm" />
          <span>{{ item.totalKb || 0 }}</span>
        </div>
      </template>

      <!-- Websites Count Column -->
      <template v-else-if="column.key === 'totalWebsite'">
        <div class="flex items-center gap-1">
          <MIcon name="globe" size="sm" />
          <span>{{ item.totalWebsite || 0 }}</span>
        </div>
      </template>

      <!-- Files Count Column -->
      <template v-else-if="column.key === 'totalFile'">
        <div class="flex items-center gap-1">
          <MIcon name="file" size="sm" />
          <span>{{ item.totalFile || 0 }}</span>
        </div>
      </template>

      <!-- Agents Count Column -->
      <template v-else-if="column.key === 'agentsCount'">
        <div class="flex items-center gap-1">
          <MIcon name="bot" size="sm" />
          <span>{{ item.agentsCount || 0 }}</span>
        </div>
      </template>

      <!-- Status Column -->
      <template v-else-if="column.key === 'enabled'">
        <MSwitch
          :model-value="item.enabled"
          size="small"
          @click.stop
          @mousedown.stop
          @update:model-value="handleStatusChange"
        />
      </template>

      <!-- Actions Column -->
      <template v-else-if="column.key === 'actions'">
        <div class="flex justify-end">
          <KnowledgeActionMenu
            module-name="ai_knowledgeset"
            :item="item"
            :is-archived="isArchived"
            @edit="handleEdit"
            @delete="handleDelete"
            @archive="(item) => emit('archive', item)"
            @restore="(item) => emit('restore', item)"
            @move-to-folder="(item) => emit('move-to-folder', item)"
            @sync-now="(item) => emit('sync-now', item)"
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

defineOptions({
  name: 'CollectionTableRow',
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

const emit = defineEmits([
  'edit',
  'delete',
  'status-change',
  'move-to-folder',
  'sync-now',
  'restore',
  'archive',
])
const { t } = useI18n()
const modules = useModules()

const handleEdit = () => {
  emit('edit', props.item)
}

const handleDelete = () => {
  emit('delete', props.item)
}

const handleStatusChange = (value) => {
  emit('status-change', { collection: props.item, status: value })
}
</script>
