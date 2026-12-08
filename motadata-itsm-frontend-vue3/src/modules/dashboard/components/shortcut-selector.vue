<template>
  <FlotoCrudContainer
    ref="crudRef"
    :fetch-fn="fetchShortcuts"
    :create-fn="createShortcut"
    :update-fn="updateShortcut"
    :delete-fn="deleteShortcut"
    :columns="tableColumns"
    :default-item="defaultShortcut"
    :default-selected="defaultSelected"
    selected-disabled
    prepend-new-item
    form-width="55%"
    selectable
    as-table
    scrollable
    @selection-change="selectionChange"
  >
    <template #add-controls="{ refreshList, create }">
      <MRow :gutter="0" class="my-2">
        <MCol :size="9" class="flex! items-center!">
          <MInput
            id="search-box"
            v-model="searchTerm"
            class="search-box mt-1 mr-1"
            :placeholder="t('search')"
            @enterKey="refreshList"
          >
            <template #prefix>
              <MIcon name="search" />
            </template>
          </MInput>
          <PrivacyFilter v-model="privacyFilter" @change="refreshList" />
        </MCol>
        <MCol :size="3" class="text-right">
          <MButton id="create-shortcut-btn" @click="create">
            {{ t('create_shortcut') }}
          </MButton>
        </MCol>
      </MRow>
    </template>
    <template #form-header="{ item }">
      {{ t(item.id ? 'update_shortcut' : 'create_shortcut') }}
    </template>
    <template #form-items="{ item: shortcut, resetForm }">
      <ShortcutForm :value="shortcut" :reset-form="resetForm" :disabled="!shortcut.canEdit" />
    </template>
    <template #form-actions="{ submit, cancel, processing, item }">
      <MButton id="create-update-btn" :loading="processing" @click="submit">
        {{ t(item.id ? 'update' : 'create') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="cancel">
        {{ t('cancel') }}
      </MButton>
    </template>
    <template #type="{ item }">
      <td class="text-ellipsis">
        {{ t(item.moduleName) }}
      </td>
    </template>
    <template #actions="{ item, remove, edit, create }">
      <td align="right">
        <span class="flex items-center">
          <MTooltip>
            <template #trigger>
              <MButton
                variant="transparent"
                :shadow="false"
                class="small-icon-button"
                @click="
                  create({
                    ...item,
                    id: undefined,
                    canEdit: true,
                    canDelete: true,
                    name: `${t('copy_of_name', { name: item.name })}`,
                  })
                "
              >
                <MIcon name="copy" />
              </MButton>
            </template>
            {{ t('duplicate') }}
          </MTooltip>
          <FlotoAnchorLink
            :aria-label="t('edit')"
            :class="{ invisible: !item.canEdit }"
            @click="edit"
          >
            <MTooltip>
              <template #trigger>
                <MButton variant="transparent" :shadow="false" class="small-icon-button">
                  <MIcon name="pencil" />
                </MButton>
              </template>
              {{ t('edit') }}
            </MTooltip>
          </FlotoAnchorLink>
          <FlotoDeleteBtn
            only-icon
            size="lg"
            :class="{ invisible: !item.canDelete }"
            :message="t('confirm_delete_item', { item: t('shortcut') })"
            @confirm="remove"
          />
        </span>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, inject, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license/helpers'
import { useDashboardApi } from '../composables/useDashboardApi'
import ShortcutForm from './shortcut-form.vue'
import PrivacyFilter from './privacy-filter.vue'
import Constants from '@/constants'

const props = defineProps({
  defaultSelected: {
    type: Array,
    default() {
      return []
    },
  },
})

const emit = defineEmits(['selection-change', 'item-updated'])

const { t } = useI18n()
const { availableModules } = useLicenseComputed()
const dashboardContext = inject('dashboardContext')

const { getShortcutsApi, createShortcutApi, updateShortcutApi, deleteShortcutApi } =
  useDashboardApi()

const searchTerm = ref('')
const privacyFilter = ref('all')

const tableColumns = computed(() => [
  { name: t('name'), key: 'name', width: '40%', minWidth: '40%' },
  { name: t('type'), key: 'type', width: '20%', minWidth: '20%' },
  { name: t('description'), key: 'description', width: '30%', minWidth: '30%' },
  {
    name: t('action', 2),
    key: 'actions',
    width: '100px',
    minWidth: '100px',
  },
])

// Computed properties to determine available modules
const hasRequestModule = computed(() => {
  return (availableModules.value || []).indexOf(Constants.REQUEST) >= 0
})

const hasProjectModule = computed(() => {
  return (availableModules.value || []).indexOf(Constants.PROJECT) >= 0
})

// Default Shortcut should be computed to dynamically determine moduleName based on license
const defaultShortcut = computed(() => ({
  canEdit: true,
  canDelete: true,
  enableCustomQuery: true,
  moduleName: hasRequestModule.value
    ? Constants.REQUEST
    : hasProjectModule.value
      ? Constants.PROJECT
      : Constants.ASSET,
}))

const fetchShortcuts = (limit, offset) => {
  return getShortcutsApi(
    {
      name: searchTerm.value,
      privacyFilter: privacyFilter.value !== 'all' ? privacyFilter.value : null,
    },
    limit,
    offset
  )
}

const createShortcut = (data) => {
  return createShortcutApi(data).then((result) => {
    emit('item-updated', result)
    return result
  })
}

const updateShortcut = (data) => {
  return updateShortcutApi(data).then((result) => {
    emit('item-updated', result)
    return result
  })
}

const deleteShortcut = (data) => {
  return deleteShortcutApi(data)
}

const selectionChange = (items) => {
  // Filter out items that are already on the dashboard (matching Vue 2 behavior)
  const changedItems = items.filter((i) => props.defaultSelected.indexOf(i.id) === -1)
  emit('selection-change', changedItems)
}

const crudRef = ref(null)

// Lets the "Create Widget" tab drop straight into this selector's create form.
const startCreate = (overrides) =>
  crudRef.value?.showCreateForm({ ...defaultShortcut.value, ...overrides })

defineExpose({ startCreate })
</script>
