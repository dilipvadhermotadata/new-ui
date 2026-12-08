<template>
  <AdminPage remove-scroll>
    <FlotoCrudContainer
      as-table
      :fetch-fn="getGlCodes"
      :delete-fn="deleteGlCode"
      :create-fn="createGlCode"
      :update-fn="updateGlCode"
      :columns="tableColumns"
    >
      <template #add-controls="{ create, refreshList }">
        <MRow class="mb-4 px-4" :gutter="0">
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
            <MButton id="create-gl-code" variant="primary" @click="create">
              {{ t('create_gl_code') }}
            </MButton>
          </MCol>
        </MRow>
      </template>
      <template #form-header="{ item }">
        {{ t('value_gl_code', { value: t(item.id ? 'edit' : 'create') }) }}
      </template>
      <template #form-items="{ item }">
        <FlotoFormItem
          id="gl-code-input"
          v-model="item.glCode"
          auto-focus
          :placeholder="tc('gl_code')"
          rules="required|short_text"
          :label="tc('gl_code')"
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
      <template #glCode="{ item, edit }">
        <td class="resource-link">
          <FlotoAnchorLink v-if="item.canEdit" @click="edit">
            {{ item.glCode }}
          </FlotoAnchorLink>
          <span v-else>{{ item.glCode }}</span>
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
              {{ tc('edit') }}
            </MTooltip>
            <FlotoDeleteBtn
              only-icon
              size="lg"
              :class="{ invisible: !item.canDelete }"
              :message="
                t('confirm_delete_item', {
                  item: tc('gl_code'),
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
import {
  getGlCodesApi,
  deleteGlCodeApi,
  updateGlCodeApi,
  createGlCodeApi,
} from '../api/gl-code-api'

defineOptions({ name: 'GlCodeList' })

const { t, tc } = useI18n()

const searchTerm = ref('')

const tableColumns = [
  {
    name: tc('gl_code'),
    key: 'glCode',
  },
  {
    name: t('description'),
    key: 'description',
  },
  {
    name: tc('action', 2),
    key: 'actions',
    resizable: false,
    width: '100px',
    align: 'right',
  },
]

function getGlCodes(limit, offset, sort) {
  return getGlCodesApi({ glCode: searchTerm.value }, limit, offset, sort)
}

function deleteGlCode({ id }) {
  return deleteGlCodeApi(id)
}

function updateGlCode(data) {
  return updateGlCodeApi(data)
}

function createGlCode(data) {
  return createGlCodeApi(data)
}
</script>
