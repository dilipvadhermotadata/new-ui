<template>
  <div class="!h-full">
    <FlotoCrudContainer
      v-if="!loading"
      :columns="tableColumns"
      as-table
      :fetch-fn="getComputerGroups"
      :delete-fn="handleDelete"
    >
      <template #add-controls>
        <MRow class="mb-4" :gutter="0">
          <MCol :size="12" class="m-align-button">
            <FlotoLink
              id="create-computer-group-btn"
              as-button
              :to="getModuleRoute('patch-management', 'create-computer-groups')"
            >
              {{ tc('create') }}
            </FlotoLink>
          </MCol>
        </MRow>
      </template>
      <template #name="{ item }">
        <td class="text-ellipsis">
          {{ item.name || '---' }}
        </td>
      </template>
      <template #description="{ item }">
        <td class="text-ellipsis">
          {{ item.description || '---' }}
        </td>
      </template>
      <template #endPointIds="{ item }">
        <td class="text-ellipsis">
          {{ (item.endPointIds || []).length }}
        </td>
      </template>
      <template #actions="{ item, remove }">
        <td>
          <div class="flex flex-1">
            <FlotoLink
              :to="
                getModuleRoute('patch-management', 'edit-computer-groups', {
                  params: {
                    id: item.id,
                  },
                })
              "
            >
              <MTooltip>
                <template #trigger>
                  <MButton variant="transparent" :shadow="false" class="small-icon-button">
                    <MIcon name="pencil" size="lg" />
                  </MButton>
                </template>
                {{ t('edit') }}
              </MTooltip>
            </FlotoLink>
            <FlotoDeleteBtn
              only-icon
              size="lg"
              :message="
                t('confirm_delete_item', {
                  item: t('endpoint_group'),
                })
              "
              @confirm="remove"
            />
          </div>
        </td>
      </template>
    </FlotoCrudContainer>
    <FlotoTableSkeleton v-else />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { getComputerGroupsApi, deleteComputerGroupApi } from '../patch-management-api'
import { getAgentSettingApi } from '@/modules/asset-management/api/discovery-agents-api'

defineOptions({ name: 'ComputerGroupsList' })

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()

const optForMoreSecureCommunication = ref(false)
const loading = ref(true)

const tableColumns = [
  { key: 'name', name: tc('name') },
  { key: 'description', name: tc('description') },
  { key: 'endPointIds', name: tc('total_endpoint', 2) },
  { key: 'actions', name: tc('action', 2) },
]

// created
onMounted(() => {
  getAgentServerCommunicationPreferences()
})

function getAgentServerCommunicationPreferences() {
  return getAgentSettingApi().then((response) => {
    optForMoreSecureCommunication.value = response.optForMoreSecureCommunication
    loading.value = false
  })
}

function getComputerGroups(limit, offset) {
  return getComputerGroupsApi({}, limit, offset)
}

function handleDelete({ id }) {
  return deleteComputerGroupApi(id)
}
</script>
