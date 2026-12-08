<template>
  <FlotoAnchorLink
    :aria-label="t('value_configuration', { value: tc(moduleName) })"
    @click="trigger"
  >
    <slot>
      {{ t('value_configuration', { value: tc(moduleName) }) }}
      <MIcon name="cog" size="lg" class="mx-1" />
    </slot>
    <FlotoDrawerForm
      ref="drawer"
      :open="isDrawerOpen"
      @show="onShow"
      @cancel="cancelAction"
      @submit="handleSubmit"
    >
      <template v-slot:header>
        {{ t('value_configuration', { value: tc(moduleName) }) }}
      </template>
      <FlotoContentLoader :loading="loading">
        <template v-if="moduleName === Constants.ASSET">
          <h6>{{ tc('asset_hardware') }}</h6>
          <MRow class="bg-neutral-lightest px-2 py-2 rounded mb-2">
            <MCol :size="6">
              <FlotoFormItem
                id="hardware-asset-starting-number"
                v-model="formData.hardwareAssetStartingNumber"
                :vid="`${guid}-hardware`"
                :label="`${tc('starting_number')} `"
                :placeholder="`${tc('starting_number')}`"
                type="number"
                :precision="0"
                :rules="startingNumberValidationRules"
              >
                <template v-slot:after-input>
                  <span class="my-4">
                    {{ `${tc('current_asset_number')}:` }}
                    <span>{{ formData.hardwareAssetCurrentNumber }}</span>
                  </span>
                </template>
              </FlotoFormItem>
            </MCol>
            <MCol :size="6">
              <FlotoFormItem
                id="hardware-asset-padding-number"
                v-model="formData.hardwareAssetSequenceNumberPadding"
                :label="`${tc('min_digit_for_asset_id')} `"
                :placeholder="`${tc('min_digit_for_asset_id')}`"
                type="number"
                :rules="validationRules"
                :precision="0"
              />
            </MCol>
          </MRow>
          <h6>{{ tc('asset_software') }}</h6>
          <MRow class="bg-neutral-lightest py-2 px-2 rounded mb-2">
            <MCol :size="6">
              <FlotoFormItem
                id="software-asset-starting-number"
                v-model="formData.softwareAssetStartingNumber"
                :vid="`${guid}-software`"
                :label="`${tc('starting_number')}`"
                :placeholder="`${tc('starting_number')}`"
                type="number"
                :precision="0"
                :rules="startingNumberValidationRules"
              >
                <template v-slot:after-input>
                  <span class="my-4">
                    {{ `${tc('current_asset_number')}:` }}
                    <span>{{ formData.softwareAssetCurrentNumber }}</span>
                  </span>
                </template>
              </FlotoFormItem>
            </MCol>
            <MCol :size="6">
              <FlotoFormItem
                id="software-asset-padding-number"
                v-model="formData.softwareAssetSequenceNumberPadding"
                :label="`${tc('min_digit_for_asset_id')} `"
                :placeholder="`${tc('min_digit_for_asset_id')}`"
                type="number"
                :rules="validationRules"
                :precision="0"
              />
            </MCol>
          </MRow>
          <h6>{{ tc('asset_non_it') }}</h6>
          <MRow class="bg-neutral-lightest px-2 py-2 rounded mb-2">
            <MCol :size="6">
              <FlotoFormItem
                id="nonit-asset-starting-number"
                v-model="formData.nonItAssetStartingNumber"
                :vid="`${guid}-nonIt`"
                :label="`${tc('starting_number')} `"
                :placeholder="`${tc('starting_number')}`"
                type="number"
                :precision="0"
                :rules="startingNumberValidationRules"
              >
                <template v-slot:after-input>
                  <span class="my-4">
                    {{ `${tc('current_asset_number')}:` }}
                    <span>{{ formData.nonItAssetCurrentNumber }}</span>
                  </span>
                </template>
              </FlotoFormItem>
            </MCol>
            <MCol :size="6">
              <FlotoFormItem
                id="non_it-asset-padding-number"
                v-model="formData.nonItAssetSequenceNumberPadding"
                :label="`${tc('min_digit_for_asset_id')} `"
                :placeholder="`${tc('min_digit_for_asset_id')}`"
                type="number"
                :rules="validationRules"
                :precision="0"
              />
            </MCol>
          </MRow>
          <h6>{{ tc('asset_consumable') }}</h6>
          <MRow class="bg-neutral-lightest px-2 py-2 rounded mb-2">
            <MCol :size="6">
              <FlotoFormItem
                id="consumable-asset-starting-number"
                v-model="formData.consumableAssetStartingNumber"
                :vid="`${guid}-consumable`"
                :label="`${tc('starting_number')}`"
                :placeholder="`${tc('starting_number')} `"
                type="number"
                :precision="0"
                :rules="startingNumberValidationRules"
              >
                <template v-slot:after-input>
                  <span class="my-4">
                    {{ `${tc('current_asset_number')}:` }}
                    <span>{{ formData.consumableAssetCurrentNumber }}</span>
                  </span>
                </template>
              </FlotoFormItem>
            </MCol>
            <MCol :size="6">
              <FlotoFormItem
                id="consumable-asset-padding-number"
                v-model="formData.consumableAssetSequenceNumberPadding"
                :label="`${tc('min_digit_for_asset_id')} `"
                :placeholder="`${tc('min_digit_for_asset_id')}`"
                type="number"
                :rules="validationRules"
                :precision="0"
              />
            </MCol>
          </MRow>
        </template>
        <template v-if="moduleName === Constants.CMDB">
          <h6>{{ tc('ci') }}</h6>
          <MRow class="bg-neutral-lightest px-2 py-2 rounded mb-2">
            <MCol :size="6">
              <FlotoFormItem
                id="ci-starting-number"
                v-model="formData.ciStartingNumber"
                :vid="`${guid}-ci`"
                :label="`${tc('starting_number')} `"
                :placeholder="`${tc('starting_number')}`"
                type="number"
                :precision="0"
                :rules="startingNumberValidationRules"
              >
                <template v-slot:after-input>
                  <span class="my-4">
                    {{ `${tc('current_ci_number')}:` }}
                    <span>{{ formData.ciCurrentNumber }}</span>
                  </span>
                </template>
              </FlotoFormItem>
            </MCol>
            <MCol :size="6">
              <FlotoFormItem
                id="ci-padding-number"
                v-model="formData.ciSequenceNumberPadding"
                :label="`${tc('min_digit_for_ci_id')} `"
                :placeholder="`${tc('min_digit_for_ci_id')}`"
                type="number"
                :rules="validationRules"
                :precision="0"
              />
            </MCol>
          </MRow>
        </template>
      </FlotoContentLoader>
      <template v-slot:actions="{ submit, hide }">
        <MButton class="mx-1" :loading="processing" @click="submit">
          {{ t('update') }}
        </MButton>
        <MButton variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { usePreferenceMethods } from '@/state/preference/helpers'
import {
  getTenantPrefrencesApi,
  updateTenantPrefrencesApi,
} from '@/modules/organization/tenant-prefrences-api.js'
import { generateId } from '@/utils/id'

defineOptions({ name: 'AssetConfigDrawer' })

const props = defineProps({
  moduleName: { type: String, required: true },
})

const { t, tc } = useI18n()
const { fetchTenantPreferences } = usePreferenceMethods()

const guid = generateId()
const drawer = ref(null)
const isDrawerOpen = ref(false)
const formData = ref({})
const processing = ref(false)
const loading = ref(true)

const type = computed(() => {
  if (props.moduleName === Constants.CMDB) {
    return 'ci_preference'
  }
  return 'asset_preference'
})

const validationRules = computed(() => {
  return { min_value: 1, max_value: 9 }
})

const startingNumberValidationRules = computed(() => {
  return { min_value: 0, max_value: true }
})

function trigger() {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 250)
}

function cancelAction() {
  isDrawerOpen.value = false
}

function handleSubmit() {
  processing.value = true
  return updateTenantPrefrencesApi(formData.value, type.value)
    .then((data) => {
      formData.value = { ...data }
      fetchTenantPreferences()
      cancelAction()
    })
    .finally(() => (processing.value = false))
}

function getTenantPeference() {
  getTenantPrefrencesApi().then((data) => {
    formData.value = { ...data }
    loading.value = false
  })
}

function onShow() {
  getTenantPeference()
}

// created() equivalent - runs at script setup time
getTenantPeference()
</script>
