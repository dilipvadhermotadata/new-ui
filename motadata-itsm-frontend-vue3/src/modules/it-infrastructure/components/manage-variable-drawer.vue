<template>
  <a @click="triggerDrawer">
    <slot name="trigger">
      <a variant="default">
        <MButton id="manage-variable-btn" variant="default">
          {{ t('manage_variable') }}
        </MButton>
      </a>
    </slot>
    <FlotoDrawer :open="isDrawerOpen" class="flex" @hide="handleHide">
      <template v-slot:title>
        {{ tc('manage_variable') }}
      </template>
      <template v-slot:trigger>
        <span />
      </template>
      <FlotoCrudContainer
        ref="listRef"
        as-table
        prepend-new-item
        :fetch-fn="fetchFn"
        :create-fn="createVariable"
        :update-fn="updateVariable"
        :delete-fn="deleteVariable"
        :columns="tableColumns"
      >
        <template v-slot:add-controls="{ create }">
          <MRow class="mb-2" :gutter="0">
            <MCol :size="12" class="m-align-button">
              <MButton
                id="create-manage-variable-btn"
                class="mr-2"
                variant="primary"
                @click="create"
              >
                {{ t('create') }}
              </MButton>
            </MCol>
          </MRow>
        </template>
        <template v-slot:form-header="{ item }">
          {{
            item.id
              ? t('edit_module', {
                  module: tc('variable'),
                })
              : t('create_module', {
                  module: tc('variable'),
                })
          }}
        </template>
        <template v-slot:form-items="{ item: variable, resetForm }">
          <VariableForm :form-data="variable" :reset-form="resetForm" />
        </template>
        <template v-slot:form-actions="{ submit, cancel, item, processing }">
          <MButton id="update-save-btn" :loading="processing" @click="submit">
            {{ t(item.id ? 'update' : 'save') }}
          </MButton>
          <MButton id="cancel-btn" variant="default" @click="cancel">
            {{ t('cancel') }}
          </MButton>
        </template>
        <template v-slot:propKey="{ item }">
          <td class="text-ellipsis">
            {{ item.propKey || '---' }}
          </td>
        </template>
        <template v-slot:variable="{ item }">
          <td class="text-ellipsis">
            {{ item.variable || '---' }}
          </td>
        </template>
        <template v-slot:actions="{ item, remove, edit }">
          <td class="text-ellipsis">
            <MTooltip>
              <template v-slot:trigger>
                <MIcon name="pencil" class="cursor-pointer text-primary" @click="edit" />
              </template>
              {{ t('edit') }}
            </MTooltip>
            <FlotoDeleteBtn
              v-if="item.canDelete"
              class="mx-1"
              :message="t('confirm_delete_item', { item: tc('variable') })"
              @confirm="remove"
            />
          </td>
        </template>
      </FlotoCrudContainer>
      <template v-slot:actions="{ hide }">
        <MButton variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </a>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  getVariableApi,
  createVariableApi,
  updateVariableApi,
  deleteVariableApi,
} from '@/modules/it-infrastructure/api/ai-bot-api'
import VariableForm from './variable-form.vue'

defineOptions({ name: 'ManageVariableDrawer' })

const { t, tc } = useI18n()

const listRef = ref(null)
const isDrawerOpen = ref(false)

const tableColumns = [
  { name: tc('key'), key: 'propKey' },
  {
    name: tc('value'),
    key: 'variable',
  },
  {
    name: tc('variable_name'),
    key: 'variableName',
  },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '100px',
  },
]

function triggerDrawer() {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 100)
}

function fetchFn(limit, offset) {
  return getVariableApi(limit, offset).then((data) => {
    return data
  })
}

function createVariable(data) {
  return createVariableApi(data)
}

function updateVariable(data) {
  return updateVariableApi(data)
}

function deleteVariable({ id }) {
  return deleteVariableApi(id)
}

function handleHide() {
  setTimeout(() => {
    isDrawerOpen.value = false
  }, 400)
}
</script>
