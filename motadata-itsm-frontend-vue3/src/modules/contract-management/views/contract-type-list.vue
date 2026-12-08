<template>
  <AdminPage :remove-scroll="true">
    <FlotoCrudContainer
      as-table
      :fetch-fn="getContractTypes"
      :delete-fn="deleteContractType"
      :create-fn="createContractType"
      :update-fn="updateContractType"
      :columns="tableColumns"
    >
      <template #add-controls="{ create, refreshList }">
        <MRow class="mb-4 mx-2" :gutter="0">
          <MCol :size="6">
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
          </MCol>
          <MCol :size="6" class="m-align-button">
            <MButton id="create-contact-type-btn" variant="primary" @click="create">
              {{ t('create_contract_type') }}
            </MButton>
          </MCol>
        </MRow>
      </template>
      <template #form-header="{ item }">
        {{ t('value_contract', { value: t(item.id ? 'edit' : 'create') }) }}
        {{ tc('type') }}
      </template>
      <template #form-items="{ item }">
        <FlotoFormItem
          id="name-input"
          v-model="item.name"
          auto-focus
          :placeholder="tc('name')"
          rules="required|short_text"
          :label="tc('name')"
        />
        <FlotoFormItem
          id="description-input"
          v-model="item.description"
          type="textarea"
          :placeholder="tc('description')"
          :rows="6"
          rules="description"
          :label="tc('description')"
        />
      </template>
      <template #form-actions="{ submit, cancel, item, processing }">
        <MButton id="create-update-btn" :loading="processing" @click="submit">
          {{ t(item.id ? 'update' : 'create') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="cancel">
          {{ t('cancel') }}
        </MButton>
      </template>
      <template #name="{ item, edit }">
        <td class="resource-link">
          <FlotoAnchorLink v-if="item.canEdit" @click="edit">
            {{ item.name }}
          </FlotoAnchorLink>
          <span v-else>{{ item.name }}</span>
        </td>
      </template>
      <template #actions="{ item, remove, edit }">
        <td class="text-right">
          <div class="flex flex-1 justify-end">
            <MTooltip :class="{ invisible: !item.canEdit }">
              <template #trigger>
                <MButton
                  variant="transparent"
                  :shadow="false"
                  class="small-icon-button"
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
              :class="{ invisible: !item.canDelete }"
              :message="
                t('confirm_delete_item', {
                  item: t('contract_type'),
                })
              "
              @confirm="remove"
            />
          </div>
        </td>
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useContractTypeMethods } from '@/state/contract-type/helpers'
import {
  getContractTypesApi,
  deleteContractTypeApi,
  updateContractTypeApi,
  createContractTypeApi,
} from '../contract-management-api'

defineOptions({ name: 'ContractTypeList' })

const { t, tc } = useI18n()
const { fetchContractTypes } = useContractTypeMethods()

const tableColumns = [
  {
    name: `${t('name')}`,
    key: 'name',
  },
  {
    name: `${t('description')}`,
    key: 'description',
  },
  {
    name: `${tc('action', 2)}`,
    key: 'actions',
    resizable: false,
    width: '100px',
    align: 'right',
  },
]

const searchTerm = ref('')

function getContractTypes(limit, offset, sort) {
  return getContractTypesApi({ name: searchTerm.value }, limit, offset, sort)
}

function deleteContractType({ id }) {
  return deleteContractTypeApi(id).then((d) => {
    fetchContractTypes({ force: true })
    return d
  })
}

function updateContractType(data) {
  return updateContractTypeApi(data).then((d) => {
    fetchContractTypes({ force: true })
    return d
  })
}

function createContractType(data) {
  return createContractTypeApi(data).then((d) => {
    fetchContractTypes({ force: true })
    return d
  })
}
</script>
