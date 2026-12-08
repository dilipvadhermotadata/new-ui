<template>
  <AdminPage>
    <MRow :gutter="0" class="px-4 flex-1">
      <MCol class="flex flex-col" :size="6">
        <FlotoCrudContainer
          ref="crudContainer"
          :default-item="{ color: '#a5bad0' }"
          :per-page="10000"
          :scrollable="false"
          :fetch-fn="getProjectTypes"
          :update-fn="updateProjectType"
          :create-fn="addProjectType"
          :delete-fn="deleteProjectType"
        >
          <template #form="{ submit, defaultItem }">
            <AddForm
              :default-value="defaultItem"
              :use-color="true"
              type="project_type"
              :create-fn="addProjectType"
              :update-fn="updateProjectType"
              @submit="submit"
            >
              <template #heading>
                {{ t('add_project_type') }}
              </template>
              <template #trigger>
                <a class="flex items-center mb-3">
                  <MIcon id="add-project-type" name="plus-circle" size="lg" class="mx-1" />
                  {{ t('add_project_type') }}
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
                type="project_type"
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
import {
  getProjectTypesApi,
  createProjectTypeApi,
  removeProjectTypeApi,
  updateProjectTypeApi,
} from '../project-management-api'
import SortableListItem from '@/components/sortable/sortable-list-item.vue'
import Item from '@/modules/organization/components/single-item.vue'
import AddForm from '@/modules/change-management/components/single-entry-form.vue'
import { useProjectTypeMethods } from '@/state/project-type/helpers'

defineOptions({ name: 'ProjectTypeList' })

const { t } = useI18n()
const { fetchProjectTypes } = useProjectTypeMethods()

const crudContainer = ref(null)

function getProjectTypes(pageSize, offset) {
  return getProjectTypesApi({}, pageSize, offset)
}

function deleteProjectType(item) {
  return removeProjectTypeApi(item).then((res) => {
    fetchProjectTypes({ force: true })
    return res
  })
}

function addProjectType(data) {
  return createProjectTypeApi(data).then((res) => {
    fetchProjectTypes({ force: true })
    return res
  })
}

function updateProjectType(data) {
  return updateProjectTypeApi(data).then((res) => {
    fetchProjectTypes({ force: true })
    return res
  })
}

function refresh() {
  crudContainer.value.refresh()
}
</script>
