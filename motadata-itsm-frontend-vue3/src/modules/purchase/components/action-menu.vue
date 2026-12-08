<template>
  <FlotoActionMenuWrapper ref="actionMenuWrapper">
    <MDropdown @show="handleShow" :open="dropdownOpen" @openChange="handleDropdownVisibleChange">
      <template v-slot:trigger>
        <MButton
          id="action-btn"
          variant="neutral-lighter"
          shape="circle"
          :shadow="false"
          :aria-label="t('more_actions')"
        >
          <MIcon name="lucide-more-vertical" class="text-light" size="xl" />
        </MButton>
      </template>
      <template v-slot:menu>
        <MMenu ref="menuContainerRef" class="action-menu p-1-5" :selectable="false">
          <MMenuItem
            v-if="
              !disabled && purchaseStatus === statusName['generated'] && hasCreateApprovalPermission
            "
            id="ask-for-approval"
            @click="handleMenuClick(openApprovalDrawer)"
          >
            <div id="action-menu-child">
              <MIcon name="my-approval" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">{{ t('ask_for_approval') }}</span>
            </div>
          </MMenuItem>
          <MMenuItem
            v-if="!disabled && canRequestSignature"
            id="request-signature"
            @click="handleMenuClick(openRequestSignatureDrawer)"
          >
            <div id="action-menu-child">
              <MIcon name="file-signature" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">{{ t('request_signature') }}</span>
            </div>
          </MMenuItem>
          <MMenuItem
            v-if="!disabled && purchaseStatus === statusName['approved']"
            id="order-po"
            @click="handleMenuClick(openOrderPODrawer)"
          >
            <div id="action-menu-child">
              <MIcon name="bags-shopping" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">{{ `${t('order_po')}` }}</span>
            </div>
          </MMenuItem>
          <MMenuItem
            v-if="
              !disabled &&
              (purchaseStatus === statusName['ordered'] ||
                purchaseStatus === statusName['partially_received'])
            "
            @click="handleMenuClick(openReceiveItemDrawer)"
          >
            <div>
              <MIcon name="hand-receiving" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">
                {{ tc('receive_item', 2) }}
              </span>
            </div>
          </MMenuItem>

          <MMenuItem
            v-if="
              purchaseStatus === statusName['closed'] || purchaseStatus === statusName['cancelled']
            "
          >
            <Archive
              :resource-id="purchase.id"
              :module-name="moduleName"
              @trigger="hide"
              @done="handleArchive"
            />
          </MMenuItem>
          <!-- Print is a plain download link and never emits trigger/done, so close on the row click -->
          <MMenuItem id="print" @click="hide">
            <Print :resource="purchase" :module-name="moduleName" />
          </MMenuItem>
        </MMenu>
      </template>
    </MDropdown>

    <!-- Inside the wrapper, not beside it: this component is dropped straight
         into the header's flex row, where every extra root would earn its own
         8px gap and push the menu button left. -->

    <ApprovalAction
      :show="showApprovalDrawer"
      :module-name="moduleName"
      :parent-id="purchase.id"
      :resource-name="purchase.name"
      @update:show="showApprovalDrawer = $event"
      @done="handleApprovalDone"
    />

    <OrderPODrawer
      :show="showOrderPODrawer"
      :purchase="purchase"
      @update:show="showOrderPODrawer = $event"
      @refresh="emit('refresh')"
    />

    <ReceiveItemDrawer
      ref="receiveItemDrawer"
      :purchase="purchase"
      :price-custom-fields="priceCustomFields"
      @refresh="emit('received-item-changed')"
      @trigger="hide"
    />

    <RequestSignaturePreview
      :show="showRequestSignatureDrawer"
      :module-name="moduleName"
      :resource-id="purchase.id"
      :resource-name="purchase.name"
      @update:show="showRequestSignatureDrawer = $event"
      @signature-sent="emit('signature-sent')"
    />
  </FlotoActionMenuWrapper>
</template>

<script setup>
import { ref, computed } from 'vue'
import Print from './action-menu-items/print.vue'
import ApprovalAction from '@/components/approval/approval-action.vue'
import Archive from './action-menu-items/archive.vue'
import OrderPODrawer from './order-po-drawer.vue'
import ReceiveItemDrawer from './receive-item-drawer.vue'
import RequestSignaturePreview from '@/modules/ticket/components/action-menu-items/request-signature-preview.vue'
import { getPurchaseStatusSystemName } from '../helpers/status'
import { usePreferenceComputed } from '@/state/preference'
import { useI18n } from '@/composables/useI18n'

const props = defineProps({
  moduleName: { type: String, required: true },
  purchase: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, default: undefined },
  purchaseStatus: { type: String, default: undefined },
  priceCustomFields: {
    type: Array,
    default() {
      return []
    },
  },
})

const { t, tc } = useI18n()

const emit = defineEmits([
  'approval-changed',
  'refresh',
  'received-item-changed',
  'archive',
  'signature-sent',
])

const statusName = getPurchaseStatusSystemName

// template refs
const actionMenuWrapper = ref(null)
const menuContainerRef = ref(null)
const receiveItemDrawer = ref(null)
const dropdownOpen = ref(false)
const showApprovalDrawer = ref(false)
const showOrderPODrawer = ref(false)
const showRequestSignatureDrawer = ref(false)

// preferences and permissions
const { myAllowedModules } = usePreferenceComputed()
const hasCreateApprovalPermission = computed(() =>
  myAllowedModules.value.includes(`${props.moduleName}.create.approval`)
)

const canRequestSignature = computed(() =>
  myAllowedModules.value.includes(`${props.moduleName}.digital_signature.request`)
)

function hide() {
  dropdownOpen.value = false
}

function handleArchive() {
  emit('archive')
}

function handleShow() {
  if (actionMenuWrapper.value) {
    actionMenuWrapper.value.updateMenuItems()
  }
}

function handleDropdownVisibleChange(visible) {
  dropdownOpen.value = visible
}

function handleMenuClick(fn) {
  hide()
  fn && fn()
}

function openReceiveItemDrawer() {
  receiveItemDrawer.value && receiveItemDrawer.value.trigger && receiveItemDrawer.value.trigger()
}

function openApprovalDrawer() {
  showApprovalDrawer.value = true
}

function handleApprovalDone() {
  showApprovalDrawer.value = false
  emit('approval-changed')
}

function openOrderPODrawer() {
  showOrderPODrawer.value = true
}

function openRequestSignatureDrawer() {
  showRequestSignatureDrawer.value = true
}
</script>
