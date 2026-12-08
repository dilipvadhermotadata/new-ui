<template>
  <FlotoForm ref="formRef" @submit="handleFormSubmitted">
    <MRow :gutter="0">
      <MCol :size="12">
        <MRow :gutter="0" class="flex-1">
          <MCol :size="12">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem
                  id="name-input"
                  v-model="formValue.displayName"
                  auto-focus
                  :label="tc('name')"
                  :placeholder="tc('name')"
                  rules="required|short_text"
                  :disabled="disabled"
                />
              </MCol>
              <MCol>
                <FlotoFormItem
                  :model-value="formValue.osPlatform"
                  :label="t('os_platform')"
                  rules="required"
                >
                  <FlotoDropdownPicker
                    :model-value="formValue.osPlatform"
                    as-input
                    :options="packageOsPlatformOptions()"
                    :allow-clear="false"
                    :disabled="packages.canEdit"
                    @update:model-value="handleTypeChange"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="12">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem
                  id="description-input"
                  v-model="formValue.description"
                  type="textarea"
                  :rows="2"
                  :label="tc('description')"
                  :placeholder="tc('description')"
                  rules="description"
                  :disabled="disabled"
                />
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="4">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem
                  id="architecture-picker"
                  :model-value="formValue.osArchitecture"
                  :label="tc('architecture')"
                  :rules="architectureValidation"
                >
                  <ArchitecturePicker
                    v-model="formValue.osArchitecture"
                    :hidden-options="['none', 'all']"
                    as-input
                    :disabled="disabled"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="4">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem
                  id="version-input"
                  v-model="formValue.version"
                  :label="tc('version')"
                  :placeholder="tc('version')"
                  :disabled="disabled"
                />
              </MCol>
            </MRow>
          </MCol>

          <MCol :size="4">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem id="vendor-picker" :label="tc('vendor')">
                  <VendorPicker v-model="formValue.vendorId" :disabled="disabled" />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="12">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <h5>{{ t('package_details') }}</h5>
                <MDivider class="mt-0" />
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="12">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem id="packages-type" :label="t('package_type')">
                  <MRadioGroup
                    v-model="formValue.fileType"
                    as-button
                    :options="packageFileType"
                    :disabled="disabled"
                    @change="handleFileTypeChange"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
          <MCol :size="12">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem id="packages-location" :label="t('package_location')">
                  <MRadioGroup
                    v-model="formValue.fileLocation"
                    as-button
                    :options="packagesLocationTypeOptions()"
                    :disabled="disabled"
                    @change="handleFileLocationChange"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
          <MCol v-if="formValue.fileLocation === 'shared_directory'" :size="12">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem
                  id="shared-drive-file-path"
                  :model-value="formValue.sharedDriveFilePathSet"
                  :label="tc('shared_drive_file_path')"
                  rules="required"
                >
                  <SharedDirectoryPaths
                    v-model="formValue.sharedDriveFilePathSet"
                    :disabled="disabled"
                    :max-row="(formValue.sharedDriveFilePathSet || []).length > 0 ? true : false"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
          <MCol v-if="formValue.fileLocation === 'local_computer'" :size="12">
            <MRow :gutter="0">
              <MCol class="mx-2">
                <FlotoFormItem
                  id="upload-package"
                  :model-value="formValue.files"
                  :label="t('upload_package')"
                  rules="required"
                >
                  <FlotoAttachment
                    :key="renderCount"
                    v-model="formValue.files"
                    upload-api="/api/upload/bigdeliverable"
                    ignore-preference-validation
                    :allowed-extensions="allowedExtensionsforPackage"
                    :disabled="disabled"
                    :max-files="1"
                  />
                </FlotoFormItem>
              </MCol>
            </MRow>
          </MCol>
          <template v-if="formValue.fileType === 'msi'">
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <h5>{{ tc('msi_msp_installation') }}</h5>
                  <MDivider class="mt-0" />
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="4">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="msp-file-name-input"
                    v-model="formValue.installationAction.mspFileName"
                    vid="mspInstall"
                    :label="t('msi_msp_file_name')"
                    :placeholder="t('msi_msp_file_name')"
                    rules="required|short_text"
                    :disabled="disabled"
                  />
                </MCol>
              </MRow>
            </MCol>
            <!-- <MCol :size="4">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    v-model="formValue.installationAction.mstFileName"
                    rules="max:255"
                    vid="mstInstall"
                    :label="$t('mst_file_name')"
                    :placeholder="
                      $t('mst_file_name')
                    "
                    :disabled="disabled"
                  />
                </MCol>
              </MRow>
            </MCol> -->
            <MCol :size="4">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="properties-arguments-input"
                    v-model="formValue.installationAction.mspArguments"
                    :rules="mspArgumentsValidation"
                    vid="propertyInstall"
                    :label="tc('property_argument', 2)"
                    :placeholder="tc('property_argument', 2)"
                    :disabled="disabled"
                  />
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <h5>{{ tc('msi_msp_uninstallation') }}</h5>
                  <MDivider class="mt-0" />
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="4">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="msp-file-name-input-2"
                    v-model="formValue.unInstallationAction.mspFileName"
                    vid="mspUninstall"
                    :label="tc('msi_msp_file_name')"
                    :placeholder="tc('msi_msp_file_name')"
                    rules="required|short_text"
                    :disabled="disabled"
                  />
                </MCol>
              </MRow>
            </MCol>
            <!-- <MCol :size="4">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    v-model="formValue.unInstallationAction.mstFileName"
                    rules="max:255"
                    vid="mstUninstall"
                    :label="$t('mst_file_name')"
                    :placeholder="
                      $t('mst_file_name')
                    "
                    :disabled="disabled"
                  />
                </MCol>
              </MRow>
            </MCol> -->
            <MCol :size="4">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem
                    id="properties-arguments-input-2"
                    v-model="formValue.unInstallationAction.mspArguments"
                    :rules="mspArgumentsValidation"
                    vid="propertyUninstall"
                    :label="tc('property_argument', 2)"
                    :placeholder="tc('property_argument', 2)"
                    :disabled="disabled"
                  />
                </MCol>
              </MRow>
            </MCol>
          </template>
          <template v-if="formValue.fileType === 'exe'">
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <h5>{{ tc('exe_installation') }}</h5>
                  <MDivider class="mt-0" />
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol :size="12" class="mx-2 relative">
                  <FlotoFormItem
                    id="command-argument-input"
                    v-model="formValue.installationAction.commandWithArguments"
                    vid="exeCommandInstall"
                    :label="t('command_argument')"
                    :placeholder="t('command_argument')"
                    rules="required|subject"
                    :disabled="disabled"
                  />
                  <div
                    class="text-secondary-red font-thin md-text-xs"
                    :style="
                      isRtl
                        ? { position: 'absolute', left: '0', top: '0' }
                        : { position: 'absolute', right: '0', top: '0' }
                    "
                  >
                    {{ commandNote }}
                  </div>
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <h5>{{ tc('exe_uninstallation') }}</h5>
                  <MDivider class="mt-0" />
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol :size="12" class="mx-2">
                  <FlotoFormItem
                    id="command-argument-input-2"
                    v-model="formValue.unInstallationAction.commandWithArguments"
                    vid="exeCommandUninstall"
                    :label="t('command_argument')"
                    :placeholder="t('command_argument')"
                    rules="required|subject"
                    :disabled="disabled"
                  />
                  <div
                    class="text-secondary-red font-thin md-text-xs"
                    :style="
                      isRtl
                        ? { position: 'absolute', left: '0', top: '0' }
                        : { position: 'absolute', right: '0', top: '0' }
                    "
                  >
                    {{ commandNote }}
                  </div>
                </MCol>
              </MRow>
            </MCol>
          </template>
          <template v-if="formValue.fileType === 'script'">
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <h5>{{ tc('script_execution') }}</h5>
                  <MDivider class="mt-0" />
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol :size="12" class="mx-2 relative">
                  <FlotoFormItem
                    id="command-argument-input-3"
                    v-model="formValue.installationAction.commandWithArguments"
                    vid="scriptCommandInstall"
                    :label="commandLabel"
                    :placeholder="commandLabel"
                    :rules="commandArgumentValidation"
                    :disabled="disabled"
                  />
                  <div
                    class="text-secondary-red font-thin md-text-xs"
                    :style="
                      isRtl
                        ? { position: 'absolute', left: '0', top: '0' }
                        : { position: 'absolute', right: '0', top: '0' }
                    "
                  >
                    {{ commandNote }}
                  </div>
                </MCol>
              </MRow>
            </MCol>
          </template>
          <template v-if="formValue.fileType === 'application'">
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <h5>{{ tc('application_installation') }}</h5>
                  <MDivider class="mt-0" />
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol :size="12" class="mx-2 relative">
                  <FlotoFormItem
                    id="command-argument-input"
                    v-model="formValue.installationAction.commandWithArguments"
                    vid="applicationCommandInstall"
                    :label="commandLabel"
                    :placeholder="commandLabel"
                    rules="subject"
                    :disabled="disabled"
                  />
                  <div
                    class="text-secondary-red font-thin md-text-xs"
                    :style="
                      isRtl
                        ? { position: 'absolute', left: '0', top: '0' }
                        : { position: 'absolute', right: '0', top: '0' }
                    "
                  >
                    {{ commandNote }}
                  </div>
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <h5>{{ tc('application_uninstallation') }}</h5>
                  <MDivider class="mt-0" />
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol :size="12" class="mx-2">
                  <FlotoFormItem
                    id="command-argument-input-2"
                    v-model="formValue.unInstallationAction.commandWithArguments"
                    vid="applicationCommandUninstall"
                    :label="commandLabel"
                    :placeholder="commandLabel"
                    :rules="{
                      required: formValue.osPlatform === 'mac' ? true : false,
                      subject: true,
                    }"
                    :disabled="disabled"
                  />
                  <div
                    class="text-secondary-red font-thin md-text-xs"
                    :style="
                      isRtl
                        ? { position: 'absolute', left: '0', top: '0' }
                        : { position: 'absolute', right: '0', top: '0' }
                    "
                  >
                    {{ commandNote }}
                  </div>
                </MCol>
              </MRow>
            </MCol>
          </template>
          <template v-if="formValue.fileType === 'zip'">
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <h5>{{ tc('zip_installation') }}</h5>
                  <MDivider class="mt-0" />
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol :size="12" class="mx-2 relative">
                  <FlotoFormItem
                    id="command-argument-input-3"
                    v-model="formValue.installationAction.commandWithArguments"
                    vid="zipCommandInstall"
                    :label="commandLabel"
                    :placeholder="commandLabel"
                    :rules="commandArgumentValidation"
                    :disabled="disabled"
                  />
                  <div
                    class="text-secondary-red font-thin md-text-xs"
                    :style="
                      isRtl
                        ? { position: 'absolute', left: '0', top: '0' }
                        : { position: 'absolute', right: '0', top: '0' }
                    "
                  >
                    {{ commandNote }}
                  </div>
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <h5>{{ tc('zip_uninstallation') }}</h5>
                  <MDivider class="mt-0" />
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol :size="12" class="mx-2 relative">
                  <FlotoFormItem
                    id="command-argument-input-3"
                    v-model="formValue.unInstallationAction.commandWithArguments"
                    vid="zipCommandUninstall"
                    :label="commandLabel"
                    :placeholder="commandLabel"
                    :rules="commandArgumentValidation"
                    :disabled="disabled"
                  />
                  <div
                    class="text-secondary-red font-thin md-text-xs"
                    :style="
                      isRtl
                        ? { position: 'absolute', left: '0', top: '0' }
                        : { position: 'absolute', right: '0', top: '0' }
                    "
                  >
                    {{ commandNote }}
                  </div>
                </MCol>
              </MRow>
            </MCol>
          </template>
          <template v-if="formValue.osPlatform === 'windows'">
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <h5>{{ tc('pre_deployment') }}</h5>
                  <MDivider class="mt-0" />
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem id="pre-installation-action-input">
                    <PrePostInstallationInput
                      v-model="formValue.installationAction.preInstallationAction"
                      action-type="pre_installation"
                    >
                      <template v-slot:button-title>
                        <span>
                          {{ tc('add_pre_deployment_action') }}
                        </span>
                      </template>
                    </PrePostInstallationInput>
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <h5>{{ tc('post_deployment') }}</h5>
                  <MDivider class="mt-0" />
                </MCol>
              </MRow>
            </MCol>
            <MCol :size="12">
              <MRow :gutter="0">
                <MCol class="mx-2">
                  <FlotoFormItem id="post-installation-action-input">
                    <PrePostInstallationInput
                      v-model="formValue.installationAction.postInstallationAction"
                      action-type="post_installation"
                    >
                      <template v-slot:button-title>
                        <span>
                          {{ tc('add_post_deployment_action') }}
                        </span>
                      </template>
                    </PrePostInstallationInput>
                  </FlotoFormItem>
                </MCol>
              </MRow>
            </MCol>
          </template>
        </MRow>
      </MCol>
    </MRow>
    <MDivider class="mt-0" />
    <template v-slot:submit>
      <span />
    </template>
  </FlotoForm>
  <FlotoConfirmModal
    :open="showOsPlatformConfirmModal"
    @confirm="confirmOsPlatformChange"
    @cancel="cancelOsPlatformChange"
  >
    <template #icon>
      <MIcon name="exclamation-triangle" class="w-full text-secondary-orange" size="2x" />
    </template>
    <template #message>
      {{ t('os_platform_change_warning') }}
    </template>
  </FlotoConfirmModal>
</template>

<script setup>
import { ref, computed } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import ArchitecturePicker from '@/components/data-picker/architecture-picker.vue'
import VendorPicker from '@/components/data-picker/vendor-picker.vue'
import SharedDirectoryPaths from './shared-directory-paths.vue'
import PrePostInstallationInput from './pre-post-installation-input.vue'
import {
  packageFileTypeOptions,
  packagesLocationTypeOptions,
  packageOsPlatformOptions,
} from '../../helpers/option-map'

defineOptions({ name: 'PackagesForm' })

const props = defineProps({
  modelValue: {
    type: Object,
    default() {
      return {}
    },
  },
  defaultValue: {
    type: Object,
    default() {
      return {}
    },
  },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['submit', 'update:modelValue'])

const { t, tc } = useI18n()
const { isRtl } = useAuthComputed()

const commandNote = tc('command_note')

const packages = ref(CloneDeep(Object.assign({ ...props.defaultValue }, props.modelValue)))
const renderCount = ref(1)
const pendingOsPlatform = ref(null)
const showOsPlatformConfirmModal = ref(false)

const formRef = ref(null)

const formValue = computed({
  get() {
    return packages.value
  },
  set(value) {
    packages.value = { ...value }
    emit('update:modelValue', packages.value)
  },
})

const packageFileType = computed(() => {
  if (formValue.value.osPlatform === 'windows') {
    return packageFileTypeOptions().filter(
      (f) => ['msi', 'exe', 'script', 'zip'].indexOf(f.value) >= 0
    )
  } else if (formValue.value.osPlatform === 'mac' || formValue.value.osPlatform === 'unix') {
    return packageFileTypeOptions().filter(
      (f) => ['script', 'application', 'zip'].indexOf(f.value) >= 0
    )
  } else {
    return packageFileTypeOptions()
  }
})

const mspArgumentsValidation = computed(() => {
  const rules = {
    max: 255,
  }
  const ext = (formValue.value.files || []).map((f) => (f.realName || '').split('.').pop())
  rules.required = ext.indexOf('zip') >= 0
  return rules
})

const architectureValidation = computed(() => {
  const rules = {}
  if (formValue.value.fileType !== 'script') {
    rules.required = true
  }
  return rules
})

const commandArgumentValidation = computed(() => {
  const rules = { subject: true }
  if (formValue.value.fileType !== 'script') {
    rules.required = true
  }
  return rules
})

const commandLabel = computed(() => {
  return formValue.value.osPlatform === 'windows' || formValue.value.fileType === 'application'
    ? t('command_argument')
    : tc('command')
})

const allowedExtensionsforPackage = computed(() => {
  switch (formValue.value.osPlatform) {
    case 'windows':
      switch (formValue.value.fileType) {
        case 'msi':
          return ['msi', 'msp']
        case 'exe':
          return ['exe']
        case 'script':
          return ['bat', 'vbs', 'ps1']
        case 'zip':
          return ['zip']
        default:
          return []
      }
    case 'mac':
      switch (formValue.value.fileType) {
        case 'script':
          return ['sh']
        case 'application':
          return ['dmg', 'pkg']
        case 'zip':
          return ['zip', 'tbz', 'tgz']
        default:
          return []
      }
    case 'unix':
      switch (formValue.value.fileType) {
        case 'application':
          return ['rpm', 'deb']
        case 'script':
          return ['sh']
        case 'zip':
          return ['tar', 'gz', 'zip']
        default:
          return []
      }
    default:
      return packageFileTypeOptions()
  }
})

function handleTypeChange(change) {
  pendingOsPlatform.value = change
  showOsPlatformConfirmModal.value = true
}

function confirmOsPlatformChange() {
  showOsPlatformConfirmModal.value = false
  const defaultData = CloneDeep(props.defaultValue)
  formValue.value = {
    ...defaultData,
    displayName: formValue.value.displayName,
    osPlatform: pendingOsPlatform.value,
    fileType: pendingOsPlatform.value === 'windows' ? 'msi' : 'script',
  }
  pendingOsPlatform.value = null
}

function cancelOsPlatformChange() {
  showOsPlatformConfirmModal.value = false
  pendingOsPlatform.value = null
}

function handleFileTypeChange() {
  formValue.value = {
    ...formValue.value,
    files: [],
    sharedDriveFilePathSet: [],
    installationAction: {
      commandWithArguments: undefined,
    },
    unInstallationAction: {
      commandWithArguments: undefined,
    },
  }
  renderCount.value++
}

function handleFileLocationChange() {
  formValue.value = {
    ...formValue.value,
    files: [],
    sharedDriveFilePathSet: [],
  }
}

function handleFormSubmitted() {
  emit('submit', formValue.value)
}

function submit() {
  formRef.value.submit()
}

defineExpose({ submit })
</script>
