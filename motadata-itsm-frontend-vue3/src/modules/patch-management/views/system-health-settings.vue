<template>
  <AdminPage>
    <div class="flex flex-col flex-1">
      <FlotoForm
        v-if="isEditing"
        style="width: 70%"
        class="px-4"
        layout="vertical"
        @submit="handleSubmit"
      >
        <MRow
          ><MCol class="text-neutral" :size="12">{{ tc('as_highly_vulnerable') }}</MCol></MRow
        >
        <MDivider />
        <MRow
          ><MCol :size="12"
            ><div class="flex flex-1 items-center">
              <FlotoFormItem
                id="highly-vulnerable-critical-severity"
                v-model="formData.highlyVulnerableCriticalPatch"
                :validation-label="tc('value')"
                vid="highlyVulnerableCriticalPatch"
                type="number"
                :precision="0"
                style="width: 100px"
                rules="min_value:0|numeric|max_value:2147483647"
              />
              <div class="flex-1 ml-2 mb-2 pb-2">{{ __t('critical_severity') }}</div>
            </div></MCol
          ></MRow
        >
        <MRow
          ><MCol :size="12"
            ><div class="flex flex-1 items-center">
              <FlotoFormItem
                id="highly-vulnerable-important-severity"
                v-model="formData.highlyVulnerableImportantPatches"
                :validation-label="tc('value')"
                vid="highlyVulnerableImportantPatches"
                type="number"
                :precision="0"
                style="width: 100px"
                rules="min_value:0|numeric|max_value:2147483647"
              />
              <div class="flex-1 ml-2 mb-2 pb-2">{{ __t('important_severity') }}</div>
            </div></MCol
          ></MRow
        >
        <MRow
          ><MCol :size="12"
            ><div class="flex flex-1 items-center">
              <FlotoFormItem
                id="highly-vulnerable-moderate-severity"
                v-model="formData.highlyVulnerableModeratePatch"
                :validation-label="tc('value')"
                type="number"
                vid="highlyVulnerableModeratePatch"
                :precision="0"
                style="width: 100px"
                rules="min_value:0|numeric|max_value:2147483647"
              />
              <div class="flex-1 ml-2 mb-2 pb-2">{{ __t('moderate_severity') }}</div>
            </div></MCol
          ></MRow
        >
        <MRow
          ><MCol :size="12"
            ><div class="flex flex-1 items-center">
              <FlotoFormItem
                id="highly-vulnerable-low-severity"
                v-model="formData.highlyVulnerableLowPatch"
                :validation-label="tc('value')"
                type="number"
                vid="highlyVulnerableLowPatch"
                :precision="0"
                style="width: 100px"
                rules="min_value:0|numeric|max_value:2147483647"
              />
              <div class="flex-1 ml-2 mb-2 pb-2">{{ __t('low_severity') }}</div>
            </div></MCol
          ></MRow
        >
        <MRow
          ><MCol class="text-neutral" :size="12">{{ tc('as_vulnerable') }}</MCol></MRow
        >
        <MDivider />
        <MRow
          ><MCol :size="12"
            ><div class="flex flex-1 items-center">
              <FlotoFormItem
                id="vulnerable-critical-severity"
                v-model="formData.vulnerableCriticalPatch"
                :validation-label="tc('value')"
                type="number"
                vid="vulnerableCriticalPatch"
                :precision="0"
                style="width: 100px"
                rules="min_value:0|numeric|max_value:2147483647"
              />
              <div class="flex-1 ml-2 mb-2 pb-2">{{ __t('critical_severity') }}</div>
            </div></MCol
          ></MRow
        >
        <MRow
          ><MCol :size="12"
            ><div class="flex flex-1 items-center">
              <FlotoFormItem
                id="vulnerable-important-severity"
                v-model="formData.vulnerableImportantPatches"
                :validation-label="tc('value')"
                type="number"
                vid="vulnerableImportantPatches"
                :precision="0"
                style="width: 100px"
                rules="min_value:0|numeric|max_value:2147483647"
              />
              <div class="flex-1 ml-2 mb-2 pb-2">{{ __t('important_severity') }}</div>
            </div></MCol
          ></MRow
        >
        <MRow
          ><MCol :size="12"
            ><div class="flex flex-1 items-center">
              <FlotoFormItem
                id="vulnerable-moderate-severity"
                v-model="formData.vulnerableModeratePatch"
                :validation-label="tc('value')"
                type="number"
                vid="vulnerableModeratePatch"
                :precision="0"
                style="width: 100px"
                rules="min_value:0|numeric|max_value:2147483647"
              />
              <div class="flex-1 ml-2 mb-2 pb-2">{{ __t('moderate_severity') }}</div>
            </div></MCol
          ></MRow
        >
        <MRow
          ><MCol :size="12"
            ><div class="flex flex-1 items-center">
              <FlotoFormItem
                id="vulnerable-low-severity"
                v-model="formData.vulnerableLowPatch"
                :validation-label="tc('value')"
                type="number"
                vid="vulnerableLowPatch"
                :precision="0"
                style="width: 100px"
                rules="min_value:0|numeric|max_value:2147483647"
              />
              <div class="flex-1 ml-2 mb-2 pb-2">{{ __t('low_severity') }}</div>
            </div></MCol
          ></MRow
        >
        <MRow
          ><MCol :size="12"
            ><div class="flex flex-1 items-center">
              <FlotoFormItem :validation-label="tc('value')" vid="onlyApprovedPatch"
                ><MSwitch
                  id="consider-only-approved-patch"
                  :checked="formData.onlyApprovedPatch"
                  size="small"
                  @change="(val) => (formData.onlyApprovedPatch = val)"
              /></FlotoFormItem>
              <div class="flex-1 ml-2 mb-1">{{ __t('consider_only_approved_patch') }}</div>
            </div></MCol
          ></MRow
        >
        <MDivider />
        <template v-slot:submit>
          <div class="text-right">
            <MButton id="update-btn" type="submit" :loading="processing">{{
              tc('update')
            }}</MButton>
            <MButton id="cancel-btn" variant="default" @click="cancelEditing">{{
              tc('cancel')
            }}</MButton>
          </div>
        </template>
      </FlotoForm>
      <SystemHealthSettingsItem
        v-else
        style="width: 70%"
        :settings="formData"
        @edit="isEditing = true"
      />
    </div>
  </AdminPage>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import SystemHealthSettingsItem from '../components/system-health-settings-item.vue'
import { getSystemHealthSettingsApi, updateSystemHealthSettingsApi } from '../patch-management-api'

defineOptions({ name: 'SystemHealthSettings' })

const { tc, __t } = useI18n()

const settings = reactive({})
const processing = ref(false)
const formData = reactive({})
const isEditing = ref(false)

function cancelEditing() {
  isEditing.value = false
  Object.assign(formData, settings)
}

function handleSubmit() {
  processing.value = true
  updateSystemHealthSettings(formData)
    .then(() => {
      isEditing.value = false
    })
    .finally(() => (processing.value = false))
}

function updateSystemHealthSettings(data) {
  return updateSystemHealthSettingsApi(data).then((data) => Object.assign(settings, data))
}

// created
getSystemHealthSettingsApi().then((data) => {
  Object.assign(settings, data)
  Object.assign(formData, data)
})
</script>
