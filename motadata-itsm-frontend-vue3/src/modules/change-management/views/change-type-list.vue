<template>
  <AdminPage>
    <MRow :gutter="0" class="px-4 flex-1">
      <MCol class="flex flex-col" :size="6">
        <FlotoCrudContainer
          ref="crudContainer"
          :default-item="{ color: '#a5bad0' }"
          :per-page="10000"
          :scrollable="false"
          :fetch-fn="getChangeTypes"
          :update-fn="updateChangeType"
          :create-fn="addChangeType"
          :delete-fn="deleteChangeType"
        >
          <template #form="{ submit, defaultItem }">
            <AddForm
              :default-value="defaultItem"
              :use-color="true"
              type="change_type"
              :create-fn="addChangeType"
              :update-fn="updateChangeType"
              @submit="submit"
            >
              <template #heading>
                {{ t('add_change_type') }}
              </template>
              <template #trigger>
                <a ref="addChangeTypeRef" class="flex items-center mb-3">
                  <MIcon
                    id="add-change-type"
                    name="plus-circle"
                    size="lg"
                    class="mx-1"
                    role="button"
                    tabindex="0"
                    :aria-label="`${t('add_change_type')}`"
                    @keydown.enter.space.stop="() => addChangeTypeRef.click()"
                  ></MIcon>
                  {{ t('add_change_type') }}
                </a>
              </template>
            </AddForm>
          </template>
          <template #item="{ item, update, remove }">
            <SortableListItem disabled use-margin :use-seperator="false" use-bg>
              <Item
                :item="item"
                :use-color="true"
                hide-default-action
                type="change_type"
                @update="update"
                @remove="remove(item)"
              />
            </SortableListItem>
          </template>
        </FlotoCrudContainer>
      </MCol>
    </MRow>
  </AdminPage>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import SortableListItem from '@/components/sortable/sortable-list-item.vue'
import {
  getChangeTypesApi,
  createChangeTypeApi,
  removeChangeTypeApi,
  updateChangeTypeApi,
} from '../change-management-api'
import Item from '@/modules/organization/components/single-item.vue'
import AddForm from '@/modules/change-management/components/single-entry-form.vue'
import { useChangeTypeMethods } from '@/state/change-type/helpers'

defineOptions({ name: 'ChangeTypeList' })

const { t, tc } = useI18n()
const { fetchChangeTypes } = useChangeTypeMethods()

const crudContainer = ref(null)
const addChangeTypeRef = ref(null)

function getChangeTypes(pageSize, offset) {
  return getChangeTypesApi({}, pageSize, offset)
}

function deleteChangeType(item) {
  return removeChangeTypeApi(item).then((res) => {
    fetchChangeTypes({ force: true })
    return res
  })
}

function addChangeType(data) {
  return createChangeTypeApi(data).then((res) => {
    fetchChangeTypes({ force: true })
    return res
  })
}

function updateChangeType(data) {
  return updateChangeTypeApi(data).then((res) => {
    fetchChangeTypes({ force: true })
    return res
  })
}

function refresh() {
  crudContainer.value.refresh()
}
</script>
