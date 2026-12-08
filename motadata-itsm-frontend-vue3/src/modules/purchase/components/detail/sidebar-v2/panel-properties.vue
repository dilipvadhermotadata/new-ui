<template>
  <PanelPropertiesBase
    :resource="resource"
    :module-name="moduleName"
    :disabled="disabled"
    :update-api="updateApi"
    :use-fields="usePurchaseFields"
    module-term="purchase"
    :custom-field-filter="isNonCostField"
    @update:model-value="emit('update:model-value', $event)"
    @edit="openCustomFieldsModal"
  >
    <!-- Purchase edits its custom fields in place rather than in the detail's popover. -->
    <template #after>
      <FieldsFormModal
        :open="customFieldsModalOpen"
        :title="t('module_information', { module: tc('purchase') })"
        :search="customFieldsSearch"
        :updating="!!additionalInfoRef?.updating"
        :visible-count="additionalInfoRef?.visibleFieldCount ?? 0"
        :total-count="additionalInfoRef?.totalFieldCount ?? 0"
        @update:open="customFieldsModalOpen = $event"
        @update:search="customFieldsSearch = $event"
        @submit="additionalInfoRef?.submit()"
      >
        <AdditionalInfo
          v-if="customFieldsModalOpen"
          ref="additionalInfoRef"
          :module-name="moduleName"
          :resource="resource"
          :disabled="disabled"
          :search-query="customFieldsSearch"
          :update-fn="submitCustomFields"
        />
      </FieldsFormModal>
    </template>
  </PanelPropertiesBase>
</template>

<script setup>
import { ref } from 'vue'
import IsEqual from 'lodash/isEqual'
import Pick from 'lodash/pick'
import { useI18n } from '@/composables/useI18n'
import { usePurchaseFields } from '@/modules/purchase/composables/usePurchaseFields'
import PanelPropertiesBase from '@/components/sidebar-v2/panel-properties-base.vue'
import FieldsFormModal from '@/components/sidebar-v2/fields-form-modal.vue'
import AdditionalInfo from '@/components/additional-information/additional-info.vue'

defineOptions({ name: 'PurchasePanelProperties' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, required: true },
})

const emit = defineEmits(['update:model-value'])

const { t, tc } = useI18n()

const customFieldsModalOpen = ref(false)
const customFieldsSearch = ref('')
const additionalInfoRef = ref(null)

// Cost fields belong to the order items, not this card — the same selection
// AdditionalInfo renders for purchase, so the card and its body cannot disagree.
const isNonCostField = (f) => !f.attributes?.costField || f.attributes.costField === 'false'

function openCustomFieldsModal() {
  customFieldsSearch.value = ''
  customFieldsModalOpen.value = true
}

// fieldValueDetails is echoed back whole so the server keeps the untouched fields.
// Closes on success — an open modal would read as the save not having taken.
function submitCustomFields(data) {
  const current = props.resource.fieldValueDetails || {}
  const changed = Object.keys(data).filter((k) => !IsEqual(current[k], data[k]))
  return props
    .updateApi({ id: props.resource.id, ...Pick(data, changed), fieldValueDetails: { ...current } })
    .then((result) => {
      customFieldsModalOpen.value = false
      return result
    })
}
</script>
