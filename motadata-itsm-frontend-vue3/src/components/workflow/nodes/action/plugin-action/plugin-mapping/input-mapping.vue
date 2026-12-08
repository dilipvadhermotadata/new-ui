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
          <div class="flex mt-2">
            <MButton
              id="wf-add-btn"
              variant="neutral-lighter"
              :shadow="false"
              shape="circle"
              class="!px-2 wf-add-btn main-add-btn"
              :aria-label="tc('add_input_mapping')"
              @click="add"
            >
              <MIcon name="plus" size="sm" aria-hidden="true" />
              {{ tc('add_input_mapping') }}
            </MButton>
          </div>
        </template>
        <template v-slot="{ item, remove, update }">
          <MRow :gutter="0">
            <MCol :sm="5" :size="12">
              <FlotoFormItem
                :disabled="disabled"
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
                  :options="inputMappingOptions"
                  @update:model-value="update({ key: $event })"
                />
              </FlotoFormItem>
            </MCol>
            <MCol :sm="7" :size="12" class="!flex !items-end">
              <FlotoFormItem
                :id="`subject-${item.guid}`"
                :label="tc('value')"
                :vid="`${item.guid}-value`"
                class="flex-1 !ml-2 relative"
                :disabled="disabled"
                :model-value="item.value"
                :placeholder="tc('value')"
                rules="required"
                @update:model-value="update({ value: $event })"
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
              <div class="ml-2 mt-5">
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
import { computed, ref, nextTick, getCurrentInstance } from 'vue'
import { useI18n } from '@/composables/useI18n'
import KeywordSelector from '@components/email-keywords/keyword-selector.vue'
import MultipleFormItems from '@components/multiple-form-item.vue'

defineOptions({ name: 'InputMapping' })

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  inputMappingOptions: { type: Array, default: () => [] },
  availableKeywords: { type: Object, default: undefined },
  allowedKeyword: { type: Boolean, default: false },
  moduleName: { type: String, default: undefined },
  subModuleName: { type: String, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()
const instance = getCurrentInstance()

const disabled = ref(false)

const inputMapping = computed({
  get() {
    return props.modelValue || []
  },
  set(val) {
    emit('update:modelValue', val || [])
  },
})

function insertKeywordForSubject(keyword, updateFn, item) {
  let input = document.getElementById(`subject-${item.guid}`)?.querySelector('input')
  if (input) {
    const currentSelection = input.selectionStart
    const before = (input.value || '').substring(0, currentSelection)
    const after = (input.value || '').substring(currentSelection)
    const lastChar = before.slice(-1)
    const insertText = `${lastChar && !/\s/.test(lastChar) ? ' ' : ''}${keyword.keyword}`
    const value = `${before}${insertText}${after}`
    updateFn({ value })
    nextTick(() => {
      input.focus()
      input.selectionStart = currentSelection + insertText.length
      input = null
    })
  }
}

function subjectKeywordSelectorHide(item) {
  const input = document.getElementById(`subject-${item.guid}`)?.querySelector('input')
  if (input) input.focus()
}
</script>
