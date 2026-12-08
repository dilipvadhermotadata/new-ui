<template>
  <MPopover
    ref="changeBarcodePopoverRef"
    placement="bottomRight"
    :overlay-style="{ width: '300px', zIndex: 9990 }"
    overlay-class-name="form-overlay"
    :trigger="'click'"
  >
    <template #trigger>
      <slot name="trigger">
        <div id="action-menu-child">
          <MIcon name="barcode" class="action-menu-icon" />
          <span class="ml-1 action-menu-text">
            {{ t('setting') }}
          </span>
        </div>
      </slot>
    </template>
    <template #content>
      <h6>{{ t('add_barcode') }}</h6>
      <MButton
        id="generate-new-barcode-btn"
        block
        variant="default"
        class="mt-3"
        @click="generateNewBarcode"
      >
        {{ t('generate_new_barcode') }}
      </MButton>
      <MDivider>{{ t('or') }}</MDivider>
      <FlotoForm @submit="handleFormSubmit">
        <FlotoFormItem
          id="associate-a-barcode-input"
          v-model="barCode"
          :placeholder="`${tc('barcode')}`"
          :label="`${__tc('associate_a_barcode')}`"
          rules="required"
        >
        </FlotoFormItem>
        <template v-slot:submit>
          <div class="text-right">
            <MButton id="update-btn" type="submit">
              {{ t('update') }}
            </MButton>
          </div>
        </template>
      </FlotoForm>
    </template>
  </MPopover>
</template>

<script setup>
import { ref } from 'vue'
import { changeAssociateBracodeApi } from '@/modules/asset/asset-api'
import { useI18n } from '@/composables/useI18n'

// Component name
defineOptions({
  name: 'ChangeBarcode',
})

// Props
const props = defineProps({
  asset: { type: Object, required: true },
  moduleName: { type: String, required: true },
})

// Emits
const emit = defineEmits(['submit', 'trigger', 'refresh'])

// Composables
const { t, tc, __tc } = useI18n()

// Template refs
const changeBarcodePopoverRef = ref(null)

// Reactive data
const barCode = ref(undefined)

// Methods
const handleFormSubmit = () => {
  emit('submit', { barCode: barCode.value })
  handleHide()
  emit('trigger')
}

const generateNewBarcode = () => {
  changeAssociateBracodeApi(props.moduleName, props.asset.id).then(() => {
    emit('refresh')
    emit('trigger')
    handleHide()
  })
}

const handleHide = () => {
  changeBarcodePopoverRef.value?.hide()
}
</script>
