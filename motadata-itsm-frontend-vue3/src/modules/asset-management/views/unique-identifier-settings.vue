<template>
  <AdminPage>
    <FlotoContentLoader :loading="loading" skeleton="form">
      <MRow class="px-4 my-4">
        <MCol :size="6">
          <FlotoForm layout="vertical" @submit="handleSubmit">
            <FlotoFormItem
              id="asset_unique_identifier_ssh"
              v-model="formData.assetUniqueIdentifierSshPropKeys"
              :label="`${__t('asset_unique_identifier_ssh')}`"
            >
              <FlotoDropdownPicker
                v-model="formData.assetUniqueIdentifierSshPropKeys"
                as-input
                multiple
                searchable
                :allow-clear="false"
                :options="propKeyOptions"
              />
            </FlotoFormItem>
            <FlotoFormItem
              id="asset_unique_identifier_wmi"
              v-model="formData.assetUniqueIdentifierWmiPropKeys"
              :label="`${__t('asset_unique_identifier_wmi')}`"
            >
              <FlotoDropdownPicker
                v-model="formData.assetUniqueIdentifierWmiPropKeys"
                as-input
                multiple
                searchable
                :allow-clear="false"
                :options="propKeyOptions"
              />
            </FlotoFormItem>
            <FlotoFormItem
              v-if="canConfigureSnmp"
              id="asset_unique_identifier_snmp"
              v-model="formData.assetUniqueIdentifierSnmpPropKeys"
              :label="`${__t('asset_unique_identifier_snmp')}`"
            >
              <FlotoDropdownPicker
                v-model="formData.assetUniqueIdentifierSnmpPropKeys"
                as-input
                multiple
                searchable
                :allow-clear="false"
                :options="snmpPropKeyOptions"
              />
            </FlotoFormItem>
            <MDivider />
            <template v-slot:submit>
              <div class="flex justify-end mb-2">
                <MButton id="update-btn" type="submit" :loading="processing">
                  {{ t('update') }}
                </MButton>
                <FlotoLink
                  id="cancel-btn"
                  :to="getModuleRoute('admin')"
                  as-button
                  variant="default"
                >
                  {{ t('cancel') }}
                </FlotoLink>
              </div>
            </template>
          </FlotoForm>
        </MCol>
      </MRow>
    </FlotoContentLoader>
  </AdminPage>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useModules } from '@/composables/useModules'
import { useLicenseComputed } from '@/state/license/helpers'
import { usePreferenceMethods } from '@/state/preference/helpers'
import {
  getTenantPrefrencesApi,
  updateTenantPrefrencesApi,
} from '@modules/organization/tenant-prefrences-api'

defineOptions({ name: 'UniqueIdentifierSettings' })

const { t, __t } = useI18n()
const { getModuleRoute } = useModules()
const { availableModules } = useLicenseComputed()
const { fetchTenantPreferences } = usePreferenceMethods()

const hasAssetModule = computed(() => availableModules.value.indexOf(Constants.ASSET) >= 0)
const hasCmdbModule = computed(() => availableModules.value.indexOf(Constants.CMDB) >= 0)

// Single source of truth for the SNMP row — the template gate and the submit
// payload must never drift, or a CMDB-only tenant edits a field that is then
// stripped from the PATCH.
const canConfigureSnmp = computed(() => hasAssetModule.value || hasCmdbModule.value)

const propKeyOptions = computed(() => [
  { key: 'hostName', text: __t('host_name') },
  { key: 'serialNumber', text: __t('motherboard_serial_number') },
  {
    key: 'HardwarePropertyGroup.serialNumber',
    text: __t('hardware_property_group_serial_number'),
  },
  { key: 'computerUuid', text: __t('computer_uuid') },
  { key: 'ipAddress', text: __t('ip_address') },
  { key: 'macAddress', text: __t('mac_address') },
])

// SNMP agents cannot report motherboard serial or computer UUID.
const SNMP_UNSUPPORTED_KEYS = ['serialNumber', 'computerUuid']

const formData = reactive({})
const loading = ref(true)
const processing = ref(false)

// An unsupported key that is already saved keeps its option, otherwise the value
// renders blank and the user has no way to clear it.
const snmpPropKeyOptions = computed(() => {
  const selected = formData.assetUniqueIdentifierSnmpPropKeys || []
  return propKeyOptions.value.filter(
    (i) => SNMP_UNSUPPORTED_KEYS.indexOf(i.key) === -1 || selected.indexOf(i.key) >= 0
  )
})

function applyPreferences(data) {
  Object.assign(formData, {
    assetUniqueIdentifierSshPropKeys: data.assetUniqueIdentifierSshPropKeys || [],
    assetUniqueIdentifierWmiPropKeys: data.assetUniqueIdentifierWmiPropKeys || [],
    assetUniqueIdentifierSnmpPropKeys: data.assetUniqueIdentifierSnmpPropKeys || [],
  })
}

// A failed load must still clear the skeleton, and the rejection is consumed
// here because the api client already raises the error notification globally.
getTenantPrefrencesApi()
  .then(applyPreferences)
  .finally(() => (loading.value = false))
  .catch(() => {})

// Narrow PATCH — only the identifier keys, so a stale read of the full
// preference object can never overwrite settings edited elsewhere.
function buildPayload() {
  const payload = {
    assetUniqueIdentifierSshPropKeys: formData.assetUniqueIdentifierSshPropKeys,
    assetUniqueIdentifierWmiPropKeys: formData.assetUniqueIdentifierWmiPropKeys,
  }
  if (canConfigureSnmp.value) {
    payload.assetUniqueIdentifierSnmpPropKeys = formData.assetUniqueIdentifierSnmpPropKeys
  }
  return payload
}

function handleSubmit() {
  processing.value = true
  updateTenantPrefrencesApi(buildPayload(), 'unique_identifier_settings')
    .then((data) => {
      applyPreferences(data)
      fetchTenantPreferences()
    })
    .finally(() => (processing.value = false))
}
</script>
