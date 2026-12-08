<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow :gutter="0">
        <MCol :size="6" class="pr-2">
          <FlotoFormItem
            id="allocation-status"
            rules="required"
            :label="tc('status')"
            v-model="formData.statusId"
          >
            <FlotoStatusPicker
              v-model="formData.statusId"
              as-input
              mandatory
              :module-name="Constants.ASSET"
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6" class="pl-2">
          <FlotoFormItem
            id="quantity-input"
            :rules="{
              required: true,
              nonzero: true,
              ...(resource.AllocationQuantity
                ? // eslint-disable-next-line
                  { max_value: resource.availableQuantity }
                : {}),
            }"
            :label="tc('quantity')"
            v-model="formData.quantity"
          >
            <MInputNumber
              v-model="formData.quantity"
              :disabled="disabled"
              :placeholder="tc('quantity')"
              :precision="0"
            />
            {{ t('available_quantity') }}:
            {{ resource.availableQuantity }}
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow :gutter="0">
        <MCol :size="6" class="pr-2">
          <FlotoFormItem
            id="allocated-to"
            :label="`${t('allocate_to')}`"
            v-model="formData.allocatedUserId"
          >
            <FlotoRequesterPicker v-model="formData.allocatedUserId" as-input />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6" class="pl-2">
          <FlotoFormItem
            id="location-picker"
            :label="`${tc('location')}`"
            v-model="formData.locationId"
          >
            <FlotoLocationPicker v-model="formData.locationId" />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow :gutter="0">
        <MCol :size="6" class="pr-2">
          <FlotoFormItem
            id="department-picker"
            :label="tc('department')"
            v-model="formData.departmentId"
          >
            <FlotoDepartmentPicker v-model="formData.departmentId" />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6" class="pl-2">
          <FlotoFormItem
            id="target-type"
            :label="__tc('target_type')"
            v-model="formData.targetType"
          >
            <FlotoDropdownPicker
              v-model="formData.targetType"
              as-input
              searchable
              :disabled="!!formData.assetId && formData.id"
              :options="targetTypeOptions"
            />
          </FlotoFormItem>
        </MCol>
        <!-- asset picker is scoped by target type, so it's meaningless until one is chosen -->
        <MCol v-if="formData.targetType" :size="6" class="pr-2">
          <FlotoFormItem id="asset-picker" :label="`${tc('asset')}`" v-model="formData.assetId">
            <AssetPickerDrawer
              ref="assetPickerRef"
              v-model="formData.assetId"
              as-input
              :module-name="formData.targetType"
            />
          </FlotoFormItem>
        </MCol>
        <!-- issued date takes the left slot when the asset field is hidden -->
        <MCol :size="6" :class="formData.targetType ? 'pl-2' : 'pr-2'">
          <FlotoFormItem
            id="allocation-issued-date"
            :rules="formData.id ? 'required' : ''"
            :label="tc('issued_date')"
            v-model="formData.issuedDate"
          >
            <!-- picker emits 0 on clear, which the required rule accepts -->
            <FlotoDatePicker
              :model-value="formData.issuedDate"
              @update:model-value="formData.issuedDate = $event || null"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <FlotoFormItem
        id="description-input"
        v-model="formData.description"
        :placeholder="tc('description_instruction')"
        :label="tc('description')"
        :rows="2"
        type="textarea"
      />
    </MCol>
  </MRow>
</template>

<script setup>
import { computed, ref, watch, nextTick } from 'vue'
import AssetPickerDrawer from '@components/data-picker/asset-picker-drawer.vue'
import Constants from '@/constants'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'AllocationForm' })

const { tc, t, __tc } = useI18n()

const props = defineProps({
  formData: { type: Object, required: true, default: () => ({}) },
  resource: { type: Object, default: () => ({}) },
})

const disabled = computed(() => {
  if (props.formData.id && !props.formData.canEdit) {
    return true
  }
  return false
})

const targetTypeOptions = computed(() => [
  { key: Constants.ASSET_HARDWARE, text: tc('asset_hardware') },
  { key: Constants.ASSET_NON_IT, text: tc('asset_non_it') },
])

const assetPickerRef = ref(null)

watch(
  () => props.formData.targetType,
  async (newValue, oldValue) => {
    if (newValue !== oldValue) {
      props.formData.assetId = undefined
      if (newValue) {
        await nextTick()
        if (assetPickerRef.value && assetPickerRef.value.handleTriggerClick) {
          assetPickerRef.value.handleTriggerClick()
        }
      }
    }
  }
)
</script>
