<template>
  <FlotoActionMenuWrapper ref="actionMenuWrapper">
    <MDropdown
      ref="dropdownMenu"
      :open="dropdownOpen"
      @openChange="handleDropdownOpenChange"
      @show="handleShow"
    >
      <template #trigger>
        <MButton id="action-btn" variant="neutral-lighter" :shadow="false" shape="circle">
          <MIcon name="ellipsis-v" size="lg" />
        </MButton>
      </template>

      <template #menu>
        <MMenu ref="menuContainerRef" class="action-menu p-1-5" :selectable="false">
          <MMenuItem
            v-if="!props.disabled && !isContractCancelled"
            @click="handleMenuClick(openCancelContractDrawer)"
          >
            <div id="action-menu-child">
              <MIcon name="times-circle" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">
                {{ t('cancel_contract') }}
              </span>
            </div>
          </MMenuItem>

          <MMenuItem
            v-if="!props.disabled && canRequestSignature"
            id="request-signature"
            @click="handleMenuClick(openRequestSignatureDrawer)"
          >
            <div id="action-menu-child">
              <MIcon name="file-signature" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">{{ t('request_signature') }}</span>
            </div>
          </MMenuItem>

          <MMenuItem>
            <Archive
              :resource-id="props.contract.id"
              :module-name="props.moduleName"
              bind-shortcut
              @trigger="hide"
              @done="handleArchive"
            />
          </MMenuItem>

          <MMenuItem>
            <Print
              :resource-id="props.contract.id"
              :module-name="props.moduleName"
              @trigger="hide"
            />
          </MMenuItem>
        </MMenu>
      </template>
    </MDropdown>

    <!-- Inside the wrapper, not beside it: this component sits in the header's
         flex row, where every extra root earns its own 8px gap. -->
    <CancelContractDrawer
      :show="showCancelContractDrawer"
      :contract="props.contract"
      :update-api="props.updateApi"
      @update:show="showCancelContractDrawer = $event"
      @done="handleCancelContractDone"
    />

    <RequestSignaturePreview
      :show="showRequestSignatureDrawer"
      :module-name="props.moduleName"
      :resource-id="props.contract.id"
      :resource-name="props.contract.name"
      @update:show="showRequestSignatureDrawer = $event"
      @signature-sent="emit('signature-sent')"
    />
  </FlotoActionMenuWrapper>
</template>

<script setup>
import { ref, computed } from 'vue'
import Print from './action-menu-items/print.vue'
import Archive from './action-menu-items/archive.vue'
import CancelContractDrawer from './action-menu-items/cancel-contract-drawer.vue'
import RequestSignaturePreview from '@/modules/ticket/components/action-menu-items/request-signature-preview.vue'
import { usePreferenceComputed } from '@/state/preference'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'ActionMenu',
})

// props
const props = defineProps({
  moduleName: { type: String, required: true },
  contract: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, default: undefined },
})

// emits
const emit = defineEmits(['archive', 'refresh', 'signature-sent'])

// composables
const { t } = useI18n()

// refs
const actionMenuWrapper = ref(null)
const dropdownMenu = ref(null)
const menuContainerRef = ref(null)
const dropdownOpen = ref(false)

// drawer state
const showCancelContractDrawer = ref(false)
const showRequestSignatureDrawer = ref(false)

// permissions
const { myAllowedModules } = usePreferenceComputed()
const canRequestSignature = computed(() =>
  myAllowedModules.value.includes(`${props.moduleName}.digital_signature.request`)
)

// computed
const isContractCancelled = computed(() => props.contract.contractStatus === 'cancelled')

// methods
function hide() {
  dropdownOpen.value = false
}

function handleDropdownOpenChange(open) {
  dropdownOpen.value = open
}

function handleArchive() {
  emit('archive')
}

function handleShow() {
  actionMenuWrapper.value?.updateMenuItems({
    ...props,
    hide,
    handleArchive,
    handleShow,
  })
}

// ✅ universal menu click handler (same pattern as ticket module)
function handleMenuClick(fn) {
  hide()
  fn?.()
}

// drawer opening functions
function openCancelContractDrawer() {
  showCancelContractDrawer.value = true
}

function openRequestSignatureDrawer() {
  showRequestSignatureDrawer.value = true
}

// drawer event handlers
function handleCancelContractDone() {
  showCancelContractDrawer.value = false
  emit('refresh')
}
</script>
