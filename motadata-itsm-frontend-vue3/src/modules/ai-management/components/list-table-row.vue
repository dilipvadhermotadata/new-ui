<template>
  <tr
    :key="item.id"
    :data-index="index"
    :class="{
      'active-item': selectedItemIds.indexOf(item.id) >= 0 || (activeItem || {}).id === item.id,
    }"
    @click="onRowClick(item)"
  >
    <td
      v-for="(column, columnIndex) in columns"
      :key="column.key"
      class="text-ellipsis"
      :class="column.class"
      :align="column.align"
      :style="columnWidths[columnIndex] ? { width: `${columnWidths[columnIndex]}px` } : {}"
    >
      <ResourceListTitle
        v-if="column.key === 'name'"
        :name="item.name"
        external-link
        internal-link
        :link="
          modules.getModuleRoute('ai-studio', 'edit', {
            params: { id: item.id },
          })
        "
      />

      <!-- Description Column -->
      <template v-else-if="column.key === 'description'">
        <span :title="item.description || '-'">
          {{ item.description || '-' }}
        </span>
      </template>

      <!-- Status Column -->
      <template v-else-if="column.key === 'status'">
        <MTag :variant="statusColor" class="px-2 py-1 text-xs" :closable="false">
          {{ statusText }}
        </MTag>
      </template>

      <!-- Created By Column -->
      <template v-else-if="column.key === 'createdById'">
        <FlotoUserDrawer v-if="item.createdById" :user-id="item.createdById" />
        <span v-else>---</span>
      </template>

      <!-- Created Time Column -->
      <template v-else-if="column.key === 'createdTime'">
        <div class="page-secondary-text-color text-ellipsis">
          {{ item.createdTime === 0 || !item.createdTime ? '---' : datetime(item.createdTime) }}
        </div>
      </template>

      <!-- Last Updated Date Column -->
      <template v-else-if="column.key === 'lastUpdatedDate'">
        <div class="page-secondary-text-color text-ellipsis">
          {{
            item.lastUpdatedDate === 0 || !item.lastUpdatedDate
              ? '---'
              : datetime(item.lastUpdatedDate)
          }}
        </div>
      </template>

      <!-- Last Updated By Column -->
      <template v-else-if="column.key === 'lastUpdatedBy'">
        <FlotoUserDrawer
          v-if="item.lastUpdatedBy"
          :user="item.lastUpdatedByData || item.lastUpdatedBy"
        />
        <span v-else>---</span>
      </template>

      <!-- Actions Column -->
      <template v-else-if="column.key === 'actions'">
        <AgentActionMenu
          mode="inline"
          :agent="item"
          :module-name="moduleName"
          :show-edit="true"
          :show-preview="!item.removed"
          :show-clone="!item.removed"
          :show-archive="!item.removed && item.canDelete !== false"
          :show-restore="item.removed"
          :show-version-history="true"
          :show-delete="item.removed && item.canDelete !== false"
          @edit="handleEdit"
          @archive="handleArchive"
          @restore="handleRestore"
          @delete="handleDelete"
        />
      </template>

      <!-- Custom Field Columns -->
      <template v-else-if="/^\d+$/.test(column.key)">
        <ListTableCustomFieldValue :module-name="moduleName" :column="column" :item="item" />
      </template>

      <!-- Default Fallback -->
      <template v-else>
        {{ item[column.key] || '---' }}
      </template>
    </td>
  </tr>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import ListTableCustomFieldValue from '@/components/table/list-table-custom-field-value.vue'
import AgentActionMenu from './agent-action-menu.vue'
import datetime from '@/filters/datetime'

defineOptions({
  name: 'AiManagementListTableRow',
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
  moduleName: { type: String, required: true },
  update: { type: Function, required: true },
  remove: { type: Function, default: undefined },
  view: { type: String, default: 'list' },
})

const emit = defineEmits(['edit', 'delete', 'restore', 'archive'])

const { t } = useI18n()
const router = useRouter()
const modules = useModules()

// Status computation
const status = computed(() => {
  return props.item.versionStatus
})

const statusText = computed(() => {
  return status.value === 'published' ? t('published') : t('draft')
})

const statusColor = computed(() => {
  return status.value === 'published' ? 'success' : 'neutral'
})

// Action handlers
const handleEdit = (agent) => {
  // Navigate to edit page
  router.push(
    modules.getModuleRoute('ai-studio', 'edit', {
      params: { id: agent.id },
    })
  )
}

const handleRestore = (agent) => {
  // Call update function to refresh the list after restore
  if (props.remove) {
    props.remove(agent)
  } else {
    props.update({ id: agent.id })
  }
  emit('restore', agent)
}

const handleDelete = (agent) => {
  // Call update function with delete flag or use remove function
  if (props.remove) {
    props.remove(agent)
  } else {
    props.update({ id: agent.id, _delete: true })
  }
}

const handleArchive = (agent) => {
  if (props.remove) {
    props.remove(agent)
  } else {
    props.update({ id: agent.id })
  }
  emit('archive', agent)
}
</script>
