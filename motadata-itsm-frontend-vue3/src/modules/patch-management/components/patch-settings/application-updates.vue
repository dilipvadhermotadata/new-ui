<template>
  <FlotoContentLoader :loading="false">
    <FlotoForm layout="vertical" @submit="handleSubmit">
      <div
        class="h3-div flex items-center justify-between mb-0 mt-4 font-semibold header-section-m"
      >
        {{ t('third_party_settings') }}
        <InstallationBehaviourDrawer />
      </div>

      <MCollapse
        :active-key="formData.thirdPartyPatchEnabled ? 'thirdPartyPatch' : null"
        class="collapse-menu !mt-2"
        @change="handleCollapseChange"
      >
        <MCollapsePanel key="thirdPartyPatch">
          <template #header>
            <span class="mb-0 flex items-center text-light">
              {{ tc('activate_the_settings_for_third_party_application_patching_preferences') }}
              <small class="ml-auto mr-6">
                <span @click.stop>
                  <MSwitch
                    id="enable-switch"
                    :checked="formData.thirdPartyPatchEnabled"
                    size="small"
                    @change="(val) => (formData.thirdPartyPatchEnabled = val)"
                  />
                </span>
              </small>
            </span>
          </template>

          <div style="row-gap: 10px">
            <FlotoFormItem v-if="formData.thirdPartyPatchEnabled">
              <ThirdPartyApplicationComponent
                v-model="formData.thirdPartyApplications"
                @change="handleThirdPartyApplicationsChange"
              />
            </FlotoFormItem>
          </div>
        </MCollapsePanel>
      </MCollapse>
      <template v-slot:submit>
        <div class="flex justify-end pb-4">
          <MButton id="update-btn" type="submit" :loading="processing">
            {{ t('update') }}
          </MButton>
          <FlotoLink id="cancel-btn" :to="getModuleRoute('admin')" as-button variant="default">
            {{ t('cancel') }}
          </FlotoLink>
        </div>
      </template>
    </FlotoForm>
  </FlotoContentLoader>
</template>
<script setup>
import { ref, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import ThirdPartyApplicationComponent from './third-party-application-component.vue'
import InstallationBehaviourDrawer from './installation-behaviour-drawer.vue'
import { getPatchDetailsApi, updatePatchApi } from '../../patch-management-api'

defineOptions({ name: 'ApplicationUpdates' })

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()

const processing = ref(false)
const formData = reactive({})

function handleCollapseChange(activeKeys) {
  const isCollapsed = activeKeys && activeKeys.includes('thirdPartyPatch')
  Object.assign(formData, {
    thirdPartyPatchEnabled: isCollapsed || false,
  })
}

function handleThirdPartyApplicationsChange(applicationIds) {
  Object.assign(formData, {
    thirdPartyApplications: applicationIds || [],
  })
}

function handleSubmit() {
  processing.value = true
  updatePatchApi(formData)
    .then((data) => {
      Object.assign(formData, data)
    })
    .finally(() => (processing.value = false))
}

// created
getPatchDetailsApi().then((data) => {
  Object.assign(formData, {
    ...data,
    thirdPartyApplications: data.thirdPartyApplications || [],
  })
})
</script>
