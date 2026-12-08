<template>
  <AdminPage remove-scroll>
    <FlotoCrudContainer
      as-table
      descending-sorting
      prepend-new-item
      immediate
      :scrollable="parentModule ? false : true"
      :fetch-fn="getFormRules"
      :delete-fn="deleteFormRule"
      :create-fn="createFormRule"
      :update-fn="updateFormRule"
      :columns="tableColumns"
      :use-padding="false"
      :default-item="defaultItem"
      form-width="65%"
    >
      <template v-slot:add-controls="{ create, refreshList }">
        <MRow :gutter="0" class="!flex !items-stretch mb-2">
          <MCol :size="6" class="!flex !items-stretch">
            <MInput
              id="searchbox"
              :model-value="searchTerm"
              @update:model-value="(value) => (searchTerm = value)"
              class="search-box"
              :placeholder="t('search')"
              @enterKey="refreshList"
            >
              <template v-slot:prefix>
                <MIcon name="search" />
              </template>
            </MInput>
          </MCol>
          <MCol :size="6" class="m-align-button !h-auto">
            <MButton class="!h-full" variant="primary" @click="create">
              {{ t('create_custom_script') }}
            </MButton>
          </MCol>
        </MRow>
      </template>
      <template v-slot:form-header="{ item }">
        {{ t('value_custom_script', { value: t(item.id ? 'edit' : 'create') }) }}
      </template>
      <template v-slot:form-items="{ item: rule, resetForm }">
        <CustomScriptForm :form-data="rule" :reset-form="resetForm" />
      </template>
      <template v-slot:form-actions="{ submit, cancel, item, processing }">
        <MButton id="create-update-btn" :loading="processing" @click="submit">
          {{ t(item.id ? 'update' : 'create') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="cancel">
          {{ t('cancel') }}
        </MButton>
      </template>
      <template v-slot:name="{ item, edit }">
        <td class="resource-link cursor-pointer" @click="edit">
          {{ item.name }}
        </td>
      </template>
      <template v-slot:createdAt="{ item }">
        <MTooltip placement="topLeft">
          <template v-slot:trigger>
            <td class="text-ellipsis">
              {{ formatDateTimeValue(item.createdAt) }}
            </td>
          </template>
          {{ formatDateTimeValue(item.createdAt) }}
        </MTooltip>
      </template>
      <template v-slot:actions="{ edit, remove }">
        <td>
          <span class="flex items-center">
            <MTooltip>
              <template v-slot:trigger>
                <MButton
                  variant="transparent"
                  :shadow="false"
                  class="small-icon-button cursor-pointer"
                  @click="edit"
                >
                  <MIcon name="pencil" size="lg" />
                </MButton>
              </template>
              {{ t('edit') }}
            </MTooltip>
            <FlotoDeleteBtn
              only-icon
              size="lg"
              :message="t('confirm_delete_item', { item: tc('custom_script') })"
              @confirm="remove"
            />
          </span>
        </td>
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import {
  deleteCustomScriptApi,
  searchCustomScriptApi,
  createCustomScriptApi,
  updateCustomScriptApi,
} from '../../form/custom-script-api'
import CustomScriptForm from '../components/custom-script-from.vue'
import Moment from 'moment'

defineOptions({ name: 'CustomScriptList' })

const formatDateTime = (date) => {
  return Moment(date).format('YYYY-MM-DD HH:mm:ss')
}

const props = defineProps({
  parentModule: { type: String, default: undefined },
  parentResourceId: { type: Number, default: undefined },
  addRoute: { type: Object, default: undefined },
})

// Composables
const { t, tc } = useI18n()

const searchTerm = ref('')
const defaultItem = {}

const formatDateTimeValue = (value) => {
  return datetime(value)
}

const tableColumns = computed(() => [
  { name: `${tc('name')}`, key: 'name' },
  {
    name: `${tc('description')}`,
    key: 'description',
  },
  {
    name: `${tc('created_time')}`,
    key: 'createdAt',
    width: '250px',
  },
  {
    name: `${tc('action', 2)}`,
    key: 'actions',
    width: '120px',
  },
])

const getFormRules = (limit, offset) => {
  return searchCustomScriptApi({ name: searchTerm.value }, limit, offset)
}

const deleteFormRule = (item) => {
  return deleteCustomScriptApi(item.id)
}

const createFormRule = (data) => {
  return createCustomScriptApi(data)
}

const updateFormRule = (data) => {
  return updateCustomScriptApi(data)
}
</script>
