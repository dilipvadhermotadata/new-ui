<template>
  <FlotoFormItem :label="tc('output_mapping', 2)">
    <div class="rounded border border-solid border-neutral-lighter flex flex-col flex-1 p-2">
      <MultipleFormItems
        v-model="outputMapping"
        button-size="small"
        :show-icon="false"
        :add-btn-text="`${tc('add_output_mapping')}`"
      >
        <template v-slot:add-item="{ add }">
          <div class="mt-2">
            <FlotoAnchorLink
              :aria-label="`${tc('add_output_mapping')}`"
              class="flex items-center"
              @click="add"
            >
              <MIcon name="plus-circle" class="mr-1" />
              {{ `${tc('add_output_mapping')}` }}
            </FlotoAnchorLink>
          </div>
        </template>
        <template v-slot="{ item, remove }">
          <MRow :gutter="0">
            <MCol :size="5">
              <div>
                <FlotoFormItem
                  v-model="item.key"
                  :disabled="disabled"
                  :label="`${tc('key')}`"
                  :vid="`${item.guid}-key`"
                  rules="required|nonzero"
                >
                  <FlotoDropdownPicker
                    v-model="item.key"
                    as-input
                    searchable
                    :placeholder="tc('select_key')"
                    :options="outputMappingOptions"
                  />
                </FlotoFormItem>
              </div>
            </MCol>
            <MCol :size="7" class="flex items-center">
              <FlotoFormItem
                v-model="item.value"
                :label="`${tc('value')}`"
                :vid="`${item.guid}-value`"
                class="flex-1 ml-2"
                rules="required|nonzero"
              >
                <FlotoDropdownPicker
                  v-model="item.value"
                  as-input
                  searchable
                  :placeholder="`${tc('select_value')}`"
                  :options="outputMappingValueOptions"
                />
              </FlotoFormItem>
              <div class="ml-2 mt-2">
                <FlotoAnchorLink v-if="!disabled" :aria-label="t('remove')" @click="remove">
                  <MIcon name="trash-alt" class="text-secondary-red" />
                </FlotoAnchorLink>
              </div>
            </MCol>
          </MRow>
        </template>
      </MultipleFormItems>
    </div>
  </FlotoFormItem>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import MultipleFormItems from '@/components/multiple-form-item.vue'

defineOptions({ name: 'OutputMapping' })

const { t, tc } = useI18n()

const props = defineProps({
  modelValue: {
    type: Array,
    default() {
      return []
    },
  },
  moduleName: { type: String, default: undefined },
  subModuleName: { type: String, default: undefined },
  outputMappingOptions: {
    type: Array,
    default() {
      return []
    },
  },
  outputMappingValueOptions: {
    type: Array,
    default() {
      return []
    },
  },
})

const emit = defineEmits(['update:modelValue'])

const disabled = ref(false)

const outputMapping = computed({
  get() {
    return props.modelValue || []
  },
  set(outputMapping) {
    emit('update:modelValue', outputMapping || [])
  },
})
</script>
