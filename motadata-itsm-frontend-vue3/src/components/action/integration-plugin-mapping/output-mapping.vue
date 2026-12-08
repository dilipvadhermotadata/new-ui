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
        <template v-slot="{ item, remove, update }">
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
                    @update:model-value="handleKeyChange($event, update, item)"
                  />
                </FlotoFormItem>
              </div>
            </MCol>
            <MCol :size="7" class="flex items-center">
              <FlotoFormItem
                v-model="item.value"
                :key="renderCount"
                :label="`${tc('value')}`"
                :vid="`${item.guid}-value`"
                class="flex-1 ml-2"
                rules="required|nonzero"
              >
                <MAutoComplete
                  v-model="item.value"
                  :backfill="true"
                  class="w-full"
                  option-label-prop="text"
                  :placeholder="`${tc('value')}`"
                  @change="handleChange($event, update, item)"
                >
                  <template v-slot:options>
                    <MSelectOption
                      v-for="option in outputMappingValueOptions"
                      :key="option.key"
                      :text="option.text"
                    >
                      {{ option.text }}
                    </MSelectOption>
                  </template>
                </MAutoComplete>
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
import MultipleFormItems from '@/components/multiple-form-item.vue'
import { useI18n } from '@/composables/useI18n'
import { computed, ref } from 'vue'

defineOptions({ name: 'OutputMapping' })

const props = defineProps({
  moduleName: { type: String, default: undefined },
  subModuleName: { type: String, default: undefined },
  modelValue: {
    type: Array,
    default() {
      return []
    },
  },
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

const { t, tc } = useI18n()

// const instance = getCurrentInstance()
const disabled = ref(false)
const renderCount = ref(1)

const outputMapping = computed({
  get() {
    return props.modelValue || []
  },
  set(outputMapping) {
    emit('update:modelValue', outputMapping || [])
  },
})

// function insertKeywordForSubject(keyword, updateFn, item) {
//   let input = instance?.proxy?.$el?.querySelector(`input#subject-${item.key}`)
//   if (!input) return
//   const currentSelection = input.selectionStart
//   const subject = `${input.value.substr(0, currentSelection)} ${
//     keyword.keyword
//   } ${input.value.substr(currentSelection)}`
//   updateFn({ value: subject })
//   nextTick(() => {
//     input.selectionStart = currentSelection + keyword.keyword.length + 2
//     input = null
//   })
// }

// function subjectKeywordSelectorHide(item) {
//   let input = instance?.proxy?.$el?.querySelector(`input#subject-${item.key}`)
//   if (input) input.focus()
// }

function handleKeyChange(value, updateFn, item) {
  updateFn({ value: '' })
  renderCount.value++
}
</script>
