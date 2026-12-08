<template>
  <FlotoAnchorLink :aria-label="tc('discovery_setting', 2)" @click="trigger">
    <slot>
      <MTooltip>
        <template v-slot:trigger>
          <MButton shape="circle" variant="neutral-lighter" :shadow="false" class="mx-1">
            <MIcon name="cog" />
          </MButton>
        </template>
        {{ tc('discovery_setting', 2) }}
      </MTooltip>
    </slot>
    <FlotoDrawerForm :open="isDrawerOpen" @submit="handleSubmit" @cancel="cancelAction">
      <template v-slot:header>
        {{ tc('discovery_setting', 2) }}
      </template>

      <MRow>
        <MCol>
          <FlotoFormItem
            id="discovery-running-process"
            class="switch-form-item"
            :label="tc('discovery_running_process')"
          >
            <ConfirmSwitch
              v-model="formData.shouldFetchRunningProcess"
              size="small"
              :confirm="!formData.shouldFetchRunningProcess"
            >
              <template v-slot:message>
                <span>
                  {{ tc('discovery_running_process_warning') }}
                </span>
              </template>
            </ConfirmSwitch>
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow v-if="formData.shouldFetchRunningProcess">
        <MCol>
          <FlotoFormItem
            id="discovery-running-process"
            :model-value="formData.fetchProcessForCITypeIds"
            rules="required|nonzero"
            :label="tc('ci_type')"
          >
            <FlotoCITypePicker
              v-model="formData.fetchProcessForCITypeIds"
              :available-ci-type="[
                getAssetTypeSystemName.server,
                getAssetTypeSystemName.desktops,
                getAssetTypeSystemName.laptops,
              ]"
              :excluded-children-asset-type="getAssetTypeSystemName.chromebook_laptop"
              multiple
              as-input
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow v-if="formData.shouldFetchRunningProcess">
        <MCol>
          <FlotoFormItem id="emails-picker" :label="tc('process_keyword')" class="w-full">
            <FlotoTagsPicker
              v-model="formData.fetchRunningProcessNameList"
              :title="t('add_process_keyword')"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>

      <template v-slot:actions="{ submit, hide }">
        <MButton id="save-btn" :loading="processing" @click="submit">
          {{ tc('save') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import ConfirmSwitch from '@/components/comfirm-switch.vue'
import {
  getTenantPrefrencesApi,
  updateTenantPrefrencesApi,
} from '../../organization/tenant-prefrences-api'
import { usePreferenceMethods } from '@/state/preference/helpers'
import { useCiTypeMethods } from '@/state/ci-type/helpers'
import { getAssetTypeSystemName } from '../../asset/helpers/asset-type'

defineOptions({ name: 'ConfigureDiscoveryDrawer' })

const { t, tc } = useI18n()
const { fetchTenantPreferences } = usePreferenceMethods()
const { fetchCiTypes } = useCiTypeMethods()

fetchCiTypes()

const isDrawerOpen = ref(false)
const processing = ref(false)
const formData = ref({
  fetchProcessForCITypeIds: [],
  fetchRunningProcessNameList: [],
})

watch(
  isDrawerOpen,
  () => {
    if (isDrawerOpen.value) {
      getTenantPrefrencesApi().then((data) => {
        formData.value = { ...data }
      })
    }
  },
  { immediate: true }
)

function trigger() {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
}

function handleSubmit() {
  processing.value = true
  updateTenantPrefrencesApi(formData.value, 'discovery_pattern')
    .then((data) => {
      formData.value = { ...data }
      fetchTenantPreferences()
    })
    .finally(() => {
      processing.value = false
      isDrawerOpen.value = false
    })
}

function cancelAction() {
  isDrawerOpen.value = false
}
</script>
