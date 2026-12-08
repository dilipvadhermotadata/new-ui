<template>
  <FlotoFixedView class="px-4">
    <FlotoPageHeader
      :title="
        id
          ? t('edit_module', { module: t('endpoint_group') })
          : t('create_module', { module: t('endpoint_group') })
      "
      use-divider
      :use-padding="false"
      :back-link="deploymentManagementRoute"
    />
    <FlotoScrollView>
      <FlotoForm layout="vertical" @submit="handleSubmit">
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              id="name-input"
              v-model="formData.name"
              :label="tc('name')"
              :placeholder="tc('name')"
              rules="required|short_text"
            />
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              id="description-input"
              v-model="formData.description"
              :label="tc('description')"
              :placeholder="tc('description')"
              :rows="5"
              type="textarea"
              rules="description"
            />
          </MCol>
        </MRow>
        <MRow :gutter="0">
          <MCol class="target-container" :size="12">
            <FlotoFormItem
              v-if="shouldRender"
              :model-value="formData.endPointIds"
              :label="tc('managed_endpoint', 2)"
              rules="required"
            >
              <div
                class="flex flex-1 flex-col min-h-0"
                :style="{ height: `${computerTableHeight}px` }"
              >
                <ComputerSelectionComponent
                  v-model="formData.endPointIds"
                  :fetch-fn="fetchComputesForComputerGroup"
                  :fetch-selected-item-fn="fetchComputesForComputerGroup"
                  item-label="endpoint"
                  import-filter-type="endpoint"
                  scrollable
                />
              </div>
            </FlotoFormItem>
          </MCol>
        </MRow>
        <template v-slot:submit="{ submit }">
          <MDivider />
          <div class="flex justify-end mx-1">
            <MButton id="create-update-btn" @click="submit">
              {{ id ? tc('update') : tc('create') }}
            </MButton>
          </div>
        </template>
      </FlotoForm>
    </FlotoScrollView>
  </FlotoFixedView>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { calculateTableHeight } from '@/utils/table'
import ComputerSelectionComponent from '@/components/computer-selection-component/computer-selection-component.vue'
import { searchComputerForComputerGroupApi } from '@/modules/computer/computer-api'
import {
  createComputerGroupApi,
  updateComputerGroupsApi,
  getComputerGroupDetailApi,
} from '../patch-management-api'

defineOptions({ name: 'CreateComputerGroups' })

const route = useRoute()
const router = useRouter()
const { t, tc } = useI18n()
const { getModuleRoute } = useModules()

const id = route.params.id
const formData = reactive({ name: '', description: '', endPointIds: [] })
const shouldRender = ref(!id)

// Return to Deployment Management on the Endpoint Group tab (not its default
// Deployment Policy tab) — the tabbed page reads the active tab from `?tab=`.
const deploymentManagementRoute = getModuleRoute('patch-management', 'deployment-management', {
  query: { tab: 'computer_groups' },
})

const computerTableHeight = computed(() => {
  const length = (formData.endPointIds || []).length
  return calculateTableHeight(length)
})

function fetchComputesForComputerGroup(filters, criterias, limit, offset) {
  return searchComputerForComputerGroupApi(filters, criterias, limit, offset)
}

function handleSubmit() {
  const api = id ? updateComputerGroupsApi : createComputerGroupApi
  return api(formData).then(() => {
    router.replace(deploymentManagementRoute)
  })
}

// created
if (id) {
  getComputerGroupDetailApi(id).then((data) => {
    Object.assign(formData, data)
    shouldRender.value = true
  })
}
</script>
