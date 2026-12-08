<template>
  <!-- admin-side-panel: keeps our px-* off the shell's page-gutter flattening (admin-ui.less). -->
  <div class="admin-side-panel px-2 border-l border-neutral-lighter flex-shrink-0 w-[300px]">
    <MRow :gutter="0" class="px-2 pt-3">
      <MCol>
        <h6 class="text-neutral! !text-lg font-semibold m-0">
          {{ t(guideHeaderKey) }}
        </h6>
      </MCol>
    </MRow>
    <FlotoScrollView suppress-x>
      <div class="px-2">
        <p class="text-neutral-darker text-sm mb-3">
          {{ t(guideDescKey) }}
        </p>

        <MCollapse
          v-model:active-key="activeKeys"
          ghost
          expand-icon-position="end"
          class="imaging-guidelines-collapse"
        >
          <!-- ===== Image Creation Guide ===== -->
          <template v-if="isImage">
            <MCollapsePanel key="prereq" :header="`1. ${t('prerequisites')}`">
              <ul class="text-sm pl-4 mb-0 list-disc">
                <li v-for="key in imagePrereqKeys" :key="key" class="mb-1">{{ t(key) }}</li>
              </ul>
            </MCollapsePanel>

            <MCollapsePanel key="download" :header="`2. ${t('download_imaging_component')}`">
              <p class="text-sm mb-2">
                {{ t('download_imaging_component_note') }}
              </p>
              <ul class="text-sm pl-4 mb-0 list-disc">
                <li class="mb-1">
                  {{ t('download_step_open_links') }}
                  <a
                    :href="downloadLinksUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="text-primary break-all"
                  >
                    {{ t('latest_download_links') }}
                  </a>
                </li>
                <li class="mb-1">{{ t('download_step_navigate_tools') }}</li>
                <li class="mb-1">{{ t('download_step_download_msi') }}</li>
              </ul>
            </MCollapsePanel>

            <MCollapsePanel key="capture" :header="`3. ${t('capture_image')}`">
              <ul class="text-sm pl-4 mb-0 list-disc">
                <li v-for="key in captureStepKeys" :key="key" class="mb-1">{{ t(key) }}</li>
              </ul>
            </MCollapsePanel>
          </template>

          <!-- ===== Deployment Task Guide ===== -->
          <template v-else>
            <MCollapsePanel key="prereq" :header="`1. ${t('prerequisites')}`">
              <ul class="text-sm pl-4 mb-0 list-disc">
                <li v-for="key in deploymentPrereqKeys" :key="key" class="mb-1">{{ t(key) }}</li>
              </ul>
            </MCollapsePanel>

            <MCollapsePanel key="dhcp" :header="`2. ${t('dhcp_tftp_configuration')}`">
              <p class="text-sm mb-2">{{ t('dhcp_tftp_required_note') }}</p>
              <ul class="text-sm pl-4 mb-2 list-disc">
                <li class="mb-1">{{ t('dhcp_option_66') }}</li>
                <li class="mb-1">{{ t('dhcp_option_67') }}</li>
              </ul>
              <p class="text-sm mb-0">{{ t('dhcp_same_machine_note') }}</p>
            </MCollapsePanel>

            <MCollapsePanel key="deploy" :header="`3. ${t('deploy_os_image')}`">
              <ul class="text-sm pl-4 mb-3 list-disc">
                <li v-for="key in deployStepKeys" :key="key" class="mb-1">{{ t(key) }}</li>
              </ul>

              <p class="text-neutral text-sm font-semibold mb-1">1. {{ t('method_a_manual') }}</p>
              <ul class="text-sm pl-4 mb-3 list-disc">
                <li v-for="key in methodAStepKeys" :key="key" class="mb-1">{{ t(key) }}</li>
              </ul>

              <p class="text-neutral text-sm font-semibold mb-1">2. {{ t('method_b_passcode') }}</p>
              <ul class="text-sm pl-4 mb-0 list-disc">
                <li v-for="key in methodBStepKeys" :key="key" class="mb-1">{{ t(key) }}</li>
              </ul>
            </MCollapsePanel>
          </template>
        </MCollapse>
      </div>
    </FlotoScrollView>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'ImagingGuidelines' })

const { t } = useI18n()

const props = defineProps({
  type: {
    type: String,
    default: 'image',
    validator: (value) => ['image', 'deployment'].includes(value),
  },
})

const isImage = computed(() => props.type === 'image')

// Motadata ServiceOps documentation portal — Latest Download Links (Tools section)
const downloadLinksUrl =
  'https://docs.motadata.com/serviceops-docs/setup-and-operations/on-premises-installation/download-links/latest-download-links/#tools'

const guideHeaderKey = computed(() =>
  isImage.value ? 'image_creation_guide' : 'deployment_task_guide'
)
const guideDescKey = computed(() =>
  isImage.value ? 'image_creation_guide_desc' : 'deployment_task_guide_desc'
)

const imagePrereqKeys = [
  'prereq_lan_connected',
  'prereq_poller_running',
  'prereq_pxe_installed_admin',
  'prereq_pxe_folder',
  'prereq_disk_overwrite_warning',
]

const captureStepKeys = [
  'capture_step_shared_folder',
  'capture_step_install_launch',
  'capture_step_create_image',
  'capture_step_wait_wim',
  'capture_step_register_serviceops',
]

const deploymentPrereqKeys = [
  'dprereq_lan_connected',
  'dprereq_pxe_running',
  'dprereq_pxe_folder',
  'dprereq_dhcp_tftp',
  'dprereq_disk_overwrite_warning',
  'dprereq_image_registered',
]

const deployStepKeys = ['deploy_step_pxe_boot', 'deploy_step_osdapp_loads']

const methodAStepKeys = [
  'method_a_step_select_credentials',
  'method_a_step_authenticate',
  'method_a_step_deploy_selected',
]

const methodBStepKeys = [
  'method_b_step_open_task',
  'method_b_step_set_window',
  'method_b_step_share_passcode',
  'method_b_step_enter_passcode',
]

// All sub-sections default to expanded on first open (per spec)
const activeKeys = ref(
  props.type === 'image' ? ['prereq', 'download', 'capture'] : ['prereq', 'dhcp', 'deploy']
)
</script>

<style lang="less" scoped>
.imaging-guidelines-collapse {
  :deep(.ant-collapse-item) {
    > .ant-collapse-header {
      padding: 12px 0 !important;
      font-weight: 500;
      align-items: center;
    }

    &.ant-collapse-item-active > .ant-collapse-header,
    &.ant-collapse-item-active > .ant-collapse-header .ant-collapse-header-text {
      color: var(--primary-contrast-text) !important;
    }

    > .ant-collapse-content > .ant-collapse-content-box {
      padding: 0 0 12px 0 !important;
    }
  }
}
</style>
