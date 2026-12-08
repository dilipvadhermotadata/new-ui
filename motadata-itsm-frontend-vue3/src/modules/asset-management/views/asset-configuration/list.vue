<template>
  <FlotoCrudContainer
    ref="list"
    as-table
    :scrollable="scrollable"
    :module-name="moduleName"
    :fetch-fn="fetchData"
    :update-fn="updateItem"
    :delete-fn="deleteItem"
    :columns="tableColumns"
    selectable
    v-bind="$attrs"
    @pageChange="bulkUpdateErrors = null"
    @selection-change="$emit('selection-change', $event)"
  >
    <template #add-controls="{ refreshList }">
      <FlotoPageHeader :back-link="backLink" :use-padding="false">
        <template v-if="allowTitle" #title>
          {{ tc(moduleName) }}
        </template>
        <template #title-append>
          <div
            v-if="searchTitle !== null"
            class="inline-block ml-4 text-neutral cursor-pointer md-text-base flex-1"
          >
            {{ searchTitle }}
          </div>
          <MRow v-else class="flex justify-start">
            <MCol :size="12">
              <MInput
                id="search-box"
                v-model="searchTerm"
                class="search-box"
                :placeholder="t('search')"
                @change="refreshList"
              >
                <template #prefix>
                  <MIcon name="search" />
                </template>
              </MInput>
            </MCol>
          </MRow>
        </template>
        <template #after-title>
          <AssetConfigurationArchivedDrawer :module-name="moduleName" />
          <FlotoLink
            as-button
            :to="
              getModuleRoute('asset-management', 'create-asset-configuration', {
                query: {
                  configType: moduleName,
                },
              })
            "
          >
            {{ tc('create_usb_configuration_deployment') }}
          </FlotoLink>
        </template>
      </FlotoPageHeader>
    </template>

    <template #form-header="{ item }">
      {{ t(item.id ? 'edit_usb_configuration_deployment' : 'add_usb_configuration_deployment') }}
    </template>
    <template #form-items="{ resetForm, item: assetConfigItem }">
      <AssetConfigurationForm
        :form-data="assetConfigItem"
        :reset-form="resetForm"
        :disabled="disabled"
      />
    </template>
    <template #form-actions="{ submit, cancel, item, processing }">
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
    <template #before-list>
      <MRow v-if="bulkUpdateErrors?.length" :gutter="0" class="!mb-4">
        <MCol :size="12">
          <MAlert type="error" banner :show-icon="false" class="bulk-update-alert">
            <span class="ml-3 text-secondary-red">
              {{ t('bulk_update_error', { resource: tc(moduleName, bulkUpdateErrors.length) }) }}
            </span>
            <AssetConfigurationBulkUpdateErrorDrawer
              :module-name="moduleName"
              :errors="bulkUpdateErrors"
            >
              <b
                class="text-underline ml-2 text-secondary-red inline-flex items-center whitespace-nowrap"
                style="text-decoration: underline"
              >
                <span>{{ t('view_error_details') }}</span>
                <MIcon name="chevron-right" class="ml-1" />
              </b>
            </AssetConfigurationBulkUpdateErrorDrawer>
            <template #close-btn>
              <MIcon name="times" @click="bulkUpdateErrors = null" />
            </template>
          </MAlert>
        </MCol>
      </MRow>
    </template>
    <template #bulk-actions="slotData">
      <AssetConfiguartionBulkActions
        v-bind="slotData"
        :module-name="moduleName"
        @bulk-update-error="handleBulkUpdateErrors"
      />
    </template>
    <template #name="{ item }">
      <td class="text-ellipsis">
        <ResourceListTitle
          :name="item.name"
          v-bind="$attrs"
          :link="
            getModuleRoute('asset-management', 'asset-configuration-view', {
              params: {
                id: item.id,
                configType: moduleName,
              },
            })
          "
        />
      </td>
    </template>

    <template #remoteDeployStage="{ item }">
      <td class="text-ellipsis">
        {{ tc(item.remoteDeployStage) || '---' }}
      </td>
    </template>
    <template #deploymentPolicyId="{ item }">
      <td class="text-ellipsis">
        <DeploymentPolicyPicker
          disabled
          :as-input="false"
          :value="item.deploymentPolicyId"
          placeholder="---"
        />
      </td>
    </template>
    <template #totalInstallations="{ item }">
      <td class="text-ellipsis">
        {{ item.totalInstallations }}
      </td>
    </template>
    <template #installAfterTime="{ item }">
      <td class="text-ellipsis">
        {{ item.installAfterTime === 0 ? '---' : datetime(item.installAfterTime) }}
      </td>
    </template>
    <template #expireTime="{ item }">
      <td class="text-ellipsis">
        {{ item.expireTime === 0 ? '---' : datetime(item.expireTime) }}
      </td>
    </template>
    <template #createdById="{ item }">
      <td class="text-ellipsis">
        <FlotoUserDrawer :user-id="item.createdById" />
      </td>
    </template>
    <template #action="{ item }">
      <td class="text-ellipsis">
        <MTooltip>
          <template #trigger>
            <MButton variant="transparent" class="small-icon-button" @click="handleCopy(item)">
              <MIcon name="copy" size="lg" />
            </MButton>
          </template>
          {{ t('duplicate') }}
        </MTooltip>
        <!-- <FlotoDeleteBtn
          class="mx-2"
          :class="{ invisible: disabled }"
          :message="
            t('confirm_delete_item', { item: tc('asset_configuration') })
          "
          @confirm="remove"
        /> -->
      </td>
    </template>
    <template #default="slotData">
      <slot v-bind="slotData"></slot>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import AssetConfiguartionBulkActions from '../../components/asset-configuration/bulk-actions.vue'
import AssetConfigurationBulkUpdateErrorDrawer from '@/modules/remote-deployment/components/bulk-update-error-drawer.vue'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import AssetConfigurationForm from '../../components/asset-configuration/asset-configuration-form.vue'
import DeploymentPolicyPicker from '@/components/data-picker/deployment-policy-picker.vue'
import AssetConfigurationArchivedDrawer from '../../components/asset-configuration/asset-configuration-archived-drawer.vue'
import { updateApi, deleteApi } from '@/modules/remote-deployment/remote-deployment-api'
import { searchAssetConfigurationApi } from '../../api/asset-configuration-api'
import datetime from '@/filters/datetime'

const props = defineProps({
  moduleName: { type: String, default: undefined },
  assetConfigType: { type: String, default: undefined },
  scrollable: { type: Boolean, default: false },
  selectable: { type: Boolean, default: false },
  allowBulkAction: { type: Boolean, default: false },
  searchable: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  defaultQualifications: { type: Object, default: null },
  allowTitle: { type: Boolean, default: false },
  backLink: { type: Object, default: undefined },
  searchTitle: { type: String, default: null },
})

defineEmits(['selection-change'])

const { t, tc } = useI18n()
const router = useRouter()
const { getModuleRoute } = useModules()

const list = ref(null)
const searchTerm = ref('')
const bulkUpdateErrors = ref(null)

const tableColumns = [
  { key: 'name', name: `${tc('id')}` },
  { key: 'displayName', name: `${tc('name')}` },
  {
    name: `${tc('status')} `,
    key: 'remoteDeployStage',
  },
  {
    name: `${tc('deployment_policy')}`,
    key: 'deploymentPolicyId',
  },
  {
    name: `${tc('total_installation')}`,
    key: 'totalInstallations',
  },
  {
    name: `${tc('install_after')}`,
    key: 'installAfterTime',
  },
  {
    name: `${tc('expiry_date')}`,
    key: 'expireTime',
  },
  {
    name: `${tc('created_by')}`,
    key: 'createdById',
  },
  {
    name: `${tc('action', 2)}`,
    key: 'action',
  },
]

const fetchData = (limit, offset, sortedColumn) => {
  let qualificationFactors = []
  if (props.assetConfigType) {
    qualificationFactors.assetConfiguration = props.assetConfigType
  }
  if (searchTerm.value) {
    qualificationFactors.displayName = searchTerm.value
  }
  return searchAssetConfigurationApi(
    props.moduleName,
    props.defaultQualifications || qualificationFactors,
    limit,
    offset,
    sortedColumn
  ).then((data) => {
    return data
  })
}

const updateItem = (data) => {
  return updateApi(data)
}

const deleteItem = ({ id }) => {
  return deleteApi(id, props.moduleName)
}

const handleCopy = (item) => {
  router.push({
    ...getModuleRoute('asset-management', 'create-asset-configuration', {
      params: { configType: props.moduleName },
    }),
    state: { cloningId: item.id },
  })
}

const handleBulkUpdateErrors = (errors) => {
  bulkUpdateErrors.value = errors
}
</script>

<style lang="less">
.resource-list-table-layout {
  .@{ant-prefix}-pagination {
    display: flex;
  }
  .@{ant-prefix}-pagination-total-text {
    flex-grow: 1;
  }
}
</style>
