<template>
  <AdminPage remove-scroll>
    <FlotoCrudContainer
      ref="list"
      as-table
      prepend-new-item
      :fetch-fn="getTenant"
      :create-fn="addTenant"
      :update-fn="updateTenant"
      :columns="tableColumns"
      class="px-4"
    >
      <template v-slot:add-controls="{ create, refreshList }">
        <MRow class="mb-4" :gutter="0">
          <MCol :size="6">
            <MInput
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
          <MCol :size="6" class="justify-end !flex">
            <MTooltip>
              <template v-slot:trigger>
                <MButton
                  id="refresh-btn"
                  shape="circle"
                  variant="neutral-lighter"
                  :shadow="false"
                  @click="refreshList"
                >
                  <MIcon name="sync" class="cursor-pointer text-neutral-light" />
                </MButton>
              </template>
              {{ tc('refresh') }}
            </MTooltip>
            <MButton id="create-tenant-btn" class="mx-2" variant="primary" @click="create">
              {{ t('create_tenant') }}
            </MButton>
          </MCol>
        </MRow>
      </template>
      <template v-slot:form-header="{ item }">
        {{ t('value_tenant', { value: t(item.id ? 'edit' : 'create') }) }}
      </template>
      <template v-slot:form-items="{ item: tenant, resetForm }">
        <TenantForm :form-data="tenant" :reset-form="resetForm" />
      </template>
      <template v-slot:form-actions="{ submit, cancel, item, processing }">
        <MButton id="update-save-btn" :loading="processing" @click="submit">
          {{ t(item.id ? 'update' : 'save') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="cancel">
          {{ t('cancel') }}
        </MButton>
      </template>
      <template v-slot:subdomain="{ item }">
        <td>
          <Subdomain
            class="mb-5"
            :model-value="item.subdomain"
            :item-style="{ height: '8px' }"
            :can-delete="false"
            :rules="subdomainRules"
            @change="updateSubdomain({ ...item, subdomain: $event })"
          />
        </td>
      </template>
      <template v-slot:userFullName="{ item }">
        <td class="text-ellipsis">{{ item.userFullName || '---' }}</td>
      </template>
      <template v-slot:userEmail="{ item }">
        <td class="text-ellipsis">{{ item.userEmail || '---' }}</td>
      </template>
      <template v-slot:companyName="{ item }">
        <td class="text-ellipsis">{{ item.companyName || '---' }}</td>
      </template>
      <template v-slot:contantNumber="{ item }">
        <td class="text-ellipsis">{{ item.contantNumber || '---' }}</td>
      </template>
      <template v-slot:timezone="{ item }">
        <td class="text-ellipsis">{{ item.timezone || '---' }}</td>
      </template>
      <template v-slot:isDefault="{ item }">
        <td class="text-ellipsis">{{ tc(`asset_enum.${item.isDefault}`) || '---' }}</td>
      </template>
      <template v-slot:preferredUrl="{ item }">
        <td class="text-ellipsis">{{ item.preferredUrl || '---' }}</td>
      </template>
      <template v-slot:namedTechnicianCount="{ item }">
        <td class="text-ellipsis">
          {{ `${item.usedNamedTechnicianCount || 0} / ${item.namedTechnicianCount || 0}` }}
        </td>
      </template>
      <template v-slot:concurrentTechnician="{ item }">
        <td class="text-ellipsis">
          {{
            `${item.usedConcurrentTechnicianCount || 0} / ${item.concurrentTechnicianCount || 0}`
          }}
        </td>
      </template>
      <template v-slot:hardwareAssetCount="{ item }">
        <td class="text-ellipsis">
          {{ `${item.usedHardwareAssetCount || 0} / ${item.hardwareAssetCount || 0}` }}
        </td>
      </template>
      <template v-slot:ciCount="{ item }">
        <td class="text-ellipsis">{{ `${item.usedCiCount || 0} / ${item.ciCount || 0}` }}</td>
      </template>
      <template v-slot:otherAssetCount="{ item }">
        <td class="text-ellipsis">
          {{ `${item.usedOtherAssetCount || 0} / ${item.otherAssetCount || 0}` }}
        </td>
      </template>
      <template v-slot:endPointScopeCount="{ item }">
        <td class="text-ellipsis">
          {{ `${item.usedEndpointScopeCount || 0} / ${item.endPointScopeCount || 0}` }}
        </td>
      </template>
      <template v-slot:enabled="{ item }">
        <td class="text-ellipsis">
          <MSwitch
            :checked="item.enabled"
            size="small"
            :disabled="item.isDefault"
            @change="enableDisableTenant({ ...item, enabled: $event })"
          />
        </td>
      </template>
      <template v-slot:actions="{ item, remove, edit }">
        <td class="text-ellipsis">
          <MTooltip>
            <template v-slot:trigger>
              <MIcon name="pencil" class="cursor-pointer text-primary" @click="edit" />
            </template>
            {{ t('edit') }}
          </MTooltip>
          <!-- <FlotoDeleteBtn
          v-if="item.canDelete"
          class="mx-1"
          :message="t('confirm_delete_item', { item: tc('chat_flow') })"
          @confirm="remove"
        /> -->
        </td>
      </template>
    </FlotoCrudContainer>
    <FlotoConfirmModal
      :open="showEnableDisableModal"
      prevent-auto-close-on-confirm
      :processing="loading"
      @cancel="showEnableDisableModal = false"
      @confirm="handleEnableDisableAction"
    >
      <template v-slot:icon>
        <MIcon name="question" class="w-full text-primary" size="2x" />
      </template>
      <template v-slot:message>
        {{
          t('confirm_enable_disable_tenant', {
            resource: enableDisableData.enabled === true ? tc('enable') : tc('disable'),
          })
        }}
      </template>
    </FlotoConfirmModal>
    <FlotoConfirmModal
      :open="showEditSubdomainModal"
      prevent-auto-close-on-confirm
      :processing="loading"
      @cancel="showEditSubdomainModal = false"
      @confirm="handleEditSubdomainAction"
    >
      <template v-slot:icon>
        <MIcon name="question" class="w-full text-primary" size="2x" />
      </template>
      <template v-slot:message>
        {{ tc('confirm_edit_subdomain') }}
      </template>
    </FlotoConfirmModal>
  </AdminPage>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { useLicenseComputed } from '@/state/license/helpers'
import {
  getTenantApi,
  createTenantApi,
  updateTenantApi,
  enableDisableTenantApi,
  updateSubdomainApi,
} from '../tenant-management-api'
import TenantForm from '../components/tenant-form.vue'
import Subdomain from '@components/data-picker/subdomain.vue'

defineOptions({ name: 'TenantManagementList' })

const { t, tc } = useI18n()
const { availableModules, license } = useLicenseComputed()

const list = ref(null)
const searchTerm = ref('')
const showEnableDisableModal = ref(false)
const enableDisableData = ref({})
const loading = ref(false)
const showEditSubdomainModal = ref(false)
const subdomain = ref({})

const hasAssetModule = computed(() => availableModules.value.indexOf(Constants.ASSET) >= 0)
const hasCmdbModule = computed(() => availableModules.value.indexOf(Constants.CMDB) >= 0)
const hasPatchModule = computed(() => availableModules.value.indexOf(Constants.PATCH) >= 0)

const subdomainRules = computed(() => ({
  short_text: true,
  required: true,
  alphanumeric: true,
  lower_case_with_numbers: true,
}))

const tableColumns = computed(() => [
  {
    name: t('sub_domain'),
    key: 'subdomain',
    width: '350px',
    minWidth: '350px',
  },
  {
    name: tc('user_full_name'),
    key: 'userFullName',
    width: '150px',
    minWidth: '150px',
  },
  {
    name: t('user_email'),
    key: 'userEmail',
    width: '150px',
    minWidth: '150px',
  },
  {
    name: tc('company_name'),
    key: 'companyName',
    width: '150px',
    minWidth: '150px',
  },
  {
    name: tc('contact_no'),
    key: 'contantNumber',
    width: '150px',
    minWidth: '150px',
  },
  {
    name: tc('timezone'),
    key: 'timezone',
    width: '150px',
    minWidth: '150px',
  },
  {
    name: tc('default'),
    key: 'isDefault',
    width: '150px',
    minWidth: '150px',
  },
  {
    name: tc('preferred_url'),
    key: 'preferredUrl',
    width: '150px',
    minWidth: '150px',
  },
  ...(license.value.userLicenseType === 'named'
    ? [
        {
          name: t('used_named_technicians_count_technician_count'),
          key: 'namedTechnicianCount',
          width: '150px',
          minWidth: '150px',
        },
      ]
    : []),
  ...(license.value.userLicenseType === 'concurrent'
    ? [
        {
          name: t('concurrent_technicians_count_technician_count'),
          key: 'concurrentTechnician',
          width: '150px',
          minWidth: '150px',
        },
      ]
    : []),
  ...(license.value.userLicenseType === 'named_and_concurrent'
    ? [
        {
          name: t('used_named_technicians_count_technician_count'),
          key: 'namedTechnicianCount',
          width: '150px',
          minWidth: '150px',
        },
        {
          name: t('concurrent_technicians_count_technician_count'),
          key: 'concurrentTechnician',
          width: '150px',
          minWidth: '150px',
        },
      ]
    : []),
  ...(hasAssetModule.value
    ? [
        {
          name: t('used_hardware_asset_count_hardware_asset_count'),
          key: 'hardwareAssetCount',
          width: '150px',
          minWidth: '150px',
        },
        {
          name: t('used_non_it_asset_count_non_it_asset_count'),
          key: 'otherAssetCount',
          width: '150px',
          minWidth: '150px',
        },
      ]
    : []),
  ...(hasCmdbModule.value
    ? [
        {
          name: t('used_ci_count_ci_count'),
          key: 'ciCount',
          width: '150px',
          minWidth: '150px',
        },
      ]
    : []),
  ...(hasPatchModule.value
    ? [
        {
          name: t('used_endpoints_scope_count_endpoints_scope_count'),
          key: 'endPointScopeCount',
          width: '150px',
          minWidth: '150px',
        },
      ]
    : []),
  {
    name: tc('enabled'),
    key: 'enabled',
    width: '150px',
    minWidth: '150px',
  },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '150px',
    minWidth: '150px',
  },
])

function getTenant(limit, offset) {
  return getTenantApi({ name: searchTerm.value }, limit, offset)
}

function addTenant(data) {
  return createTenantApi(data)
}

function updateTenant(data) {
  return updateTenantApi(data)
}

function enableDisableTenant(data) {
  showEnableDisableModal.value = true
  enableDisableData.value = data
}

function updateSubdomain(data) {
  showEditSubdomainModal.value = true
  subdomain.value = data
}

function handleEnableDisableAction() {
  loading.value = true
  return enableDisableTenantApi(enableDisableData.value)
    .then(() => {
      list.value.refresh()
    })
    .finally(() => {
      loading.value = false
      showEnableDisableModal.value = false
    })
}

function handleEditSubdomainAction() {
  loading.value = true
  return updateSubdomainApi(subdomain.value)
    .then(() => {
      list.value.refresh()
    })
    .finally(() => {
      loading.value = false
      showEditSubdomainModal.value = false
    })
}
</script>
