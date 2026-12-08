<template>
  <div class="flex flex-col">
    <FlotoFormItem
      :id="`subject-${guid}`"
      v-model="subject"
      :placeholder="t('subject')"
      :label="t('subject')"
      rules="required"
      style="position: relative"
    >
      <template v-slot:before-input>
        <KeywordSelector
          ref="subjectKeywordPopup"
          :module-name="moduleName"
          :placement="keywordPlacement"
          @selected="insertKeywordForSubject"
          @hide="subjectKeywordSelectorHide"
          @is-open="subjectKeywordPopupIsOpen"
        />
      </template>
    </FlotoFormItem>
    <FlotoFormItem
      v-model="content"
      :label="t('content')"
      rules="required"
      style="position: relative"
    >
      <KeywordSelector
        ref="contentKeywordPopup"
        :module-name="moduleName"
        :placement="keywordPlacement"
        @selected="insertKeywordForContent"
        @hide="contentKeywordSelectorHide"
        @is-open="contentKeywordPopupIsOpen"
      />
      <div class="inline-block w-full">
        <FlotoRichEditor
          ref="emailContent"
          v-model="content"
          use-public-api
          :min-rows="5"
          :max-height="200"
          :affix-toolbar="false"
          :placeholder="t('content')"
          :disallowed-extensions="['video']"
        />
      </div>
    </FlotoFormItem>
  </div>
</template>

<script setup>
import { computed, ref, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import KeywordSelector from '@/components/email-keywords/keyword-selector.vue'
import { generateId } from '@/utils/id'

defineOptions({ name: 'UpdateEmailTemplateForm' })

const props = defineProps({
  modelValue: { type: Object, default: undefined },
  moduleName: { type: String, required: true },
  keywordPlacement: { type: String, default: 'bottomLeft' },
})

const emit = defineEmits(['update:modelValue'])

const { t } = useI18n()

const guid = generateId()
const subjectKeywordPopup = ref(null)
const contentKeywordPopup = ref(null)
const emailContent = ref(null)

const subject = computed({
  get() {
    return (props.modelValue || {}).emailSubject
  },
  set(emailSubject) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      emailSubject,
    })
  },
})

const content = computed({
  get() {
    return (props.modelValue || {}).emailContent
  },
  set(emailContent) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      emailContent,
    })
  },
})

function insertKeywordForSubject(keyword) {
  let input = document.querySelector(`input#subject-${guid}`)
  const currentSelection = input.selectionStart
  subject.value = `${input.value.substr(0, currentSelection)} ${
    keyword.keyword
  } ${input.value.substr(currentSelection)}`
  nextTick(() => {
    input.focus()
    input.selectionStart = currentSelection + keyword.keyword.length + 2
    input = null
  })
}

function subjectKeywordSelectorHide() {
  let input = document.querySelector(`input#subject-${guid}`)
  input.focus()
}

function subjectKeywordPopupIsOpen(isOpen) {
  if (isOpen) {
    contentKeywordPopup.value.handleClose()
  }
}

function insertKeywordForContent(keyword) {
  emailContent.value.addContentAtCurrentPosition(keyword.keyword)
}

function contentKeywordSelectorHide() {
  emailContent.value.focus()
}

function contentKeywordPopupIsOpen(isOpen) {
  if (isOpen) {
    subjectKeywordPopup.value.handleClose()
  }
}
</script>
