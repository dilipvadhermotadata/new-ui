<template>
  <div class="flex flex-col">
    <!-- Direct mode keeps the rich-text editor; reference mode lets the user point the note content
         at another node's output (resolved at runtime as $.ReferenceValueRest.{{nodeId.field}}). -->
    <SelectorCombo
      v-model="referenceValue"
      :value-origin-type="originType"
      :class="['w-full', { 'sc-vertical': originType === 'direct' }]"
      @update:valueOriginType="onOriginTypeChange"
    >
      <template v-slot:direct>
        <ConversationActionAddBox
          :conversation="modelValue"
          :allow-knowledges="allowKnowledges"
          :allow-templates="allowTemplates"
          :allow-consider-as-first-response="allowConsiderAsFirstResponse"
          :action="action"
          v-bind="$attrs"
          @change="handleChange"
        />
      </template>
      <template v-slot:reference>
        <ReferenceFieldSelector
          v-model="referenceValue"
          :placeholder="tc('select')"
          input-type="description"
          value-type="string"
          :drawer-title="t('select_attribute')"
          @attachment-reference="(ref) => (pendingAttachmentRef = ref)"
          @flag-reference="(ref) => (pendingFirstResponseRef = ref)"
        />
      </template>
      <template v-slot:expression>
        <ExpressionBuilder v-model="referenceValue" :placeholder="tc('value')" />
      </template>
    </SelectorCombo>
  </div>
</template>

<script setup>
import { computed, ref, useAttrs } from 'vue'
import constants from '@/constants'
import { useI18n } from '@/composables/useI18n'
import ConversationActionAddBox from './conversation-action-add-box.vue'
import SelectorCombo from '@components/workflow/nodes/selector-combo.vue'
import ReferenceFieldSelector from '@components/workflow/nodes/reference-field-selector.vue'
import ExpressionBuilder from '../../expression-builder/expressionBuilder.vue'
import { originOfValue } from '@components/workflow/nodes/helpers/origin-of-value'

defineOptions({ name: 'ConversationActionInput', inheritAttrs: false })

const props = defineProps({
  modelValue: { type: Object, default: undefined },
  action: {
    type: Object,
    required: true,
    default() {
      return {}
    },
  },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const attrs = useAttrs()

const originType = ref(originOfValue((props.modelValue || {}).conversationDetails))

// Holds the sibling references emitted by the picker (attachment + first-response flag) so they can be set
// together with the chosen value.
const pendingAttachmentRef = ref(null)
const pendingFirstResponseRef = ref(null)

const referenceValue = computed({
  get() {
    return (props.modelValue || {}).conversationDetails
  },
  set(val) {
    const prevContent = (props.modelValue || {}).conversationDetails
    const patch = { ...(props.modelValue || {}), conversationDetails: val }

    if (originOfValue(val) === 'reference' && val !== prevContent) {
      patch.conversationFileAttachments = pendingAttachmentRef.value || []
      patch.conversationConsiderAsFirstResponse = pendingFirstResponseRef.value || false
      pendingAttachmentRef.value = null
      pendingFirstResponseRef.value = null
    }
    emit('update:modelValue', patch)
  },
})

function onOriginTypeChange(v) {
  originType.value = v
}

const allowConsiderAsFirstResponse = computed(() => {
  return attrs['module-name'] === constants.REQUEST
})

const allowKnowledges = computed(() => {
  return [constants.REQUEST, constants.PROBLEM].indexOf(attrs['module-name']) >= 0
})

const allowTemplates = computed(() => {
  return attrs['module-name'] === constants.REQUEST
})

function handleChange(change) {
  emit('update:modelValue', {
    ...props.modelValue,
    ...change,
  })
}
</script>
