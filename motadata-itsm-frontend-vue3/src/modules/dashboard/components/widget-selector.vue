<template>
  <FlotoCrudContainer
    ref="crudRef"
    :key="`${String(currentModule)}:${String(privacyFilter)}`"
    :fetch-fn="fetchWidgets"
    :create-fn="createWidget"
    :update-fn="updateWidget"
    :delete-fn="deleteWidget"
    :columns="tableColumns"
    :default-item="defaultWidget"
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
      <MRow :gutter="0">
        <MCol :size="9">
          <div class="flex items-center gap-2">
            <MInput
              id="search-box"
              v-model="searchTerm"
              class="search-box"
              :placeholder="t('search')"
              @enterKey="refreshList"
            >
              <template #prefix>
                <MIcon name="search" />
              </template>
            </MInput>
            <FlotoModuleSelector
              v-model="currentModule"
              show-all-option
              as-dropdown
              :available-modules="dashboardContext.availableModules"
            >
              <template #trigger="{ selectedItem, toggle }">
                <MButton
                  variant="neutral-lighter"
                  class="flex items-center pr-0"
                  :shadow="false"
                  @click="toggle"
                >
                  {{ selectedItem?.text || t('filter') }}
                  <MIcon name="filter" size="lg" />
                </MButton>
              </template>
            </FlotoModuleSelector>
            <PrivacyFilter v-model="privacyFilter" />
          </div>
        </MCol>
        <MCol :size="3">
          <div class="flex items-center justify-end h-full">
            <MButton id="create-widget-btn" @click="create">
              {{ __t('create_widget') }}
            </MButton>
          </div>
        </MCol>
      </MRow>
    </template>
    <template #form-header="{ item }">
      {{ __t(item.id ? 'update_widget' : 'create_widget') }}
    </template>
    <template #form-items="{ item: widget, resetForm }">
      <WidgetForm
        widget-type="widget"
        :value="widget"
        :reset-form="resetForm"
        :disabled="!widget.canEdit"
      />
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
                    name: `${__t('copy_of_name', { name: item.name })}`,
                  })
                "
              >
                <MIcon name="copy" />
              </MButton>
            </template>
            {{ t('duplicate') }}
          </MTooltip>
          <FlotoAnchorLink :aria-label="t('edit')" @click="edit">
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
            :class="{ invisible: !item.canDelete }"
            only-icon
            size="lg"
            :message="t('confirm_delete_item', { item: __tc('widget') })"
            @confirm="remove"
          />
        </span>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, inject, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license/helpers'
import { useDashboardApi } from '../composables/useDashboardApi'
import WidgetForm from './widget-form.vue'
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

const { t, tc, __t, __tc } = useI18n()
const { availableModules } = useLicenseComputed()
const dashboardContext = inject('dashboardContext')

const { getWidgetsApi, createWidgetApi, updateWidgetApi, deleteWidgetApi } = useDashboardApi()

const searchTerm = ref('')
const currentModule = ref('all')
const privacyFilter = ref(null)

const tableColumns = computed(() => [
  { name: t('name'), key: 'name', width: '400px', minWidth: '300px' },
  { name: t('type'), key: 'type', width: '200px', minWidth: '160px' },
  { name: t('description'), key: 'description', width: '600px', minWidth: '400px' },
  { name: t('action', 2), key: 'actions', width: '100px', minWidth: '100px' },
])

// Computed properties to determine available modules
const hasRequestModule = computed(() => {
  return (availableModules.value || []).indexOf(Constants.REQUEST) >= 0
})

const hasProjectModule = computed(() => {
  return (availableModules.value || []).indexOf(Constants.PROJECT) >= 0
})

// Default Widget should be computed to dynamically determine moduleName based on license
const defaultWidget = computed(() => ({
  canEdit: true,
  canDelete: true,
  qualifications: {
    groups: [],
    operators: [],
  },
  topType: 'none',
  top: 0,
  visulizationType: 'line',
  moduleName: hasRequestModule.value
    ? Constants.REQUEST
    : hasProjectModule.value
      ? Constants.PROJECT
      : Constants.ASSET,
}))

const fetchWidgets = (limit, offset) => {
  return getWidgetsApi(
    {
      name: searchTerm.value,
      moduleName: currentModule.value !== 'all' ? currentModule.value : null,
      privacyFilter:
        privacyFilter.value && privacyFilter.value !== 'all' ? privacyFilter.value : null,
    },
    limit,
    offset
  )
}

const createWidget = (data) => {
  return createWidgetApi(data).then((result) => {
    emit('item-updated', result)
    return result
  })
}

const updateWidget = (data) => {
  return updateWidgetApi(data).then((result) => {
    emit('item-updated', result)
    return result
  })
}

const deleteWidget = (data) => {
  return deleteWidgetApi(data)
}

const selectionChange = (items) => {
  // Filter out items that are already on the dashboard (matching Vue 2 behavior)
  const changedItems = items.filter((i) => props.defaultSelected.indexOf(i.id) === -1)
  emit('selection-change', changedItems)
}

const crudRef = ref(null)

// Lets the "Create Widget" tab drop straight into this selector's create form.
const startCreate = (overrides) =>
  crudRef.value?.showCreateForm({ ...defaultWidget.value, ...overrides })

defineExpose({ startCreate })
</script>
