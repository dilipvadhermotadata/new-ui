<template>
  <MTab position="left" class="h-100 flex-tab admin-hide-tabnav">
    <MTabPane key="manual" class="h-100" :tab="__t('manual_update')">
      <FlotoScrollView>
        <FlotoContentLoader :loading="loading">
          <MRow class="mb-4" :gutter="0">
            <MCol :size="12" class="mb-4">
              <h6 class="text-neutral">{{ __t('manual_update') }}</h6>
              <MDivider class="mt-2 mb-0" />
              <MRow :gutter="0">
                <MCol :size="12">
                  <FlotoForm layout="vertical" @submit="updateRules">
                    <MRow :size="12">
                      <MCol :size="6" class="my-2">
                        <MCheckbox
                          :checked="formData.updateHardwareComponent"
                          @change="formData.updateHardwareComponent = $event"
                        >
                          {{ __t('update_hardware_component') }}
                        </MCheckbox>
                      </MCol>
                      <MCol :size="6" class="my-2">
                        <MCheckbox
                          :checked="formData.updateSoftwareComponent"
                          @change="formData.updateSoftwareComponent = $event"
                        >
                          {{ __t('update_software_component') }}
                        </MCheckbox>
                      </MCol>
                      <MCol :size="6" class="my-2">
                        <MCheckbox
                          :checked="formData.updateUser"
                          @change="formData.updateUser = $event"
                        >
                          {{ __t('update_user') }}
                        </MCheckbox>
                      </MCol>
                      <MCol :size="6" class="my-2">
                        <MCheckbox
                          v-if="
                            hasAssetModule &&
                            myAllowedModules.indexOf('admin.asset_management') >= 0
                          "
                          :checked="formData.askApprovalForHardwareAsset"
                          @change="formData.askApprovalForHardwareAsset = $event"
                        >
                          {{ __t('ask_approvl_for_hardware_asset') }}
                        </MCheckbox>
                      </MCol>
                      <MCol :size="6" class="my-2">
                        <MCheckbox
                          v-if="
                            hasAssetModule &&
                            myAllowedModules.indexOf('admin.asset_management') >= 0
                          "
                          :checked="formData.askApprovalForNonITAsset"
                          @change="formData.askApprovalForNonITAsset = $event"
                        >
                          {{ __t('ask_approvl_for_non_it_asset') }}
                        </MCheckbox>
                      </MCol>
                    </MRow>
                    <MRow>
                      <MDivider />
                    </MRow>
                    <template v-slot:submit>
                      <div class="!flex !justify-end">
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
            </MCol>
          </MRow>
        </FlotoContentLoader>
      </FlotoScrollView>
    </MTabPane>
  </MTab>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useModules } from '@/composables/useModules'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import { useCustomRulesMethods } from '@/state/custom-rules/helpers'
import { assetCustomRulesApi, updateAssetCustomRulesApi } from '../custom-rules-api'

defineOptions({ name: 'AssetCustomRule' })

const props = defineProps({
  status: { type: String, required: true },
  moduleName: { type: String, required: true },
})

const { t, __t } = useI18n()
const { getModuleRoute } = useModules()
const { myAllowedModules } = usePreferenceComputed()
const { availableModules: availableModulesInLicense } = useLicenseComputed()
const { fetchCustomRules } = useCustomRulesMethods()

const loading = ref(true)
const processing = ref(false)
const formData = ref({})

const hasAssetModule = computed(() => {
  return availableModulesInLicense.value.indexOf(Constants.ASSET) >= 0
})

const hasCmdbModule = computed(() => {
  return availableModulesInLicense.value.indexOf(Constants.CMDB) >= 0
})

function updateRules() {
  processing.value = true
  return updateAssetCustomRulesApi(formData.value)
    .then((res) => {
      // Invalidate cached rules so consumers (asset update flow) get fresh data
      fetchCustomRules(props.moduleName, { force: true })
      return res
    })
    .finally(() => (processing.value = false))
}

function getCustomRules() {
  return assetCustomRulesApi().then((data) => {
    loading.value = false
    formData.value = data
  })
}

// created() equivalent
getCustomRules()
</script>

<style lang="less">
.border-color {
  border: 1px dashed var(--border-color);
}
</style>
