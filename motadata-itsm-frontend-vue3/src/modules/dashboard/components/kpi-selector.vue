<template>
  <FlotoCrudContainer
    ref="crudRef"
    :key="`${String(currentModule)}:${String(privacyFilter)}`"
    :fetch-fn="fetchKpis"
    :create-fn="createKpi"
    :update-fn="updateKpi"
    :delete-fn="deleteKpi"
    :columns="tableColumns"
    :default-item="defaultKpi"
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
        <MCol :size="9" class="!flex !items-center">
          <MInput
            id="search-box"
            v-model="searchTerm"
            class="search-box mr-1 mt-1"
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
            @update:model-value="refreshList"
          >
            <template #trigger="{ selectedItem, toggle }">
              <MButton
                variant="neutral-lighter"
                class="mx-1 flex items-center pr-0"
                :shadow="false"
                @click="toggle"
              >
                {{ selectedItem.text }}
                <MIcon name="filter" size="lg" />
              </MButton>
            </template>
          </FlotoModuleSelector>
          <PrivacyFilter v-model="privacyFilter" @change="refreshList" />
        </MCol>
        <MCol :size="3" class="text-right">
          <MButton id="create-kpi-btn" @click="create">
            {{ __t('create_kpi') }}
          </MButton>
        </MCol>
      </MRow>
    </template>
    <template #form-header="{ item }">
      {{ __t(item.id ? 'update_kpi' : 'create_kpi') }}
    </template>
    <template #form-items="{ item: kpi, resetForm }">
      <WidgetForm widget-type="kpi" :value="kpi" :reset-form="resetForm" :disabled="!kpi.canEdit" />
    </template>
    <template #form-actions="{ submit, cancel, processing, item }">
      <MButton id="create-update-btm" :loading="processing" @click="submit">
        {{ t(item.id ? 'update' : 'create') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="cancel">
        {{ t('cancel') }}
      </MButton>
    </template>
    <template #type="{ item }">
      <td class="text-ellipsis">{{ t(item.moduleName) }}</td>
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
            only-icon
            size="lg"
            :class="{ invisible: !item.canDelete }"
            :message="t('confirm_delete_item', { item: __tc('kpi') })"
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

const { getKpisApi, createKpiApi, updateKpiApi, deleteKpiApi } = useDashboardApi()

const searchTerm = ref('')
const currentModule = ref('all')
const privacyFilter = ref('all')

const tableColumns = [
  { name: t('name'), key: 'name' },
  { name: t('type'), key: 'type' },
  { name: t('description'), key: 'description' },
  { name: t('action', 2), key: 'actions', width: '100px', align: 'left' },
]

// Computed properties to determine available modules
const hasRequestModule = computed(() => {
  return (availableModules.value || []).indexOf(Constants.REQUEST) >= 0
})

const hasProjectModule = computed(() => {
  return (availableModules.value || []).indexOf(Constants.PROJECT) >= 0
})

// Default KPI should be computed to dynamically determine moduleName based on license
const defaultKpi = computed(() => ({
  canEdit: true,
  qualifications: {
    groups: [],
    operators: [],
  },
  moduleName: hasRequestModule.value
    ? Constants.REQUEST
    : hasProjectModule.value
      ? Constants.PROJECT
      : Constants.ASSET,
}))

const fetchKpis = (limit, offset) => {
  return getKpisApi(
    {
      name: searchTerm.value,
      privacyFilter: privacyFilter.value === 'all' ? 0 : privacyFilter.value,
      moduleName: currentModule.value === 'all' ? 0 : currentModule.value,
    },
    limit,
    offset
  )
}

const createKpi = (data) => {
  return createKpiApi(data)
}

const updateKpi = (data) => {
  return updateKpiApi(data).then((response) => {
    emit('item-updated', response)
    return response
  })
}

const deleteKpi = ({ id }) => {
  return deleteKpiApi({ id })
}

const selectionChange = (items) => {
  // Filter out items that are already on the dashboard (matching Vue 2 behavior)
  const changedItems = items.filter((i) => props.defaultSelected.indexOf(i.id) === -1)
  emit('selection-change', changedItems)
}

const crudRef = ref(null)

// Lets the "Create Widget" tab drop straight into this selector's create form.
const startCreate = (overrides) =>
  crudRef.value?.showCreateForm({ ...defaultKpi.value, ...overrides })

defineExpose({ startCreate })
</script>
