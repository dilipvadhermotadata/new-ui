<template>
  <!-- Menu item by default; the sidebar's agent card asks for the shared
       outline button instead. The modal and drawer teleport, so either root works. -->
  <component
    :is="asButton ? 'MButton' : 'FlotoAnchorLink'"
    v-bind="asButton ? { variant: 'outline', size: 'small' } : {}"
    :aria-label="t('scan_now')"
    @click="triggerAction"
  >
    <MIcon name="scan-line" :class="{ 'action-menu-icon': !asButton }" />
    <span :class="asButton ? '' : 'ml-1 action-menu-text'">
      {{ t('scan_now') }}
    </span>
    <FlotoConfirmModal
      :open="showModal"
      prevent-auto-close-on-confirm
      :processing="processing"
      @cancel="showModal = false"
      @confirm="handleConfirmAction"
    >
      <template v-slot:icon>
        <MIcon name="scan-line" class="w-full text-primary" size="2x" />
      </template>
      <template v-slot:message>
        {{
          t('confirm_scan_now', {
            resource: tc(moduleName),
          })
        }}
      </template>
    </FlotoConfirmModal>
    <FlotoDrawer :open="showNetworkSelectionDrawer" @hide="hideDrawer">
      <template v-slot:title> {{ t('add_network') }} </template>
      <MAlert :closable="false" class="my-2" banner type="warning">
        <div>
          {{ t('please_select_to_continue', { resource: tc('network') }) }}
        </div>
      </MAlert>

      <NetworkSelectionList selectable searchable @selection-change="setSelectedNetwork" />
      <template v-slot:actions="{ hide }">
        <MButton
          :disabled="selectedNetworks.length === 0"
          outline
          class="mr-2"
          :loading="networkProcessing"
          @click="handleAddNetworks"
        >
          {{ t('add_network') }}
        </MButton>
        <MButton variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </component>
</template>

<script setup>
import { ref } from 'vue'
import { successToast, errorToast } from '@motadata/ui'
import { scanNowApi } from '@/modules/asset/asset-api'
import NetworkSelectionList from '@components/item-selection-list/network-list.vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'ScanNow',
})

const props = defineProps({
  moduleName: { type: String, required: true },
  resourceId: { type: Number, required: true },
  updateApi: { type: Function, required: true },
  asButton: { type: Boolean, default: false },
})

const emit = defineEmits(['trigger', 'done'])

const { t, tc } = useI18n()

const showModal = ref(false)
const processing = ref(false)
const showNetworkSelectionDrawer = ref(false)
const selectedNetworks = ref([])
const networkProcessing = ref(false)

const handleAddNetworks = () => {
  const networkId = selectedNetworks.value.map((i) => i.id)[0]
  props.updateApi({ networkId }).then(() => {
    handleConfirmAction()
  })
}

const setSelectedNetwork = (networks) => {
  selectedNetworks.value = networks
}

const hideDrawer = () => {
  selectedNetworks.value = []
  showNetworkSelectionDrawer.value = false
}

const handleConfirmAction = () => {
  emit('done')
  scanNowApi(props.resourceId)
    .then((response) => {
      if (response.networkError) {
        showModal.value = false
        showNetworkSelectionDrawer.value = true
      } else {
        showModal.value = false
        showNetworkSelectionDrawer.value = false
        successToast(tc('scan_submitted_successfully'))
      }
    })
    .catch((e) => {
      showModal.value = false
      showNetworkSelectionDrawer.value = false
      errorToast(((e.response || {}).data || {}).userMessage)
    })
}

const triggerAction = () => {
  emit('trigger')
  // show modal after dropdown is hide
  setTimeout(() => {
    showModal.value = true
    showNetworkSelectionDrawer.value = false
  }, 400)
}
</script>
