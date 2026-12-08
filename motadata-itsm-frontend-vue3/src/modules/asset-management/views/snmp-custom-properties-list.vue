<template>
  <AdminPage remove-scroll>
    <FlotoCrudContainer
      as-table
      :fetch-fn="getSnmpPropertyDevice"
      :create-fn="createSnmpPropertyDevice"
      :update-fn="updateSnmpPropertyDevice"
      :delete-fn="deleteSnmpPropertyDevice"
      prepend-new-item
      :columns="tableColumns"
    >
      <template v-slot:add-controls="{ create, refreshList }">
        <MRow class="mb-4 px-4" :gutter="0">
          <MCol :size="6">
            <FlotoSearchBar
              ref="searchBar"
              :allow-keywords="false"
              :allow-save-search="false"
              :persist-criteria="true"
              :exclude-search-params="getExcludedSearchParams"
              :module-name="Constants.SNMP_PROPERTY_DEVICE"
              @change="applyCriteria($event, refreshList)"
            />
          </MCol>
          <MCol :size="6" class="!flex justify-end">
            <FlotoLink
              variant="default"
              as-button
              :to="
                getModuleRoute('import-csv-batch', '', {
                  params: {
                    moduleName: Constants.SNMP_PROPERTY,
                  },
                  query: {
                    snmpFieldType: 'scalar',
                  },
                })
              "
            >
              {{ t('import_snmp_property') }}
            </FlotoLink>
            <FlotoLink
              class="mx-2"
              variant="default"
              as-button
              :to="
                getModuleRoute('import-csv-batch', '', {
                  params: {
                    moduleName: Constants.SNMP_PROPERTY_DEVICE,
                  },
                })
              "
            >
              {{ t('import_snmp_device') }}
            </FlotoLink>
            <MButton variant="primary" @click="create">
              {{ t('add_snmp_device') }}
            </MButton>
          </MCol>
        </MRow>
      </template>
      <template v-slot:form-header="{ item }">
        {{ t('value_snmp_device', { value: t(item.id ? 'edit' : 'add') }) }}
      </template>
      <template v-slot:form-items="{ item: SnmpPropertyDevice }">
        <SnmpCustomPropertyForm :form-data="SnmpPropertyDevice" />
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
      <template v-if="hasAssetModule" v-slot:assetTypeId="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.assetTypeId"
            ><FlotoAssetTypePicker text-only :model-value="item.assetTypeId" disabled
          /></span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-if="hasCmdbModule" v-slot:ciTypeId="{ item }">
        <td class="text-ellipsis">
          <span v-if="item.ciTypeId"
            ><FlotoCITypePicker text-only :model-value="item.ciTypeId" disabled
          /></span>
          <span v-else>---</span>
        </td>
      </template>
      <template v-slot:systemOid="{ item, edit }">
        <td class="resource-link">
          <FlotoAnchorLink @click="edit">
            {{ item.systemOid }}
          </FlotoAnchorLink>
        </td>
      </template>
      <template v-slot:actions="{ item, remove, edit }">
        <td class="text-ellipsis">
          <div class="flex justify-left items-center">
            <FlotoDrawer
              :open="currentSelectedItemId === item.id"
              width="65%"
              @hide="currentSelectedItemId = null"
            >
              <template v-slot:title> {{ tc('snmp_device') }}: {{ item.name }} </template>
              <template v-slot:trigger>
                <MButton variant="default" size="small" @click="currentSelectedItemId = item.id">
                  {{ t('add_snmp_property') }}
                </MButton>
              </template>
              <SnmpDevicePropertiesDrawer :device-id="item.id" />
              <template v-slot:actions="{ hide }">
                <MButton id="done-btn" variant="default" @click="hide">
                  {{ t('done') }}
                </MButton>
              </template>
            </FlotoDrawer>
            <MTooltip>
              <template v-slot:trigger>
                <MButton
                  variant="transparent"
                  :shadow="false"
                  class="small-icon-button"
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
              :class="{ invisible: !item.canDelete }"
              :message="t('confirm_delete_item', { item: tc('snmp_device') })"
              @confirm="remove"
            />
          </div>
        </td>
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { usePersistedSearch } from '@/composables/usePersistedSearch'
import { useLicenseComputed } from '@/state/license/helpers'
import { useAssetTypeMethods } from '@/state/asset-type/helpers'
import { useCiTypeMethods } from '@/state/ci-type/helpers'
import Constants from '@constants'
import CloneDeep from 'lodash/cloneDeep'
import SnmpCustomPropertyForm from '../components/snmp-custom-property/snmp-custom-property-form.vue'
import SnmpDevicePropertiesDrawer from '../components/snmp-custom-property/snmp-device-properties/snmp-device-properties-drawer.vue'
import {
  getSnmpPropertyDeviceApi,
  createSnmpPropertyDeviceApi,
  updateSnmpPropertyDeviceApi,
  deleteSnmpPropertyDeviceApi,
} from '../api/snmp-property-device-api'

defineOptions({ name: 'SnmpCustomPropertiesList' })

const { t, tc, __tc } = useI18n()
const { getModuleRoute } = useModules()
const { availableModules } = useLicenseComputed()
const { fetchAssetTypes } = useAssetTypeMethods()
const { fetchCiTypes } = useCiTypeMethods()

// Load asset types and CI types into Pinia so pickers and search bar have data
fetchAssetTypes()
fetchCiTypes()

const currentSelectedItemId = ref(null)
const searchCriterias = ref(usePersistedSearch(Constants.SNMP_PROPERTY_DEVICE))

const hasAssetModule = computed(() => {
  return availableModules.value.indexOf(Constants.ASSET) >= 0
})

const hasCmdbModule = computed(() => {
  return availableModules.value.indexOf(Constants.CMDB) >= 0
})

const tableColumns = computed(() => {
  return [
    { name: t('name'), key: 'name' },
    ...(hasAssetModule.value ? [{ name: tc('asset_type'), key: 'assetTypeId' }] : []),
    ...(hasCmdbModule.value ? [{ name: tc('ci_type'), key: 'ciTypeId' }] : []),
    { name: t('system_oid'), key: 'systemOid' },
    {
      name: tc('action', 2),
      key: 'actions',
      width: '280px',
    },
  ]
})

const getExcludedSearchParams = computed(() => {
  if (hasCmdbModule.value && hasAssetModule.value) {
    return []
  } else if (hasCmdbModule.value) {
    return ['assetTypeId']
  } else if (hasAssetModule.value) {
    return ['ciTypeId']
  } else {
    return []
  }
})

function applyCriteria(searchCriteria, refreshList) {
  searchCriterias.value = searchCriteria
  refreshList()
}

function getSnmpPropertyDevice(limit, offset) {
  const criterias = CloneDeep(searchCriterias.value)
  return getSnmpPropertyDeviceApi(criterias, limit, offset)
}

function createSnmpPropertyDevice(data) {
  const requestData = { ...data, enabled: true }
  return createSnmpPropertyDeviceApi(requestData)
}

function updateSnmpPropertyDevice(data) {
  return updateSnmpPropertyDeviceApi(data)
}

function deleteSnmpPropertyDevice({ id }) {
  return deleteSnmpPropertyDeviceApi(id)
}
</script>
