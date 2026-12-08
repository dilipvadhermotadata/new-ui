<template>
  <FlotoFormItem :label="tc('input_mapping', 2)">
    <div class="rounded border border-solid border-neutral-lighter flex flex-col flex-1 p-2">
      <MultipleFormItems
        v-model="inputMapping"
        button-size="small"
        :show-icon="false"
        :add-btn-text="tc('add_input_mapping')"
      >
        <template v-slot:add-item="{ add }">
          <div class="mt-2">
            <FlotoAnchorLink
              :aria-label="tc('add_input_mapping')"
              class="flex items-center"
              @click="add"
            >
              <MIcon name="plus-circle" class="mr-1" />
              {{ tc('add_input_mapping') }}
            </FlotoAnchorLink>
          </div>
        </template>
        <template v-slot="{ item, remove, add, update }">
          <MRow :gutter="0">
            <MCol :sm="5" :size="12">
              <div>
                <FlotoFormItem
                  v-model="item.key"
                  :disabled="disabled"
                  :label="tc('key')"
                  :vid="`${item.guid}-key`"
                  rules="required|nonzero"
                >
                  <MAutoComplete
                    v-model="item.key"
                    :backfill="true"
                    class="w-full"
                    option-label-prop="text"
                    placeholder="key"
                    @change="handleChange($event, update, item)"
                  >
                    <template v-slot:options>
                      <MSelectOption
                        v-for="option in inputMappingOptions"
                        :key="option.key"
                        :text="option.text"
                      >
                        {{ option.text }}
                      </MSelectOption>
                    </template>
                  </MAutoComplete>
                </FlotoFormItem>
              </div>
            </MCol>
            <MCol :sm="7" :size="12" class="!flex items-center">
              <FlotoFormItem
                v-if="possibleValues(item)"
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
                  :options="possibleValues(item) || []"
                />
              </FlotoFormItem>
              <FlotoFormItem
                v-else
                :id="`subject-${item.guid}`"
                v-model="item.value"
                :label="`${tc('value')}`"
                :vid="`${item.guid}-value`"
                class="flex-1 ml-2"
                :disabled="disabled"
                :placeholder="`${tc('value')}`"
                rules="required"
                style="position: relative"
              >
                <template v-if="moduleName && allowedKeyword" v-slot:before-input>
                  <KeywordSelector
                    :module-name="moduleName"
                    :sub-module-name="subModuleName"
                    placement="bottomLeft"
                    :available-keywords="availableKeywords"
                    @selected="($event) => insertKeywordForSubject($event, update, item)"
                    @hide="subjectKeywordSelectorHide(item)"
                  />
                </template>
              </FlotoFormItem>
              <div class="ml-2 mt-2">
                <FlotoAnchorLink v-if="!disabled" :aria-label="t('delete')" @click="remove">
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
import { ref, computed, nextTick, getCurrentInstance } from 'vue'
import { useI18n } from '@/composables/useI18n'
import KeywordSelector from '@/components/email-keywords/keyword-selector.vue'
import MultipleFormItems from '@/components/multiple-form-item.vue'

defineOptions({ name: 'InputMapping' })

const props = defineProps({
  moduleName: { type: String, default: undefined },
  subModuleName: { type: String, default: undefined },
  modelValue: {
    type: Array,
    default() {
      return []
    },
  },
  inputMappingOptions: {
    type: Array,
    default() {
      return []
    },
  },
  availableKeywords: { type: Object, default: undefined },
  allowedKeyword: { type: Boolean, required: false },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const instance = getCurrentInstance()
const disabled = ref(false)

const inputMapping = computed({
  get() {
    return props.modelValue || []
  },
  set(inputMapping) {
    emit('update:modelValue', inputMapping || [])
  },
})

function insertKeywordForSubject(keyword, updateFn, item) {
  let input = document.getElementById(`subject-${item.guid}`)?.querySelector('input')
  if (input) {
    const currentSelection = input.selectionStart
    const subject = `${input.value.substring(0, currentSelection)} ${
      keyword.keyword
    } ${input.value.substring(currentSelection)}`
    updateFn({ value: subject })
    nextTick(() => {
      input.focus()
      input.selectionStart = currentSelection + keyword.keyword.length + 2
      input = null
    })
  }
}

function subjectKeywordSelectorHide(item) {
  let input = document.getElementById(`subject-${item.key}`)?.querySelector('input')
  if (input) input.focus()
}

function possibleValues(item) {
  const options =
    (props.inputMappingOptions.find((o) => o.key === item.key) || {}).possibleValues || []
  if (options.length) {
    return options.map((o) => ({ key: o, text: o }))
  }
  return undefined
}

function handleChange(value, updateFn, item) {
  updateFn({ value: '' })
}
</script>
