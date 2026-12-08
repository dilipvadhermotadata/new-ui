<template>
  <FlotoFormItem :label="tc('output_mapping', 2)">
    <div class="rounded border border-solid border-neutral-lighter flex flex-col flex-1 p-2">
      <MultipleFormItems
        v-model="outputMapping"
        button-size="small"
        :show-icon="false"
        :add-btn-text="tc('add_output_mapping')"
      >
        <template v-slot:add-item="{ add }">
          <div class="flex mt-2">
            <MButton
              id="wf-add-btn"
              variant="neutral-lighter"
              :shadow="false"
              shape="circle"
              class="!px-2 wf-add-btn main-add-btn"
              :aria-label="tc('add_output_mapping')"
              @click="add"
            >
              <MIcon name="plus" size="sm" aria-hidden="true" />
              {{ tc('add_output_mapping') }}
            </MButton>
          </div>
        </template>
        <template v-slot="{ item, remove, update }">
          <MRow :gutter="0">
            <MCol :size="5">
              <FlotoFormItem
                :label="tc('key')"
                :vid="`${item.guid}-key`"
                rules="required|nonzero"
                :model-value="item.key"
              >
                <FlotoDropdownPicker
                  :model-value="item.key"
                  as-input
                  searchable
                  :placeholder="tc('select_key')"
                  :options="outputMappingOptions"
                  @update:model-value="update({ key: $event })"
                />
              </FlotoFormItem>
            </MCol>
            <MCol :size="7" class="flex items-end">
              <FlotoFormItem
                :label="tc('value')"
                :vid="`${item.guid}-value`"
                class="flex-1 ml-2"
                rules="required|nonzero"
                :model-value="item.value"
              >
                <FlotoDropdownPicker
                  :model-value="item.value"
                  as-input
                  searchable
                  :placeholder="tc('select_value')"
                  :options="outputMappingValueOptions"
                  @update:model-value="update({ value: $event })"
                />
              </FlotoFormItem>
              <div class="ml-2 mt-2">
                <MButton
                  v-if="!disabled"
                  variant="transparent"
                  class="wf-item-delete"
                  :aria-label="t('remove')"
                  @click="remove"
                >
                  <MIcon name="trash-alt" size="md" class="text-secondary-red" aria-hidden="true" />
                </MButton>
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
import MultipleFormItems from '@components/multiple-form-item.vue'

defineOptions({ name: 'OutputMapping' })

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  outputMappingOptions: { type: Array, default: () => [] },
  outputMappingValueOptions: { type: Array, default: () => [] },
  moduleName: { type: String, default: undefined },
  subModuleName: { type: String, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const disabled = ref(false)

const outputMapping = computed({
  get() {
    return props.modelValue || []
  },
  set(val) {
    emit('update:modelValue', val || [])
  },
})
</script>
