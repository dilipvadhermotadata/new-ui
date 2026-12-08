<template>
  <div class="flex flex-col flex-1">
    <FlotoCrudContainer
      ref="list"
      as-table
      :scrollable="false"
      prepend-new-item
      :fetch-fn="getRegistryItems"
      :delete-fn="deleteRegistryItem"
      :create-fn="addRegistryItem"
      :update-fn="updateRegistryItem"
      :columns="tableColumns"
      :show-no-data="false"
      :per-page="10000"
    >
      <template v-slot:add-controls="{ create }">
        <MRow class="mb-4" :gutter="0">
          <MCol :size="6">
            <!-- search placeholder -->
          </MCol>
          <MCol :size="6" class="m-align-button">
            <MButton
              id="add-registry-item-btn"
              variant="default"
              :disabled="disabled"
              @click="create"
            >
              {{ t('add_registry_item') }}
            </MButton>
          </MCol>
        </MRow>
      </template>
      <template v-slot:form-header="{ item }">
        {{ t('value_registry_item', { value: t(item.id ? 'edit' : 'add') }) }}
      </template>
      <template v-slot:form-items="{ item: registryItem, resetForm }">
        <RegistryItemForm :form-data="registryItem" :reset-form="resetForm" :disabled="disabled" />
      </template>
      <template v-slot:form-actions="{ submit, cancel, item, processing }">
        <MButton
          id="add-update-btn"
          class="mx-1"
          :loading="processing"
          :disabled="disabled"
          @click="submit"
        >
          {{ t(item.id ? 'update' : 'add') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="cancel">
          {{ t('cancel') }}
        </MButton>
      </template>
      <template v-slot:itemAction="{ item }">
        <td class="text-ellipsis">
          {{
            (registryItemActionOptions().find((i) => i.key === item.itemAction) || {}).text || '---'
          }}
        </td>
      </template>
      <template v-slot:headerKey="{ item }">
        <td class="text-ellipsis">
          {{
            (registryItemHeaderKeyOptions().find((i) => i.key === item.headerKey) || {}).text ||
            '---'
          }}
        </td>
      </template>
      <template v-slot:dataType="{ item }">
        <td class="text-ellipsis">
          {{
            (registryItemDataTypeOptions().find((i) => i.key === item.dataType) || {}).text || '---'
          }}
        </td>
      </template>
      <template v-slot:subKey="{ item }">
        <td class="text-ellipsis">
          {{ item.subKey || '---' }}
        </td>
      </template>
      <template v-slot:valueName="{ item }">
        <td class="text-ellipsis">
          {{ item.valueName || '---' }}
        </td>
      </template>
      <template v-slot:valueData="{ item }">
        <td class="text-ellipsis">
          {{ item.valueData || '---' }}
        </td>
      </template>
      <template v-slot:actions="{ item, remove, edit }">
        <td class="text-ellipsis">
          <div class="flex flex-1">
            <MTooltip>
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
              only-icon
              size="lg"
              :class="{ invisible: disabled }"
              :message="t('confirm_delete_item', { item: tc('registry_item') })"
              @confirm="remove"
            />
          </div>
        </td>
      </template>
    </FlotoCrudContainer>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@utils/id'
import RegistryItemForm from './registry-item-form.vue'
import {
  registryItemActionOptions,
  registryItemHeaderKeyOptions,
  registryItemDataTypeOptions,
} from '../../helpers/option-map'

defineOptions({ name: 'RegistryItemList' })

const props = defineProps({
  modelValue: {
    type: Array,
    default() {
      return []
    },
  },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const list = ref(null)

const tableColumns = [
  { name: t('operation'), key: 'itemAction' },
  { name: t('header_key'), key: 'headerKey' },
  { name: t('sub_key'), key: 'subKey' },
  { name: t('data_type'), key: 'dataType' },
  { name: t('value_name'), key: 'valueName' },
  { name: t('value_data'), key: 'valueData' },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '120px',
  },
]

function getRegistryItems() {
  return Promise.resolve({
    items: props.modelValue || [],
  })
}

function deleteRegistryItem(item) {
  const items = props.modelValue.filter((v) => v.id !== item.id)
  emit('update:modelValue', items)
  return Promise.resolve({
    ...item,
  }).then(() => {
    refresh()
  })
}

function updateRegistryItem(data) {
  const index = props.modelValue.map((i) => i.id).indexOf(data.id)
  const items = [...props.modelValue.slice(0, index), data, ...props.modelValue.slice(index + 1)]
  emit('update:modelValue', items)
  return Promise.resolve(data)
}

function addRegistryItem(data) {
  const item = { ...data, id: generateId() }
  const items = [...props.modelValue, item]
  emit('update:modelValue', items)
  return Promise.resolve(item)
}

function refresh() {
  list.value.refresh()
}
</script>
