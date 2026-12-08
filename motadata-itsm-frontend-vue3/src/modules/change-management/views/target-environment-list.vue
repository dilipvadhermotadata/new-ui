<template>
  <AdminPage>
    <MRow :gutter="0" class="px-4 flex-1">
      <MCol class="flex flex-col" :size="6">
        <FlotoCrudContainer
          ref="crudContainer"
          :per-page="10000"
          :scrollable="false"
          :fetch-fn="getTargetEnvironments"
          :update-fn="updateTargetEnvironment"
          :create-fn="addTargetEnvironment"
          :delete-fn="deleteTargetEnvironment"
        >
          <template #form="{ submit }">
            <AddForm
              type="target_environment"
              :create-fn="addTargetEnvironment"
              :update-fn="updateTargetEnvironment"
              @submit="submit"
            >
              <template #heading>
                {{ t('add_target_environment') }}
              </template>
              <template #trigger>
                <a ref="addTargetEnvironmentRef" class="flex items-center mb-3">
                  <MIcon
                    id="add-target-environment"
                    role="button"
                    tabindex="0"
                    :aria-label="`${t('add_target_environment')}`"
                    name="plus-circle"
                    size="lg"
                    class="mx-1"
                    @keydown.enter.space.stop="addTargetEnvironmentRef.click()"
                  ></MIcon>
                  {{ t('add_target_environment') }}
                </a>
              </template>
            </AddForm>
          </template>
          <template #item="{ item, update, remove }">
            <SortableListItem disabled use-margin :use-seperator="false" use-bg>
              <Item
                :item="item"
                hide-default-action
                type="target_environment"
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
  getTargetEnvironmentsApi,
  createTargetEnvironmentApi,
  removeTargetEnvironmentApi,
  updateTargetEnvironmentApi,
} from '../change-management-api'
import Item from '@/modules/organization/components/single-item.vue'
import AddForm from '@/modules/change-management/components/single-entry-form.vue'

defineOptions({ name: 'TargetEnvironmentList' })

const { t, tc } = useI18n()

const crudContainer = ref(null)
const addTargetEnvironmentRef = ref(null)

function getTargetEnvironments(pageSize, offset) {
  return getTargetEnvironmentsApi({}, pageSize, offset)
}

function deleteTargetEnvironment(item) {
  return removeTargetEnvironmentApi(item)
}

function addTargetEnvironment(data) {
  return createTargetEnvironmentApi(data)
}

function updateTargetEnvironment(data) {
  return updateTargetEnvironmentApi(data)
}

function refresh() {
  crudContainer.value.refresh()
}
</script>
