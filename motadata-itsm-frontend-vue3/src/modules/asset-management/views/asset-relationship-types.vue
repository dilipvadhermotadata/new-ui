<template>
  <AdminPage remove-scroll>
    <FlotoCrudContainer
      :columns="columns"
      as-table
      :fetch-fn="getAssetRelationshipTypes"
      :update-fn="updateAssetRelationshipType"
      :create-fn="createAssetRelationType"
      :delete-fn="deleteAssetRelationType"
    >
      <template v-slot:add-controls="{ create, refreshList }">
        <MRow class="mb-4 px-4" :gutter="0">
          <MCol :size="6">
            <MInput
              v-model="searchTerm"
              class="search-box"
              :placeholder="t('search')"
              @enterKey="refreshList"
            >
              <template v-slot:prefix>
                <MIcon name="search" />
              </template>
            </MInput>
          </MCol>
          <MCol :size="6" class="m-align-button">
            <MButton variant="primary" @click="create">
              {{ t('add_relationship_type') }}
            </MButton>
          </MCol>
        </MRow>
      </template>
      <template v-slot:form-header="{ item }">
        {{ t('value_relationship_type', { value: t(item.id ? 'edit' : 'add') }) }}
      </template>
      <template v-slot:form-items="{ item }">
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              id="direct-name-input"
              v-model="item.directName"
              auto-focus
              :placeholder="tc('direct_relationship_name')"
              rules="required|short_text"
              :label="tc('direct_relationship_name')"
            />
          </MCol>
          <MCol :size="6">
            <FlotoFormItem
              id="inverse-name-input"
              v-model="item.inverseName"
              :placeholder="tc('inverse_relationship_name')"
              rules="required|short_text"
              :label="tc('inverse_relationship_name')"
            />
          </MCol>
        </MRow>
        <FlotoFormItem
          id="description-input"
          v-model="item.description"
          type="textarea"
          :placeholder="t('description')"
          :rows="6"
          rules="description"
          :label="t('description')"
        />
      </template>
      <template v-slot:form-actions="{ submit, cancel, item, processing }">
        <MButton id="update-add-btn" :loading="processing" @click="submit">
          {{ t(item.id ? 'update' : 'add') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="cancel">
          {{ t('cancel') }}
        </MButton>
      </template>

      <template v-slot:id="{ item, edit }">
        <td class="resource-link">
          <FlotoAnchorLink @click="edit">
            {{ item.id }}
          </FlotoAnchorLink>
        </td>
      </template>

      <template v-slot:action="{ item, edit, remove }">
        <td class="text-right">
          <span class="flex items-center">
            <MTooltip :class="{ invisible: !item.canEdit }">
              <template v-slot:trigger>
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
              size="lg"
              only-icon
              :class="{ invisible: !item.canDelete }"
              :message="
                t('confirm_remove_item', {
                  item: tc('relationship_type'),
                })
              "
              @confirm="remove"
            />
          </span>
        </td>
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  getRelationshipTypesApi,
  createRelationshipTypeApi,
  updateRelationshipTypeApi,
  deleteRelationshipTypeApi,
} from '../api/asset-relationship-type-api'

defineOptions({ name: 'AssetRelationshipTypes' })

const { t, tc } = useI18n()

const columns = [
  { key: 'id', name: tc('id'), width: '150px' },
  { key: 'directName', name: tc('direct_relationship_name') },
  { key: 'inverseName', name: tc('inverse_relationship_name') },
  { key: 'description', name: tc('description') },
  {
    key: 'action',
    name: tc('action'),
    width: '150px',
  },
]

const searchTerm = ref('')

function getAssetRelationshipTypes(...args) {
  return getRelationshipTypesApi(searchTerm.value, ...args)
}

function updateAssetRelationshipType(data) {
  return updateRelationshipTypeApi(data)
}

function createAssetRelationType(data) {
  return createRelationshipTypeApi(data)
}

function deleteAssetRelationType(data) {
  return deleteRelationshipTypeApi(data.id)
}
</script>
