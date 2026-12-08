<template>
  <FlotoActionMenuWrapper ref="actionMenuWrapper">
    <MDropdown v-if="!disabled" ref="dropdownMenu" @show="handleShow">
      <template #trigger>
        <MButton id="action-btn" variant="neutral-lighter" :shadow="false" shape="circle">
          <MIcon name="ellipsis-v" size="lg" />
        </MButton>
      </template>
      <template #menu>
        <MMenu ref="menuContainerRef" class="action-menu p-1-5" :selectable="false">
          <!-- Deploy Missing Patch -->
          <MMenuItem v-if="hasPatchLicense && moduleName !== Constants.PACKAGES_COMPUTERS">
            <DeployAction
              :title="`${t('deploy_missing_patch')}`"
              :endpoint-id="computer.id"
              @trigger="hide"
            />
          </MMenuItem>
          <!-- Reboot (backend verb is `restart`; user-facing label stays "Reboot"). Bug 41929. -->
          <MMenuItem>
            <SystemAction
              :resource-id="computer.id"
              :module-name="moduleName"
              :asset="computer"
              icon-name="undo"
              system-action="restart"
              label-key="reboot"
              :fetch-fn="getSystemRebootAction"
              @trigger="hide"
            />
          </MMenuItem>
          <!-- Remove -->
          <MMenuItem>
            <RemoveAction
              :title="tc('remove')"
              :module-name="Constants.COMPUTER"
              @trigger="hide"
              @done="handleRemoveComputer"
            />
          </MMenuItem>
          <!-- Credential (macOS only) -->
          <MMenuItem v-if="isMacEndpoint">
            <FlotoAnchorLink :aria-label="t('credential')" @click="handleCredentialTrigger">
              <MIcon name="key" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">{{ t('credential') }}</span>
            </FlotoAnchorLink>
          </MMenuItem>
        </MMenu>
      </template>
    </MDropdown>
  </FlotoActionMenuWrapper>
  <ConfigureCredential
    ref="configureCredentialRef"
    :admin-user-name="computer.adminUserName"
    :update-api="updateCredential"
    @done="handleCredentialDone"
  />
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import DeployAction from '@modules/patch/components/action-menu-items/deploy-action.vue'
import RemoveAction from '@modules/patch/components/action-menu-items/remove.vue'
import SystemAction from '@/modules/asset/components/action-menu-items/system-action.vue'
import ConfigureCredential from './action-menu-items/configure-credential.vue'
import { getComputerSystemRebootActionApi, scanNowApi, scanVulnerabilityApi } from '../computer-api'
import { getEncryptedPassword } from '@/utils/password'

defineOptions({ name: 'ActionMenu' })

const props = defineProps({
  moduleName: { type: String, required: true },
  computer: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, default: undefined },
  hasPatchLicense: { type: Boolean, default: false },
  hasVulnLicense: { type: Boolean, default: false },
})
const emit = defineEmits(['archive', 'update', 'refresh', 'remove'])

const { t, tc } = useI18n()

const actionMenuWrapper = ref()
const dropdownMenu = ref()
const menuContainerRef = ref()
const configureCredentialRef = ref()

const showVulnScanModal = ref(false)
const vulnScanProcessing = ref(false)
const showPatchScanModal = ref(false)
const patchScanProcessing = ref(false)

function hide() {
  dropdownMenu.value && dropdownMenu.value.hide && dropdownMenu.value.hide()
}
function handleShow() {
  actionMenuWrapper.value &&
    actionMenuWrapper.value.updateMenuItems &&
    actionMenuWrapper.value.updateMenuItems({})
}
function handleRemoveComputer() {
  emit('remove')
}
const isMacEndpoint = computed(
  () => String((props.computer || {}).platform || '').toLowerCase() === 'mac'
)
function updateCredential(change) {
  // Single-endpoint save goes through the endpoint's own update API
  // (PATCH /computer/{id}) — the Endpoint Scopes bulk flow uses
  // /endpointscope/bulk/update instead (see endpoint-scope/bulk-actions.vue).
  // AgentDetailsRest.adminPassword expects the UI-transport-encrypted value,
  // same as updateAdminCredentialApi does for the bulk path.
  const payload = { ...change }
  if ('adminPassword' in payload) {
    payload.adminPassword = getEncryptedPassword(payload.adminPassword)
  }
  return props.updateApi(payload)
}
function handleCredentialDone() {
  emit('refresh')
}
function handleCredentialTrigger() {
  hide()
  setTimeout(() => {
    configureCredentialRef.value?.open?.()
  }, 400)
}
function getSystemRebootAction() {
  // Backend verb is `restart`; `reboot` returns 500 "Invalid parameter reboot." Bug 41929.
  return getComputerSystemRebootActionApi('restart', props.computer.id)
}

// Vulnerability scan
function triggerVulnScan() {
  hide()
  setTimeout(() => {
    showVulnScanModal.value = true
  }, 400)
}
function handleVulnScan() {
  vulnScanProcessing.value = true
  scanVulnerabilityApi(props.computer.id)
    .then(() => {
      emit('refresh')
    })
    .finally(() => {
      showVulnScanModal.value = false
      vulnScanProcessing.value = false
    })
}

// Patch scan
function triggerPatchScan() {
  hide()
  setTimeout(() => {
    showPatchScanModal.value = true
  }, 400)
}
function handlePatchScan() {
  patchScanProcessing.value = true
  scanNowApi(props.computer.id)
    .then(() => {
      emit('refresh')
    })
    .finally(() => {
      showPatchScanModal.value = false
      patchScanProcessing.value = false
    })
}
</script>
