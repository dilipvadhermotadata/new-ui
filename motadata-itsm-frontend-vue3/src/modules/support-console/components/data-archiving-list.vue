<template>
  <div>
    <FlotoModuleTabs
      :model-value="currentModule"
      :available-modules="[
        Constants.REQUEST,
        Constants.PROBLEM,
        Constants.CHANGE,
        Constants.RELEASE,
        Constants.PROJECT,
        Constants.ASSET,
      ]"
      :additional-modules="additionalModules"
      @change="handleModuleChange"
    />
    <template v-if="currentModule === Constants.ASSET">
      <h6 class="text-neutral">{{ __t('change_log_archive_rules') }}</h6>
      <AssetChangeLogArchive />
      <MDivider />
      <h6 class="text-neutral">{{ __t('auto_delete_rdp_recording_rules') }}</h6>
      <RdpConfigOldRecording :key="renderCount" @updated="handleRefresh" />
      <MDivider />
      <h6 class="text-neutral">{{ __t('rdp_event_data_cleanup') }}</h6>
      <CleanRdpRecording :key="renderCount" @updated="handleRefresh" />
      <MDivider />
    </template>
    <template v-else-if="currentModule === Constants.EMAIL">
      <h6 class="text-neutral">{{ __t('incoming_email_audit_auto_purging_rules') }}</h6>
      <AutoPurge :module-name="Constants.EMAIL_INCOMING_ADMIN_AUDIT" />
      <MDivider />
      <h6 class="text-neutral">{{ __t('outgoing_email_audit_auto_purging_rules') }}</h6>
      <AutoPurge :module-name="Constants.EMAIL_OUTGOING_ADMIN_AUDIT" />
      <MDivider />
    </template>
    <template v-else>
      <h6 class="text-neutral">
        {{ t('value_module_auto_archiving_rules', { value: tc(currentModule) }) }}
      </h6>
      <AutoArchive :module-name="currentModule" />
      <MDivider />
      <h6 class="text-neutral">
        {{ t('value_auto_purging_rules', { value: tc(currentModule) }) }}
      </h6>
      <AutoPurge :module-name="currentModule" />
      <MDivider />
    </template>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useLicenseComputed } from '@/state/license/helpers'
import AutoArchive from './auto-archive.vue'
import AutoPurge from './auto-purge.vue'
import AssetChangeLogArchive from './asset-change-log-archive.vue'
import RdpConfigOldRecording from './rdp-config-old-recording.vue'
import CleanRdpRecording from './clean-rdp-recording.vue'

defineOptions({ name: 'DataArchivingList' })

const { t, tc, __t } = useI18n()
const { availableModules } = useLicenseComputed()

const currentModule = ref(Constants.REQUEST)
const renderCount = ref(0)

const hasRequestModule = computed(() => {
  return (availableModules.value || []).indexOf(Constants.REQUEST) >= 0
})

const additionalModules = computed(() => {
  const modules = []
  if (hasRequestModule.value) {
    modules.push({
      moduleName: Constants.EMAIL,
      text: tc('email'),
    })
  }
  return modules.length ? modules : undefined
})

function handleRefresh() {
  renderCount.value++
}

function handleModuleChange(m) {
  if (m === currentModule.value) return
  currentModule.value = m
  handleRefresh()
}
</script>
