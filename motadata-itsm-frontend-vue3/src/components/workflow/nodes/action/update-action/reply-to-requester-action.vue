<template>
  <div class="flex flex-col">
    <!-- Direct mode keeps the rich-text editor + response template; reference mode points the reply content
         at another node's output (resolved at runtime as $.ReferenceValueRest.{{nodeId.field}}). -->
    <SelectorCombo
      v-model="referenceValue"
      :value-origin-type="originType"
      :class="['w-full', { 'sc-vertical': originType === 'direct' }]"
      @update:valueOriginType="onOriginTypeChange"
    >
      <template v-slot:direct>
        <FlotoFormItem
          id="content-input"
          :key="`content-${contentRenderCount}`"
          :vid="`${guid}-content`"
          class="relative"
          rules="required"
          :model-value="content"
        >
          <FlotoRichEditor
            v-model="content"
            :min-rows="5"
            :max-height="200"
            :affix-toolbar="false"
            :placeholder="t('content')"
            :disallowed-extensions="['video']"
            class="conversation-action-add-box"
          >
            <!-- Attachments live INSIDE the editor (matches ConversationActionAddBox):
                 an upload button in the toolbar + the uploaded-file list below the content. -->
            <template v-slot:attachments-list>
              <div
                :class="{ 'border-top': fileAttachments && fileAttachments.length > 0 }"
                class="px-2 pb-2"
              >
                <FlotoAttachment v-model="fileAttachments" only-list />
              </div>
            </template>
            <template v-slot:extra-actions>
              <InsertResponseTemplate
                hide-suggested-response-template
                :resource="resource"
                @selected="handleInsertTemplate"
              />
              <EditorButton :title="tc('attachment')">
                <FlotoAttachment
                  v-model="fileAttachments"
                  :show-label="false"
                  :show-upload-list="false"
                  as-link
                />
              </EditorButton>
            </template>
          </FlotoRichEditor>
        </FlotoFormItem>
      </template>
      <template v-slot:reference>
        <ReferenceFieldSelector
          v-model="referenceValue"
          :placeholder="tc('select')"
          input-type="description"
          value-type="string"
          :drawer-title="t('select_attribute')"
          @attachment-reference="(ref) => (pendingAttachmentRef = ref)"
        />
      </template>
      <template v-slot:expression>
        <ExpressionBuilder v-model="referenceValue" :placeholder="t('content')" />
      </template>
    </SelectorCombo>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useModelField } from '../../../composables/useModelField'
import { useI18n } from '@/composables/useI18n'
import InsertResponseTemplate from '@components/conversation/insert-response-template.vue'
import SelectorCombo from '@components/workflow/nodes/selector-combo.vue'
import ReferenceFieldSelector from '@components/workflow/nodes/reference-field-selector.vue'
import ExpressionBuilder from '../../expression-builder/expressionBuilder.vue'
import EditorButton from '@components/editor/editor-button.vue'
import { generateId } from '@utils/id'
import { originOfValue } from '@components/workflow/nodes/helpers/origin-of-value'

defineOptions({ name: 'ReplyToRequesterInput' })

const props = defineProps({
  modelValue: { type: Object, default: undefined },
  moduleName: { type: String, default: undefined },
  resource: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const guid = generateId()
const contentRenderCount = ref(1)

const originType = ref(originOfValue((props.modelValue || {}).content))

const pendingAttachmentRef = ref(null)

const content = useModelField(props, emit, 'content')

const fileAttachments = computed({
  get() {
    const fa = (props.modelValue || {}).fileAttachments
    return Array.isArray(fa) ? fa : []
  },
  set(fileAttachments) {
    if (originOfValue((props.modelValue || {}).content) !== 'direct') return
    emit('update:modelValue', { ...(props.modelValue || {}), fileAttachments })
  },
})

const referenceValue = computed({
  get() {
    return (props.modelValue || {}).content
  },
  set(val) {
    const prevContent = (props.modelValue || {}).content
    const patch = { ...(props.modelValue || {}), content: val }

    if (originOfValue(val) === 'reference' && val !== prevContent) {
      patch.fileAttachments = pendingAttachmentRef.value || []
      pendingAttachmentRef.value = null
    }
    emit('update:modelValue', patch)
  },
})

function onOriginTypeChange(v) {
  originType.value = v
}

function handleInsertTemplate(item) {
  emit('update:modelValue', {
    ...(props.modelValue || {}),
    content: item.content,
    fileAttachments: item.fileAttachments,
  })
  contentRenderCount.value++
}
</script>

<style lang="less" src="./conversation-action-add-box.less"></style>
