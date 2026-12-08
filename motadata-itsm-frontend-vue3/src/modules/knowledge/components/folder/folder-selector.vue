<template>
  <div class="flex flex-col h-100">
    <FlotoCrudContainer
      ref="folderListRef"
      :fetch-fn="getFolders"
      :paging="false"
      :update-fn="updateFn"
      :delete-fn="removeFn"
      :create-fn="createFn"
      :default-item="defaultFolder"
      :as-table="false"
      :scrollable="true"
      skeleton="list"
      @submitted="handleItemSubmitted"
    >
      <template v-slot:add-controls="{ create, refreshList }">
        <div class="flex flex-col">
          <div class="flex">
            <h5 class="text-primary flex-1">
              {{ t('folder', {}, { plural: 2 }) }}
            </h5>
            <div v-if="!disabled">
              <MButton
                shape="circle"
                variant="transparent"
                :shadow="false"
                :title="t('create')"
                @click="create"
              >
                <MIcon name="plus-circle" class="text-primary" />
              </MButton>
            </div>
          </div>
          <div class="mb-2">
            <MInput
              v-model="query"
              class="search-box-full-width"
              :placeholder="t('search')"
              @enterKey="refreshList"
            >
              <template #suffix>
                <SearchOutlined />
              </template>
            </MInput>
          </div>
        </div>
      </template>
      <template v-if="!disabled" v-slot:form-header="{ item }">
        {{ t(item.id ? 'edit_folder' : 'add_folder') }}
      </template>
      <template v-slot:form-items="{ item: folder, resetForm }">
        <FolderForm :reset-form="resetForm" :folder="folder" :disabled="folder.name === 'Trash'" />
      </template>
      <template v-slot:form-actions="{ submit, cancel, item, processing }">
        <MButton class="!mx-1" :loading="processing" @click="submit">
          {{ t(item.id ? 'update' : 'add') }}
        </MButton>
        <MButton variant="default" @click="cancel">
          {{ t('cancel') }}
        </MButton>
      </template>
      <template v-slot:list-items="{ items, edit, remove, replaceAllItems, replaceItem }">
        <div role="tree" class="flex flex-col hierarchy-explorer flex-1 min-w-0">
          <FolderItem
            :active="(value || {}).id === 0"
            :folder="{ id: 0, name: `${t('all_folder', {}, { plural: 2 })}` }"
            @click="setActiveFolder({ id: 0 })"
            @keydown="($event) => handleKeyDown($event, () => setActiveFolder({ id: 0 }))"
          />
          <SortableList
            class="sortable-list"
            :model-value="items"
            :disabled="disabled"
            tag="ul"
            filter=".sort-disabled"
            @update="handleBulkUpdate($event, replaceAllItems)"
          >
            <template #item="{ item }">
              <template v-if="item && !item.isTrash">
                <FolderItem
                  :hide-count="hideCount"
                  :disabled="disabled"
                  :active="(value || {}).id === item.id"
                  :folder="item"
                  @click="setActiveFolder(item)"
                  @keydown="($event) => handleKeyDown($event, () => setActiveFolder(item))"
                  @edit="edit(item)"
                  @remove="handleRemoveFolder(item, remove, replaceItem)"
                />
              </template>
              <span v-else class="sort-disabled" />
            </template>
          </SortableList>
          <FolderItem
            v-if="!disabled"
            :hide-count="hideCount"
            :active="(value || {}).id === (items.find((i) => i.isTrash) || {}).id"
            :folder="items.find((i) => i.isTrash)"
            @click="setActiveFolder(items.find((i) => i.isTrash))"
            @keydown="
              ($event) => handleKeyDown($event, () => setActiveFolder(items.find((i) => i.isTrash)))
            "
            @edit="edit(items.find((i) => i.isTrash))"
          />
        </div>
      </template>
      <template v-slot:pagination="{ loadMoreItems }">
        <MRow>
          <MCol class="text-right">
            <FlotoAnchorLink @click.prevent="loadMoreItems">
              {{ t('load_more') }}
            </FlotoAnchorLink>
          </MCol>
        </MRow>
      </template>
    </FlotoCrudContainer>
  </div>
</template>

<script setup>
// AIDEV-NOTE: Migrated from Vue 2 - 2025-09-10
// Converted to <script setup>, replaced Vuex authComputed with useAuthComputed,
// imports updated with .vue extensions, preserved API interactions and events.

import { ref } from 'vue'
import { SearchOutlined } from '@ant-design/icons-vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import { useRouter } from 'vue-router'

import SortableList from '@/components/sortable/sortable-list.vue'
import FolderItem from './folder-item.vue'
import FolderForm from './folder-form.vue'

import {
  searchFoldersApi,
  addFolderApi,
  updateFoldersApi,
  updateFolderApi,
  removeFolderApi,
} from './folder-api'
import constants from '@/constants'
import { keyEvents } from '@utils/keyevents'

defineOptions({ name: 'FolderSelector' })

const emit = defineEmits(['change', 'folders-loaded'])

const props = defineProps({
  value: { type: Object, default: undefined },
  disabled: { type: Boolean, default: false },
  hideCount: { type: Boolean, default: false },
})

const { t } = useI18n()
const { isPortalLogin } = useAuthComputed()
const router = useRouter()

// Refs
const folderListRef = ref(null)
const query = ref('')

// Constants / defaults
const moduleName = constants.KNOWLEDGE
const defaultFolder = {
  readPermission: 'public',
  techReadPermission: 'all_technician',
  writePermission: 'all_technician',
}

function handleRemoveFolder(item, removeFn, replaceFn) {
  return removeFn(item).then(() => {
    return searchFoldersApi(moduleName, {}, 1).then((data) => {
      const trashFolder = data.items.find((f) => f.isTrash)
      if (trashFolder) {
        replaceFn(trashFolder)
      }
    })
  })
}

function handleKeyDown($event, callback = () => {}) {
  if ($event instanceof KeyboardEvent && $event.key === keyEvents.ENTER) {
    $event.preventDefault()
    callback()
  }
}

function setActiveFolder(folder) {
  emit('change', folder)
}

function handleItemSubmitted(item) {
  if ((props.value || {}).id === item.id) {
    emit('change', item)
  }
}

function getFolders(limit, offset) {
  return searchFoldersApi(
    moduleName,
    { name: query.value, publicOnly: isPortalLogin.value },
    limit,
    offset
  ).then((data) => {
    emit('folders-loaded', data)
    return data
  })
}

function createFn(data) {
  const folderData = getPreparedFolderData(data)
  return addFolderApi(moduleName, folderData)
}

function updateFn(folder) {
  const folderData = getPreparedFolderData(folder)
  return updateFolderApi(moduleName, folderData).then((data) => {
    return data
  })
}

function removeFn({ id }) {
  return removeFolderApi(moduleName, id).then(() => {
    emit('change', null)
  })
}

function handleBulkUpdate(event, replaceAllItems) {
  replaceAllItems(event.items)
  const newData = event.items.map((i, index) => ({
    ...i,
    order: index + 1,
  }))
  const updatedIds = event.updatedItems.map(({ id }) => id)
  const updatedData = newData.filter((i) => updatedIds.indexOf(i.id) >= 0)
  updateFoldersApi(moduleName, updatedData).catch(() => {
    replaceAllItems(event.oldData)
  })
}

function editFolder(folder) {
  folderListRef.value?.editItem(folder)
}

function getPreparedFolderData(data) {
  const folderData = {
    ...data,
    writeUsers: data.writePermission === 'all_technician' ? [] : data.writeUsers,
    readPermissionTechnicianIds:
      data.techReadPermission === 'all_technician' ? [] : data.readPermissionTechnicianIds,
  }
  return folderData
}

defineExpose({ editFolder })
</script>

<style scoped></style>
