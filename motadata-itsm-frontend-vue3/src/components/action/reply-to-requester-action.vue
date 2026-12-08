<template>
  <div class="flex flex-col">
    <FlotoFormItem :label="tc('template')" :vid="`${guid}-response-template`">
      <ResponseTemplatePicker
        v-model="replyToRequesterId"
        :module-name="moduleName"
        @selected="handleSelectedResponseTemplate"
      />
    </FlotoFormItem>
    <FlotoFormItem
      id="content-input"
      v-model="content"
      :key="`content-${contentRenderCount}`"
      :label="t('content')"
      :vid="`${guid}-content`"
      style="position: relative"
      rules="required"
    >
      <FlotoRichEditor
        v-model="content"
        :min-rows="5"
        :max-height="200"
        :affix-toolbar="false"
        :placeholder="t('content')"
        :disallowed-extensions="['video']"
        :disabled="true"
      />
    </FlotoFormItem>
    <FlotoFormItem
      v-if="fileAttachments && fileAttachments.length"
      id="file-attachment"
      :key="`attachment-${fileAttachmentsRenderCount}`"
      :vid="`${guid}-fileAttachments`"
      :label="tc('attachment')"
    >
      <FlotoAttachment v-model="fileAttachments" disabled />
    </FlotoFormItem>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@/utils/id'
import ResponseTemplatePicker from '@/components/data-picker/response-template-picker.vue'

defineOptions({ name: 'ReplyToRequesterInput' })

const props = defineProps({
  modelValue: { type: Object, default: undefined },
  moduleName: { type: String, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const guid = generateId()
const replyToRequesterId = ref(0)
const contentRenderCount = ref(1)
const fileAttachmentsRenderCount = ref(1)

const content = computed({
  get() {
    return (props.modelValue || {}).content
  },
  set(content) {
    emit('update:modelValue', { ...(props.modelValue || {}), content })
  },
})

const fileAttachments = computed({
  get() {
    return (props.modelValue || {}).fileAttachments
  },
  set(fileAttachments) {
    emit('update:modelValue', { ...(props.modelValue || {}), fileAttachments })
  },
})

function handleSelectedResponseTemplate(item) {
  emit('update:modelValue', {
    ...(props.modelValue || {}),
    content: item.content,
    fileAttachments: item.fileAttachments,
  })
  contentRenderCount.value++
  fileAttachmentsRenderCount.value++
}
</script>
