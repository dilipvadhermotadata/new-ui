<template>
  <FlotoFormItem :label="tc('mapping', 2)">
    <div class="rounded border border-solid border-neutral-lighter flex flex-col flex-1 p-2">
      <MultipleFormItems
        :model-value="outputMapping"
        button-size="small"
        :show-icon="false"
        :add-btn-text="t('add_mapping')"
        @update:model-value="$emit('update:modelValue', $event || [])"
      >
        <template v-slot:add-item="{ add }">
          <div class="mt-2">
            <FlotoAnchorLink :aria-label="t('add_mapping')" class="flex items-center" @click="add">
              <MIcon name="plus-circle" class="mx-1" />
              {{ t('add_mapping') }}
            </FlotoAnchorLink>
          </div>
        </template>
        <template v-slot="{ item, remove }">
          <MRow :gutter="0">
            <MCol :size="6">
              <FlotoFormItem
                :label="tc('key')"
                rules="required|nonzero"
                v-model="item.key"
                :vid="`${item.guid}-key`"
              >
                <FlotoDropdownPicker
                  :model-value="item.key"
                  as-input
                  searchable
                  :placeholder="t('select_key')"
                  :options="mappingKeyOptions"
                  @update:model-value="item.key = $event"
                />
              </FlotoFormItem>
            </MCol>
            <MCol :size="6">
              <div class="!flex !items-center">
                <FlotoFormItem
                  v-model="item.value"
                  class="flex-1 !ml-2"
                  :disabled="disabled"
                  :label="tc('value')"
                  :vid="`${item.guid}-value`"
                  :placeholder="tc('value')"
                  rules="required|subject"
                />
                <div class="!ml-2 !mt-2">
                  <FlotoAnchorLink v-if="!disabled" :aria-label="t('delete')" @click="remove">
                    <MTooltip>
                      <template v-slot:trigger>
                        <MIcon name="trash-alt" class="text-secondary-red" />
                      </template>
                      {{ t('delete') }}
                    </MTooltip>
                  </FlotoAnchorLink>
                </div>
              </div>
            </MCol>
          </MRow>
        </template>
      </MultipleFormItems>
    </div>
  </FlotoFormItem>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import MultipleFormItems from '@/components/multiple-form-item.vue'

defineOptions({ name: 'SsoConfigMapping' })

const props = defineProps({
  modelValue: {
    type: Array,
    default() {
      return []
    },
  },
  mappingKeyOptions: {
    type: Array,
    default() {
      return []
    },
  },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const disabled = ref(false)

const outputMapping = computed(() => {
  return props.modelValue || []
})
</script>
