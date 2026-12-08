<template>
  <div class="flex flex-col">
    <!-- Direct mode keeps the rich-text editor; reference mode lets the user point solution/diagnosis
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
          allow-knowledges
          allow-templates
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
        />
      </template>
      <template v-slot:expression>
        <ExpressionBuilder v-model="referenceValue" :placeholder="tc('value')" />
      </template>
    </SelectorCombo>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import ConversationActionAddBox from './conversation-action-add-box.vue'
import SelectorCombo from '@components/workflow/nodes/selector-combo.vue'
import ReferenceFieldSelector from '@components/workflow/nodes/reference-field-selector.vue'
import ExpressionBuilder from '../../expression-builder/expressionBuilder.vue'
import { originOfValue } from '@components/workflow/nodes/helpers/origin-of-value'

defineOptions({ name: 'TicketWorkActionInput' })

const props = defineProps({
  action: {
    type: Object,
    required: true,
    default() {
      return {}
    },
  },
  modelValue: { type: Object, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const originType = ref(originOfValue((props.modelValue || {}).conversationDetails))

// Holds the sibling attachment reference emitted by the picker so it can be set together with the value.
const pendingAttachmentRef = ref(null)

const referenceValue = computed({
  get() {
    return (props.modelValue || {}).conversationDetails
  },
  set(val) {
    const prevContent = (props.modelValue || {}).conversationDetails
    const patch = { ...(props.modelValue || {}), conversationDetails: val }

    if (originOfValue(val) === 'reference' && val !== prevContent) {
      patch.conversationFileAttachments = pendingAttachmentRef.value || []
      pendingAttachmentRef.value = null
    }
    emit('update:modelValue', patch)
  },
})

function onOriginTypeChange(v) {
  originType.value = v
}

function handleChange(change) {
  emit('update:modelValue', {
    ...props.modelValue,
    ...change,
  })
}
</script>
