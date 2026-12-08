<template>
  <FlotoFormItem
    :model-value="modelValue"
    :label="label"
    :vid="`${guid}-label`"
    :rules="rules"
    style="position: relative"
  >
    <KeywordSelector
      v-if="allowedKeyword"
      ref="subjectKeywordPopupRef"
      class="keyword-style"
      :module-name="Constants.REQUEST"
      :available-keywords="availableKeywords"
      placement="bottomRight"
      @selected="inserKeywordInValue"
    />
    <div class="inline-block w-full">
      <FlotoRichEditor
        v-if="useRichText"
        ref="richContentRef"
        :model-value="modelValue"
        use-public-api
        :min-rows="5"
        :max-height="200"
        :affix-toolbar="false"
        :placeholder="label"
        :disallowed-extensions="['video', 'table', 'horizontal-rule', 'image']"
        @update:model-value="handleChange"
      />
      <MInput v-else :id="guid" :value="modelValue" :placeholder="label" @change="handleChange" />
    </div>
  </FlotoFormItem>
</template>

<script setup>
import { ref, nextTick } from 'vue'
import KeywordSelector from '@/components/email-keywords/keyword-selector.vue'
import { generateId } from '@/utils/id'
import Constants from '@/constants'

defineOptions({ name: 'PlaceholderInput' })

const props = defineProps({
  modelValue: {
    type: String,
    default: '',
  },
  label: {
    type: String,
    required: true,
  },
  rules: {
    type: Object,
    default() {
      return {}
    },
  },
  allowedKeyword: {
    type: Boolean,
    default: true,
  },
  useRichText: {
    type: Boolean,
    default: false,
  },
  availableKeywords: { type: [Object, Array], default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const guid = generateId()
const richContentRef = ref(null)
const subjectKeywordPopupRef = ref(null)

function handleChange(value) {
  emit('update:modelValue', value)
}

function inserKeywordInValue(keyword) {
  if (props.useRichText) {
    insertKeywordForContent(keyword)
  } else {
    insertKeyword(keyword)
  }
}

function insertKeywordForContent(keyword) {
  richContentRef.value.addContentAtCurrentPosition(keyword.keyword)
}

function insertKeyword(keyword) {
  let input = document.getElementById(`${guid}`)
  const currentSelection = input.selectionStart
  const subject = `${input.value.substr(0, currentSelection)} ${
    keyword.keyword
  } ${input.value.substr(currentSelection)}`
  emit('update:modelValue', subject)
  nextTick(() => {
    input.focus()
    input.selectionStart = currentSelection + keyword.keyword.length + 2
    input = null
  })
}
</script>
