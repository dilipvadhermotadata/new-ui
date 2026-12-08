<template>
  <div class="scim-mapping-items">
    <MultipleFormItems
      :model-value="mappingItems"
      :add-btn-text="t('add_mapping')"
      :can-add="canAdd"
      :default-data="defaultMappingData()"
      @update:model-value="handleMappingChange"
    >
      <template v-slot:add-item="{ add }">
        <div class="mb-2 w-fit">
          <FlotoAnchorLink :aria-label="t('add_mapping')" class="flex items-center" @click="add">
            <MIcon name="plus-circle" class="mr-1" />
            {{ t('add_mapping') }}
          </FlotoAnchorLink>
        </div>
      </template>

      <template v-slot="{ item, remove, update, index }">
        <div class="flex item-center">
          <FlotoFormItem
            :vid="`scim-dropdown-${provisioningType}-${index}`"
            rules="required"
            :model-value="item.key"
            :validation-label="tc('mapping', 1)"
          >
            <FlotoDropdownPicker
              :key="`scim-dropdown-${provisioningType}-${item.guid}`"
              :model-value="item.key"
              :allow-clear="false"
              :options="availableOptions"
              as-input
              :disabled="isDropdownDisabled(item)"
              @update:model-value="(value) => handleDropdownChange(value, item, update)"
            />
          </FlotoFormItem>

          <MInput class="ml-2 input-disabled-container" :model-value="item.value" disabled>
            <template v-slot:addonAfter>
              <MTooltip placement="topLeft">
                <template v-slot:trigger>
                  <div
                    class="cursor-pointer"
                    @mouseleave="copiedText = false"
                    @click="copyText(item.value)"
                  >
                    <MIcon name="copy" class="action-menu-icon current-color" />
                  </div>
                </template>
                {{ copiedText ? tc('copied') : tc('click_to_copy') }}
              </MTooltip>
            </template>
          </MInput>

          <div class="w-8 ml-2 mt-1">
            <FlotoAnchorLink v-if="item.canEdit" :aria-label="t('delete')" @click="remove">
              <MIcon name="trash-alt" class="text-secondary-red" size="lg" />
            </FlotoAnchorLink>
          </div>
        </div>
      </template>
    </MultipleFormItems>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import MultipleFormItems from '@/components/multiple-form-item.vue'
import { copyToClipboard } from '@utils/copy-to-clipboard'
import { generateId } from '@utils/id'

defineOptions({ name: 'ScimMappingItems' })

const { t, tc } = useI18n()

const props = defineProps({
  modelValue: {
    type: Array,
    default: () => [],
  },
  mappingOptions: {
    type: Array,
    default: () => [],
  },
  canAdd: {
    type: Boolean,
    default: false,
  },
  provisioningType: {
    type: String,
    required: true,
  },
  scimAttributePrefix: {
    type: String,
    default: 'urn:ietf:params:scim:schemas:extension:motadata:2.0:User:',
  },
})

const emit = defineEmits(['update:modelValue'])

const copiedText = ref(false)

const mappingItems = computed(() => {
  return props.modelValue || []
})

const availableOptions = computed(() => {
  return (props.mappingOptions || []).map((field) => {
    const isMatched = mappingItems.value.some(
      (item) =>
        item.key === field.key ||
        item.key === field.id ||
        Number(item.key) === Number(field.id) ||
        Number(item.key) === Number(field.key)
    )
    return {
      ...field,
      disabled: isMatched,
    }
  })
})

function defaultMappingData() {
  return {
    key: '',
    canEdit: true,
    value: '',
    guid: generateId(),
  }
}

function handleMappingChange(newMappingItems) {
  emit('update:modelValue', newMappingItems)
}

function isDropdownDisabled(item) {
  if (item && item.key) {
    const option = availableOptions.value.find((field) => field.key === item.key)
    return option ? option.disabled : false
  }
  return false
}

function handleDropdownChange(selectedValue, item, updateCallback) {
  const selectedOption = (props.mappingOptions || []).find(
    (opt) => opt.key === selectedValue || opt.id === selectedValue
  )

  const optionValue = (selectedOption?.title || '').replaceAll(' ', '_')

  const updatedItem = {
    ...item,
    key: selectedValue,
    value: selectedValue ? `${props.scimAttributePrefix}${optionValue}` : '',
  }

  updateCallback(updatedItem)
}

function copyText(text) {
  copyToClipboard(text)
  copiedText.value = true
}
</script>

<style lang="less" scoped>
.scim-mapping-items {
  .action-menu-icon {
    cursor: pointer;
  }
}
</style>
