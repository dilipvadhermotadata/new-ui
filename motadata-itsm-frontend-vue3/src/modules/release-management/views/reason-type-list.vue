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
              type="release_reason"
              :create-fn="addReasonType"
              :update-fn="updateReasonType"
              @submit="submit"
            >
              <template #heading>
                {{ t('add_release_reason') }}
              </template>
              <template #trigger>
                <a class="flex items-center mb-3">
                  <MIcon id="add-release-reason" name="plus-circle" size="lg" class="mx-1" />
                  {{ t('add_release_reason') }}
                </a>
              </template>
            </AddForm>
          </template>
          <template #item="{ item, edit, update, remove }">
            <SortableListItem disabled use-margin :use-seperator="false" use-bg>
              <Item
                :item="item"
                :use-color="true"
                hide-default-action
                type="release_reason"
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
import { useReleaseReasonTypeMethods } from '@/state/release-reason-type/helpers'
import SortableListItem from '@/components/sortable/sortable-list-item.vue'
import {
  getReasonTypesApi,
  createReasonTypeApi,
  removeReasonTypeApi,
  updateReasonTypeApi,
} from '../api/reason-type-api'
import Item from '@/modules/organization/components/single-item.vue'
import AddForm from '@/modules/change-management/components/single-entry-form.vue'

defineOptions({ name: 'ReasonTypeList' })

const { t } = useI18n()
const { fetchReleaseReasonTypes } = useReleaseReasonTypeMethods()

const crudContainer = ref(null)

function getReasonTypes(pageSize, offset) {
  return getReasonTypesApi({}, pageSize, offset)
}

function deleteReasonType(item) {
  return removeReasonTypeApi(item).then((data) => {
    fetchReleaseReasonTypes({ force: true })
    return data
  })
}

function addReasonType(data) {
  return createReasonTypeApi(data).then((response) => {
    fetchReleaseReasonTypes({ force: true })
    return response
  })
}

function updateReasonType(data) {
  return updateReasonTypeApi(data).then((response) => {
    fetchReleaseReasonTypes({ force: true })
    return response
  })
}

function refresh() {
  crudContainer.value.refresh()
}
</script>
