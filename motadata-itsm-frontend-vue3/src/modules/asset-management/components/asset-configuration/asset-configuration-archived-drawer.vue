<template>
  <a @click="triggerDrawer">
    <slot name="trigger">
      <MButton id="archived-deployment-btn" variant="primary" class="mr-2">
        {{ t('archived_usb_configuration_deployment') }}
      </MButton>
    </slot>
    <FlotoDrawer width="60%" :open="isDrawerOpen" class="flex" @hide="handleHide">
      <template #title>
        {{ t('archived_usb_configuration_deployment') }}
      </template>
      <template #trigger>
        <span />
      </template>
      <FlotoCrudContainer
        ref="list"
        as-table
        scrollable
        :module-name="moduleName"
        :fetch-fn="fetchAssetConfiguration"
        :columns="tableColumns"
      >
        <template #add-controls="{ refreshList }">
          <MRow class="mb-2">
            <MCol :size="6">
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
        <template #name="{ item }">
          <td class="text-ellipsis">
            <ResourceListTitle
              :name="item.name"
              v-bind="$attrs"
              :link="
                !item.archived
                  ? getModuleRoute('asset-management', 'asset-configuration-view', {
                      params: {
                        id: item.id,
                        configType: moduleName,
                      },
                    })
                  : undefined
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
      </FlotoCrudContainer>
      <template #actions="{ hide }">
        <MButton variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </a>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import constants from '@/constants'
import datetime from '@/filters/datetime'
import DeploymentPolicyPicker from '@/components/data-picker/deployment-policy-picker.vue'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import { searchAssetConfigurationApi } from '../../api/asset-configuration-api.js'

defineOptions({ name: 'AssetConfigurationArchivedDrawer' })

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()

const props = defineProps({
  moduleName: {
    type: String,
    default: undefined,
  },
})

const moduleName = props.moduleName || constants.ASSET_CONFIGURATION

const isDrawerOpen = ref(false)
const searchTerm = ref('')

const tableColumns = [
  { key: 'name', name: `${tc('id')}` },
  { key: 'displayName', name: `${tc('name')}` },
  { name: `${tc('status')} `, key: 'remoteDeployStage' },
  { name: `${tc('deployment_policy')}`, key: 'deploymentPolicyId' },
  { name: `${tc('install_after')}`, key: 'installAfterTime' },
  { name: `${tc('expiry_date')}`, key: 'expireTime' },
]

const triggerDrawer = () => {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 200)
}

const handleHide = () => {
  setTimeout(() => {
    isDrawerOpen.value = false
  }, 400)
}

const fetchAssetConfiguration = (limit, offset, sortedColumn) => {
  return searchAssetConfigurationApi(
    moduleName,
    { archived: true, displayName: searchTerm.value },
    limit,
    offset,
    sortedColumn
  ).then((data) => {
    return data
  })
}
</script>
