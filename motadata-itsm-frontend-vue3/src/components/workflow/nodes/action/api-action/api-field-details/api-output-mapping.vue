<template>
  <FlotoFormItem :label="tc('output_mapping', 2)" :model-value="outputMapping">
    <div class="rounded border border-solid border-neutral-lighter flex flex-col flex-1 p-2">
      <MultipleFormItems
        v-model="outputMapping"
        button-size="small"
        :show-icon="false"
        :add-btn-text="t('add_output_mapping')"
      >
        <template v-slot:add-item="{ add }">
          <div class="mt-2">
            <FlotoAnchorLink
              :aria-label="t('add_output_mapping')"
              class="flex items-center"
              @click="add"
            >
              <MIcon name="plus-circle" class="mx-1" />
              {{ t('add_output_mapping') }}
            </FlotoAnchorLink>
          </div>
        </template>
        <template v-slot="{ item, remove }">
          <MRow :gutter="0">
            <MCol :size="6">
              <FlotoFormItem
                :label="tc('key')"
                rules="required|nonzero"
                :vid="`${item.guid}-key`"
                :model-value="item.key"
              >
                <FlotoDropdownPicker
                  v-model="item.key"
                  as-input
                  searchable
                  :placeholder="t('select_key')"
                  :options="outputMappingKeyOptions"
                />
              </FlotoFormItem>
            </MCol>
            <MCol :size="6">
              <div class="flex items-center">
                <FlotoFormItem
                  v-model="item.value"
                  class="flex-1 ml-2"
                  :disabled="disabled"
                  :label="tc('value')"
                  :vid="`${item.guid}-value`"
                  :placeholder="tc('value')"
                  rules="required"
                />
                <div class="ml-2 mt-2">
                  <FlotoAnchorLink v-if="!disabled" :aria-label="t('delete')" @click="remove">
                    <MTooltip>
                      <template v-slot:trigger>
                        <MIcon name="trash-alt" size="md" class="text-secondary-red" />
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
import { ref, computed, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import MultipleFormItems from '@components/multiple-form-item.vue'

defineOptions({ name: 'ApiOutputMapping' })

const props = defineProps({
  moduleName: { type: String, default: undefined },
  modelValue: {
    type: Array,
    default() {
      return []
    },
  },
  outputMappingKeyOptions: {
    type: Array,
    default() {
      return []
    },
  },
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

function insertKeywordForSubject(keyword, updateFn, item) {
  let input = document.getElementById(`subject-${item.key}`)?.querySelector('input')
  if (!input) return
  const currentSelection = input.selectionStart
  const before = input.value.substring(0, currentSelection)
  const after = input.value.substring(currentSelection)
  const lastChar = before.slice(-1)
  const insertText = `${lastChar && !/\s/.test(lastChar) ? ' ' : ''}${keyword.keyword}`
  const subject = `${before}${insertText}${after}`
  updateFn({ value: subject })
  nextTick(() => {
    input.selectionStart = currentSelection + insertText.length
    input = null
  })
}

function subjectKeywordSelectorHide(item) {
  let input = document.getElementById(`subject-${item.key}`)?.querySelector('input')
  if (!input) return
  input.focus()
}
</script>
