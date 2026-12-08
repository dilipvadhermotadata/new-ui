<template>
  <AdminPage remove-scroll>
    <FlotoCrudContainer
      ref="listRef"
      as-table
      :fetch-fn="getScimProvisioningList"
      :columns="tableColumns"
      :delete-fn="deleteScimProvisioning"
      :default-item="defaultItem"
      :create-fn="createScimProvisioning"
      scrollable
      :use-padding="false"
      :update-fn="updateScimProvisioing"
    >
      <template v-slot:add-controls="{ create, refreshList }">
        <MRow class="mb-2 mx-3" :gutter="0">
          <MCol :size="6">
            <MInput
              id="search-box"
              v-model="searchTerm"
              class="search-box"
              :placeholder="t('search')"
              @enterKey="refreshList"
            >
              <template v-slot:prefix>
                <MIcon name="search" />
              </template>
            </MInput>
          </MCol>
          <MCol :size="6" class="m-align-button">
            <MTooltip>
              <template v-slot:trigger>
                <MButton
                  shape="circle"
                  variant="neutral-lighter"
                  :shadow="false"
                  class="mx-1"
                  :aria-label="t('refresh')"
                  @click="refreshList"
                >
                  <MIcon name="sync" size="md" />
                </MButton>
              </template>
              {{ t('refresh') }}
            </MTooltip>
            <MButton id="create-scim-provisioning-btn" variant="primary" @click="create">
              {{ t('configure_provisioning') }}
            </MButton>
          </MCol>
        </MRow>
      </template>
      <template v-slot:enabled="{ item }">
        <td>
          <MSwitch
            :checked="item.enabled"
            size="small"
            class="mr-2"
            @change="toggleScim(item.id, $event)"
          />
        </td>
      </template>
      <template v-slot:form-header="{ item }">
        {{ t('value_scim_provisioning', { value: t(item.id ? 'edit' : 'add') }) }}
      </template>
      <template v-slot:form-items="{ item: scimData, resetForm }">
        <ScimProvisioningForm
          :form-data="scimData"
          :reset-form="resetForm"
          :supported-data="supportedData"
        />
      </template>

      <template v-slot:form-actions="{ submit, cancel, item, processing }">
        <MButton id="update-add-btn" :loading="processing" @click="submit">
          {{ t(item.id ? 'update' : 'add') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="cancel">
          {{ t('cancel') }}
        </MButton>
      </template>

      <template v-slot:name="{ item, edit }">
        <td class="resource-link">
          <FlotoAnchorLink @click="edit">
            {{ item.name }}
          </FlotoAnchorLink>
        </td>
      </template>
      <template v-slot:description="{ item }">
        <td class="text-ellipsis">
          {{ item.description || '---' }}
        </td>
      </template>
      <template v-slot:actions="{ item, remove, edit }">
        <td class="text-ellipsis">
          <span class="flex items-center">
            <MTooltip>
              <template v-slot:trigger>
                <MButton
                  variant="transparent"
                  class="small-icon-button cursor-pointer"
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
              :message="t('confirm_delete_item', { item: tc('scim_provisioning') })"
              @confirm="remove"
            />
          </span>
        </td>
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  getScimProvisioningApi,
  deleteScimProvisioningApi,
  createScimProvisioningApi,
  updateScimProvisioningApi,
  toggleScimProvisioing,
  getScimSupporrtedDataApi,
} from '../api/scim-provisioing-api.js'
import ScimProvisioningForm from '../components/scim-provisioning-form.vue'

defineOptions({ name: 'ScimProvisioningList' })

const { t, tc } = useI18n()

const listRef = ref(null)
const searchTerm = ref('')
const tableColumns = [
  { name: t('name'), key: 'name', width: '350px' },
  { name: t('description'), key: 'description' },
  { name: tc('enabled'), key: 'enabled', width: '120px' },
  { name: tc('action', 2), key: 'actions', width: '120px' },
]
const defaultItem = {
  user: {},
  group: {},
  enabled: true,
}
const supportedData = ref({
  userMappingOptions: [],
  groupMappingOptions: [],
})

// created() logic
getScimSupporrtedDataApi().then((data) => {
  const { userAttributes, groupAttributes } = data
  supportedData.value = {
    userMappingOptions: userAttributes.mappingOptions || [],
    groupMappingOptions: groupAttributes.mappingOptions || [],
    userAttributes: userAttributes.supportedData || [],
    groupAttributes: groupAttributes.supportedData || [],
  }
})

function createScimProvisioning(data) {
  return createScimProvisioningApi(data)
}

function toggleScim(id, enabled) {
  return toggleScimProvisioing(id, enabled).then(() => {
    listRef.value.refresh()
  })
}

function updateScimProvisioing(data) {
  return updateScimProvisioningApi(data)
}

function getScimProvisioningList(limit, offset) {
  return getScimProvisioningApi({ name: searchTerm.value }, limit, offset).then((res) => {
    return res
  })
}

function deleteScimProvisioning(data) {
  return deleteScimProvisioningApi(data.id)
}
</script>
