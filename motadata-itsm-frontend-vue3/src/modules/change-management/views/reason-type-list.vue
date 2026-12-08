<template>
  <AdminPage>
    <MRow :gutter="0" class="px-4 flex-1">
      <MCol class="flex flex-col" :size="6">
        <FlotoCrudContainer
          ref="crudContainer"
          :default-item="{ color: '#a5bad0' }"
          :per-page="10000"
          :scrollable="false"
          :fetch-fn="getReasonTypes"
          :update-fn="updateReasonType"
          :create-fn="addReasonType"
          :delete-fn="deleteReasonType"
        >
          <template #form="{ submit, defaultItem }">
            <AddForm
              :default-value="defaultItem"
              :use-color="true"
              type="change_reason"
              :create-fn="addReasonType"
              :update-fn="updateReasonType"
              @submit="submit"
            >
              <template #heading>
                {{ t('add_change_reason') }}
              </template>
              <template #trigger>
                <a ref="addChangeReasoneRef" class="flex items-center mb-3">
                  <MIcon
                    id="add-change-reaseon"
                    name="plus-circle"
                    size="lg"
                    class="mx-1"
                    role="button"
                    tabindex="0"
                    :aria-label="`${t('add_change_type')}`"
                    @keydown.enter.space.stop="() => addChangeReasoneRef.click()"
                  ></MIcon>
                  {{ t('add_change_reason') }}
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
                type="change_reason"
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
import { useReasonTypeMethods } from '@/state/reason-type/helpers'
import SortableListItem from '@/components/sortable/sortable-list-item.vue'
import {
  getReasonTypesApi,
  createReasonTypeApi,
  removeReasonTypeApi,
  updateReasonTypeApi,
} from '../change-management-api'
import Item from '@/modules/organization/components/single-item.vue'
import AddForm from '@/modules/change-management/components/single-entry-form.vue'

defineOptions({ name: 'ReasonTypeList' })

const { t, tc } = useI18n()
const { fetchReasonTypes } = useReasonTypeMethods()

const crudContainer = ref(null)
const addChangeReasoneRef = ref(null)

function getReasonTypes(pageSize, offset) {
  return getReasonTypesApi({}, pageSize, offset)
}

function deleteReasonType(item) {
  return removeReasonTypeApi(item).then((data) => {
    fetchReasonTypes({ force: true })
    return data
  })
}

function addReasonType(data) {
  return createReasonTypeApi(data).then((response) => {
    fetchReasonTypes({ force: true })
    return response
  })
}

function updateReasonType(data) {
  return updateReasonTypeApi(data).then((response) => {
    fetchReasonTypes({ force: true })
    return response
  })
}

function refresh() {
  crudContainer.value.refresh()
}
</script>
