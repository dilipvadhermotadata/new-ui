<template>
  <div>
    <MRow :gutter="0">
      <MCol :size="6">
        <FlotoFormItem
          id="name"
          v-model="noteName"
          auto-focus
          :placeholder="t('note_name')"
          rules="required|max:100"
        />
      </MCol>
    </MRow>
    <MRow :gutter="0">
      <MCol :size="12">
        <FlotoFormItem id="description-input" :label="tc('note_description')">
          <!-- Direct mode keeps the textarea; reference mode points the note content at another node's
               output (resolved at runtime as $.ReferenceValueRest.{{nodeId.field}}). -->
          <SelectorCombo
            v-model="noteDescription"
            :value-origin-type="originType"
            :class="['w-full', { 'sc-vertical': originType === 'direct' }]"
            @update:valueOriginType="onOriginTypeChange"
          >
            <template v-slot:direct>
              <FlotoFormItem
                id="description-direct-input"
                v-model="noteDescription"
                :placeholder="tc('note_description')"
                :validation-label="tc('note_description')"
                rules="required|max:4000"
                :rows="8"
                type="textarea"
              />
            </template>
            <template v-slot:reference>
              <ReferenceFieldSelector
                v-model="noteDescription"
                :placeholder="tc('select')"
                input-type="description"
                value-type="string"
                :drawer-title="t('select_attribute')"
              />
            </template>
            <template v-slot:expression>
              <ExpressionBuilder v-model="noteDescription" :placeholder="tc('note_description')" />
            </template>
          </SelectorCombo>
        </FlotoFormItem>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useModelFields } from '../../../composables/useModelField'
import { useI18n } from '@/composables/useI18n'
import SelectorCombo from '@components/workflow/nodes/selector-combo.vue'
import ReferenceFieldSelector from '@components/workflow/nodes/reference-field-selector.vue'
import ExpressionBuilder from '../../expression-builder/expressionBuilder.vue'
import { originOfValue } from '@components/workflow/nodes/helpers/origin-of-value'

defineOptions({ name: 'NoteActionInput' })

const props = defineProps({
  modelValue: { type: Object, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const { noteName, noteDescription } = useModelFields(props, emit, ['noteName', 'noteDescription'])

const originType = ref(originOfValue((props.modelValue || {}).noteDescription))

function onOriginTypeChange(v) {
  originType.value = v
}
</script>
