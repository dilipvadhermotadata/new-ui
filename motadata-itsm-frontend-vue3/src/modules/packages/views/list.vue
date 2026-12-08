<template>
  <AdminPage remove-scroll>
    <FlotoCrudContainer
      as-table
      prepend-new-item
      :fetch-fn="getPackages"
      :delete-fn="deletePackages"
      :update-fn="updatePackages"
      :columns="tableColumns"
      class="h-full"
    >
      <template v-slot:add-controls="{ create, refreshList }">
        <MRow class="mb-4 px-4" :gutter="0">
          <MCol :size="10">
            <FlotoSearchBar
              :allow-keywords="false"
              :allow-save-search="false"
              :persist-criteria="true"
              prevent-supported-api
              :module-name="Constants.PACKAGES"
              @change="applyCriteria($event, refreshList)"
            />
          </MCol>
          <MCol :size="2" class="m-align-button">
            <FlotoLink
              id="add-packages-btn"
              as-button
              :to="modulesStore.getModuleRoute('packages', 'create')"
            >
              {{ tc('add_package') }}
            </FlotoLink>
          </MCol>
        </MRow>
      </template>
      <template v-slot:form> <span /> </template>
      <template v-slot:name="{ item }">
        <td class="resource-link">
          <FlotoLink
            :to="
              modulesStore.getModuleRoute('packages', 'edit', {
                params: { id: item.id },
              })
            "
            class="mr-2"
          >
            {{ item.name }}
          </FlotoLink>
        </td>
      </template>
      <template v-slot:version="{ item }">
        <td class="text-ellipsis">
          {{ item.version ? item.version : '---' }}
        </td>
      </template>
      <template v-slot:osArchitecture="{ item }">
        <td class="text-ellipsis">
          {{
            item.osArchitecture
              ? (architectureOptionsLocal.find((o) => o.key === item.osArchitecture) || {}).text
              : '---'
          }}
        </td>
      </template>
      <template v-slot:fileType="{ item }">
        <td class="text-ellipsis">
          {{
            item.fileType
              ? (packageFileTypeOptionsLocal.find((o) => o.value === item.fileType) || {}).text
              : '---'
          }}
        </td>
      </template>
      <template v-slot:vendorId="{ item }">
        <td class="text-ellipsis">
          {{
            item.vendorId !== 0
              ? (vendorList.find((v) => v.id === item.vendorId) || {}).text
              : '---'
          }}
        </td>
      </template>
      <template v-slot:osPlatform="{ item }">
        <td class="text-ellipsis">
          {{
            item.osPlatform
              ? (packageOsPlatformOptionsLocal.find((o) => o.key === item.osPlatform) || {}).text
              : '---'
          }}
        </td>
      </template>
      <template v-slot:actions="{ item, remove }">
        <td class="text-ellipsis">
          <div class="flex flex-1">
            <FlotoLink
              :to="
                modulesStore.getModuleRoute('packages', 'edit', {
                  params: { id: item.id },
                })
              "
            >
              <MTooltip>
                <template v-slot:trigger>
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
              :class="{ invisible: !item.canDelete }"
              :message="t('confirm_delete_item', { item: tc('packages') })"
              @confirm="remove"
            />
          </div>
        </td>
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { ref } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import Constants from '@constants'
import { useI18n } from '@/composables/useI18n'
import { usePersistedSearch } from '@/composables/usePersistedSearch'
import { useModulesStore } from '@/state/modulesStore'
import { getVendorCatalogsApi } from '@/modules/asset-management/api/vendor-catalog-api'
import { architectureOptions } from '@/modules/computer/helpers/options-map'
import { packageFileTypeOptions, packageOsPlatformOptions } from '../helpers/option-map'
import { packagesSearchByApi, deletePackagesApi, updatePackagesApi } from '../packages-api'

defineOptions({ name: 'PackagesList' })

const { t, tc } = useI18n()
const modulesStore = useModulesStore()

const packageFileTypeOptionsLocal = packageFileTypeOptions()
const packageOsPlatformOptionsLocal = packageOsPlatformOptions()
const architectureOptionsLocal = architectureOptions()

const vendorList = ref([])
const searchCriterias = ref(usePersistedSearch(Constants.PACKAGES))
const tableColumns = [
  { name: t('id'), key: 'name' },
  { name: t('name'), key: 'displayName' },
  { name: tc('version'), key: 'version' },
  { name: tc('architecture'), key: 'osArchitecture' },
  { name: t('package_type'), key: 'fileType' },
  { name: tc('vendor'), key: 'vendorId' },
  { name: t('os_platform'), key: 'osPlatform' },
  { name: tc('action', 2), key: 'actions', width: '120px' },
]

function getVendors(ids) {
  getVendorCatalogsApi({ ids }).then((data) => {
    vendorList.value = data.items
  })
}

function applyCriteria(criteria, refreshList) {
  searchCriterias.value = criteria
  refreshList()
}

function getPackages(limit, offset) {
  const criterias = CloneDeep(searchCriterias.value)
  return packagesSearchByApi({ ...criterias }, limit, offset).then((response) => {
    const vendorIds = response.items.map((i) => i.vendorId)
    if (vendorIds.length) {
      getVendors(vendorIds)
    }
    return response
  })
}

function deletePackages({ id }) {
  return deletePackagesApi(id)
}

function updatePackages(data) {
  return updatePackagesApi(data)
}
</script>
