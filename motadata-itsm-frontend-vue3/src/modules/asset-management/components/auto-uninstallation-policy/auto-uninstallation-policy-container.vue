<template>
  <FlotoCrudContainer
    :key="getProhibitedId"
    as-table
    prepend-new-item
    sortable
    :fetch-fn="getAutoUninstallation"
    :update-fn="updateAutoUninstallation"
    :columns="tableColumns"
    :default-item="defaultItem"
  >
    <template #add-controls="{ refreshList }">
      <MRow class="mt-2">
        <MCol class="mb-4" :size="8">
          <FlotoSearchBar
            :module-name="moduleName"
            :allow-save-search="false"
            :persist-criteria="false"
            :exclude-search-params="['swTypeId']"
            @change="applyCriteria($event, refreshList)"
          />
        </MCol>
        <MCol :size="4" class="!flex justify-end">
          <AutoUninstallationPolicySetting />
        </MCol>
      </MRow>
    </template>
    <template #form-header>
      {{ __t('uninstallation_command_configuration') }}
    </template>
    <template #form-items="{ item: uninstallCommand }">
      <UninstallCommandForm :form-data="uninstallCommand" />
    </template>
    <template #form-actions="{ submit, cancel, item }">
      <MButton id="update-add-btn" @click="submit">
        {{ t(item.id ? 'update' : 'add') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="cancel">
        {{ t('cancel') }}
      </MButton>
    </template>
    <template #name="{ item }">
      <td class="text-ellipsis">
        <ResourceListTitle
          :name="item.name"
          open-in-new-tab
          :link="
            getModuleRoute('asset', 'view', {
              params: { id: item.id, assetType: item.model },
            })
          "
        />
      </td>
    </template>
    <template #assetTypeId="{ item }">
      <td class="text-ellipsis">
        <div class="flex">
          <AssetTypeIcon :asset-type-id="item.assetTypeId" size="md" class="mr-2" />
          <FlotoAssetTypePicker v-model="item.assetTypeId" disabled />
        </div>
      </td>
    </template>
    <template #statusId="{ item }">
      <td class="text-ellipsis">
        <FlotoStatusPicker v-model="item.statusId" disabled :module-name="Constants.ASSET" />
      </td>
    </template>
    <template #actions="{ edit }">
      <td class="text-ellipsis">
        <MTooltip>
          <template #trigger>
            <MButton variant="transparent" :shadow="false" class="small-icon-button" @click="edit">
              <MIcon name="pencil" size="lg" />
            </MButton>
          </template>
          {{ t('edit') }}
        </MTooltip>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useModules } from '@/composables/useModules'
import { useSoftwareTypeComputed } from '@/state/software-type/helpers'
import AssetTypeIcon from '@/components/custom-icon/asset-type-icon.vue'
import { searchAssetsApi, updateApi } from '@/modules/asset/asset-api'
import { transformSearchCriteriaForServer, transformSearchCriteriasForServer } from '@data/search'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import UninstallCommandForm from './uninstallation-command-form.vue'
import AutoUninstallationPolicySetting from './auto-uninstallation-policy-setting.vue'
import { useNotifications } from '@/composables/useNotifications'
import {
  defaultPlatformActionMap,
  hasAnyPlatformAction,
  mapToPlatformActions,
  platformActionsToMap,
} from '@/modules/asset-management/helpers/os-uninstall-config'

defineOptions({ name: 'AutoUninstallationPolicyContainer' })

const { t, tc, __t } = useI18n()
const { getModuleRoute } = useModules()
const { softwareTypeOptions } = useSoftwareTypeComputed()
const { errorNotification } = useNotifications()

const defaultItem = {
  platformActionMap: defaultPlatformActionMap(),
}

const moduleName = Constants.ASSET_SOFTWARE
const searchCriteria = ref(transformSearchCriteriasForServer(moduleName, []))

const tableColumns = [
  {
    name: tc('id'),
    key: 'name',
    width: '100px',
    minWidth: '100px',
  },
  {
    name: tc('name'),
    key: 'displayName',
    width: '150px',
    minWidth: '150px',
  },
  {
    name: tc('asset_type'),
    key: 'assetTypeId',
    width: '120px',
    minWidth: '120px',
  },
  {
    name: tc('status'),
    key: 'statusId',
    width: '100px',
    minWidth: '100px',
  },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '100px',
    minWidth: '100px',
  },
]

const getProhibitedId = computed(() => {
  const prohibited = softwareTypeOptions.value.find((l) => l.systemName === 'Prohibited')
  return prohibited ? prohibited.id : null
})

function applyCriteria(criteria, refreshList) {
  searchCriteria.value = criteria
  refreshList()
}

// Build the OS-tab map from the flat platformActions the API returns, so the
// crud's in-memory item (fetched OR just-updated) carries real data. Without it,
// defaultItem's empty map shadows the saved tabs when the drawer is reopened.
function withPlatformActionMap(item) {
  return {
    ...item,
    platformActionMap: platformActionsToMap(item.platformActions, {
      actionType: item.uninstallCommandType,
      silentUninstallCommand: item.silentUninstallCommand,
      uninstallScript: item.uninstallScript,
      scriptType: item.scriptType,
    }),
  }
}

function updateAutoUninstallation(item) {
  if (!hasAnyPlatformAction(item.platformActionMap)) {
    errorNotification({ description: __t('at_least_one_platform_action_required') })
    return Promise.reject(new Error('missing platform action'))
  }
  return updateApi(Constants.ASSET_SOFTWARE, {
    id: item.id,
    type: item.type,
    platformActions: mapToPlatformActions(item.platformActionMap),
  }).then(withPlatformActionMap)
}

function getAutoUninstallation(limit, offset) {
  const criterias = CloneDeep(searchCriteria.value)
  const q = transformSearchCriteriaForServer(moduleName, {
    operator: { value: 'in' },
    paramName: 'swTypeId',
    value: getProhibitedId.value,
    valueType: 'long',
  })
  criterias.quals.push(q)

  return searchAssetsApi(moduleName, criterias, limit, offset).then((res) => ({
    ...res,
    items: (res.items || []).map(withPlatformActionMap),
  }))
}
</script>
