<template>
  <div class="flex flex-1 flex-col">
    <slot name="trigger">
      <MRow class="flex justify-between items-center pt-2 pb-2">
        <MCol class="flex items-center">
          <MInput
            v-model="selectedApplicationSearchTerm"
            class="search-box"
            :placeholder="tc('search')"
          >
            <template v-slot:prefix>
              <MIcon name="search" />
            </template>
          </MInput>
        </MCol>
        <MCol class="flex items-center justify-end">
          <MButton shape="circle" @click="isAddDrawerOpen = true">
            <MIcon name="plus" size="md" />
          </MButton>
        </MCol>
      </MRow>
    </slot>

    <FlotoCrudContainer
      ref="selectedApplicationListRef"
      :fetch-fn="fetchSelectedThirdPartyApplications"
      :delete-fn="handleDelete"
      :columns="getColumns(true)"
      :show-no-data="false"
      :scrollable="false"
      :use-padding="false"
      selectable
      as-table
    >
      <template v-slot:bulk-actions="{ selectedItemIds, selectedItemFullDetails, refreshList }">
        <BulkActions
          :selected-item-ids="selectedItemIds"
          :refresh-list="refreshList"
          :bulk-delete-fn="() => handleBulkDelete(selectedItemFullDetails)"
        />
      </template>
      <template v-slot:actions="{ remove }">
        <td>
          <span class="flex items-center">
            <FlotoDeleteBtn
              only-icon
              size="lg"
              :message="t('confirm_delete_item', { item: tc('application') })"
              @confirm="remove"
            />
          </span>
        </td>
      </template>
    </FlotoCrudContainer>

    <FlotoDrawer width="45%" class="flex" :open="isAddDrawerOpen" @hide="hideDrawer">
      <template v-slot:title>{{ tc('third_party_patch_application') }}</template>
      <template v-slot:trigger><span /></template>
      <MInput v-model="applicationSearchTerm" :placeholder="tc('search')" class="mb-4">
        <template v-slot:prefix><MIcon name="search" /></template>
      </MInput>
      <div class="flex flex-col flex-1 overflow-y-auto">
        <FlotoCrudContainer
          ref="addAppsCrudRef"
          class="flex-1"
          :fetch-fn="fetchThirdPartyApplications"
          :scrollable="true"
          :show-no-data="true"
          :use-padding="false"
          :columns="getColumns(false)"
          :selectable="true"
          as-table
          @selection-change="handleSelectionChange"
        />
      </div>
      <template v-slot:actions="{ hide }">
        <MButton
          id="add-btn"
          :disabled="selectedItems.length === 0"
          variant="primary"
          @click="handleAddSelectedItems"
        >
          {{ tc('add') }} ({{ selectedItems.length }})
          {{ tc('application', selectedItems.length > 1 ? 2 : undefined) }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">{{ tc('cancel') }}</MButton>
      </template>
    </FlotoDrawer>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getThirdPartyApplicationsApi } from '@modules/patch-management/patch-management-api'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
} from '@data/qualification'
import CloneDeep from 'lodash/cloneDeep'
import BulkActions from './bulk-actions.vue'

defineOptions({ name: 'ThirdPartyApplicationComponent' })

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
})
const emit = defineEmits(['update:modelValue', 'change'])
const { t, tc } = useI18n()

const searchCriteria = buildFlatQualificationStructure([])
const selectedItems = ref([])
const isAddDrawerOpen = ref(false)
const applicationSearchTerm = ref('')
const selectedApplicationSearchTerm = ref('')
const selectedApplicationListRef = ref(null)
const addAppsCrudRef = ref(null)

const thirdPartyColumns = [
  { name: tc('application'), key: 'name' },
  { name: tc('action', 2), key: 'actions', width: '80px' },
]

watch(
  () => props.modelValue,
  (newValue) => {
    selectedItems.value = []
    refresh()
  },
  { immediate: true }
)

watch(selectedApplicationSearchTerm, () => {
  if (selectedApplicationListRef.value) {
    selectedApplicationListRef.value.refresh()
  }
})

watch(applicationSearchTerm, () => {
  if (addAppsCrudRef.value) {
    addAppsCrudRef.value.refresh()
  }
})

function fetchSelectedThirdPartyApplications(limit, offset) {
  const criterias = CloneDeep(searchCriteria)
  const q = buildRelationalQualificationStructure(
    'uuid',
    'in',
    props.modelValue || [],
    'listString',
    'db'
  )
  criterias.quals.push(q)
  if (selectedApplicationSearchTerm.value && selectedApplicationSearchTerm.value.trim()) {
    const q2 = buildRelationalQualificationStructure(
      'name',
      'contains',
      selectedApplicationSearchTerm.value.trim(),
      'string',
      'db'
    )
    criterias.quals.push(q2)
  }
  return getThirdPartyApplicationsApi(criterias, limit, offset)
}

function fetchThirdPartyApplications(limit, offset) {
  const criterias = CloneDeep(searchCriteria)
  if ((props.modelValue || []).length) {
    const q = buildRelationalQualificationStructure(
      'uuid',
      'not_in',
      props.modelValue || [],
      'listString',
      'db'
    )
    criterias.quals.push(q)
  }
  if (applicationSearchTerm.value && applicationSearchTerm.value.trim()) {
    const q = buildRelationalQualificationStructure(
      'name',
      'contains',
      applicationSearchTerm.value.trim(),
      'string',
      'db'
    )
    criterias.quals.push(q)
  }
  return getThirdPartyApplicationsApi(criterias, limit, offset)
}

function getColumns(withActions) {
  return withActions ? thirdPartyColumns : thirdPartyColumns.filter((col) => col.key !== 'actions')
}

function handleSelectionChange(items) {
  selectedItems.value = items
}

function handleDelete(item) {
  const updatedValue = props.modelValue.filter((uuid) => uuid !== item.uuid)
  emit('change', updatedValue)
}

function hideDrawer() {
  isAddDrawerOpen.value = false
  selectedItems.value = []
  applicationSearchTerm.value = ''
}

function refresh() {
  if (selectedApplicationListRef.value) {
    selectedApplicationListRef.value.refresh()
  }
}

function handleAddSelectedItems() {
  const currentValue = Array.isArray(props.modelValue) ? props.modelValue : []
  const newIds = selectedItems.value.map((item) => item.uuid)
  const updatedValue = [...new Set([...currentValue, ...newIds])]
  emit('change', updatedValue)
  hideDrawer()
}

function handleBulkDelete(selectedFullDetails) {
  const uuidsToDelete = selectedFullDetails.map((item) => item.uuid)
  emit(
    'change',
    props.modelValue.filter((uuid) => !uuidsToDelete.includes(uuid))
  )
  return Promise.resolve()
}
</script>
