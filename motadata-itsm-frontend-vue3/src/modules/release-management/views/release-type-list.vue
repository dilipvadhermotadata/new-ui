<template>
  <AdminPage>
    <MRow :gutter="0" class="px-4 flex-1">
      <MCol class="flex flex-col" :size="6">
        <FlotoCrudContainer
          ref="crudContainer"
          :default-item="{ color: '#a5bad0' }"
          :per-page="10000"
          :scrollable="false"
          :fetch-fn="getReleaseTypes"
          :update-fn="updateReleaseType"
          :create-fn="addReleaseType"
          :delete-fn="deleteReleaseType"
        >
          <template #form="{ submit, defaultItem }">
            <AddForm
              :default-value="defaultItem"
              :use-color="true"
              type="release_type"
              :create-fn="addReleaseType"
              :update-fn="updateReleaseType"
              @submit="submit"
            >
              <template #heading>
                {{ t('add_release_type') }}
              </template>
              <template #trigger>
                <a class="flex items-center mb-3">
                  <MIcon id="add-release-type" name="plus-circle" size="lg" class="mx-1" />
                  {{ t('add_release_type') }}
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
                type="release_type"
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
import { useReleaseTypeMethods } from '@/state/release-type/helpers'
import SortableListItem from '@/components/sortable/sortable-list-item.vue'
import {
  getReleaseTypesApi,
  createReleaseTypeApi,
  removeReleaseTypeApi,
  updateReleaseTypeApi,
} from '../api/release-type-api'
import Item from '@/modules/organization/components/single-item.vue'
import AddForm from '@/modules/change-management/components/single-entry-form.vue'

defineOptions({ name: 'ReleaseTypeList' })

const { t } = useI18n()
const { fetchReleaseTypes } = useReleaseTypeMethods()

const crudContainer = ref(null)

function getReleaseTypes(pageSize, offset) {
  return getReleaseTypesApi({}, pageSize, offset)
}

function deleteReleaseType(item) {
  return removeReleaseTypeApi(item).then((data) => {
    fetchReleaseTypes({ force: true })
    return data
  })
}

function addReleaseType(data) {
  return createReleaseTypeApi(data).then((response) => {
    fetchReleaseTypes({ force: true })
    return response
  })
}

function updateReleaseType(data) {
  return updateReleaseTypeApi(data).then((response) => {
    fetchReleaseTypes({ force: true })
    return response
  })
}

function refresh() {
  crudContainer.value.refresh()
}
</script>
