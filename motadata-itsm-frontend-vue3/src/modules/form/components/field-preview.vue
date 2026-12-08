<template>
  <MCol
    :id="`field-preview-${field.id}`"
    :key="`field-preview-${field.id}`"
    class="single-control"
    :class="widthClassOverride"
  >
    <component
      :is="previewControl"
      :field="field"
      mode="builder"
      :section-id="sectionId"
      :value="fieldDefaultValue"
      :placeholder="field.attributes.placeholder"
      v-bind="attrs"
    >
      <template v-if="field.type === 'section'">
        <!-- Placeholder sits outside the draggable: Sortable counts every direct
             child as a drop slot, which would shift newDraggableIndex by one. -->
        <div class="w-full h-full relative">
          <VueDraggable
            v-model="sectionFields"
            class="w-full flex flex-row flex-wrap h-full content-start"
            :group="{ name: 'control', put: putFn }"
            :animation="150"
            :fallback-on-body="true"
            :swap-threshold="0.65"
            :disabled="attrs['disabled']"
            :clone="keepIdentity"
            @add="handleSectionFieldAdd"
            @update="handleSectionFieldMove"
            @remove="handleSectionFieldRemove"
            @start="methods.onDraggingStarted"
            @end="methods.onDraggingEnded"
          >
            <FieldPreview
              v-for="element in sectionFields"
              :key="element.guid"
              :field="element"
              :section-id="element.guid"
              :placeholder="field.attributes.placeholder"
              :module-name="attrs['module-name']"
              :current-editing-item="attrs['current-editing-item']"
              :current-hover-active-item-id="attrs['current-hover-active-item-id']"
              :is-dragging="attrs['is-dragging']"
              :allow-split-field="attrs['allow-split-field']"
              :hide-action="attrs['hide-action']"
              :disabled="attrs['disabled']"
              @duplicate="methods.duplicateField(element, field.guid)"
              @field-change="updateSectionField"
              @field-remove="removeSectionField"
              @field-remove-trigger="methods.setCurrentHoverActiveItemId(element.guid)"
              @field-edit="methods.setCurrentActiveItem(element, undefined, field.guid)"
              @field-hover-clear="methods.clearCurrentHoverActiveItemId"
            />
          </VueDraggable>
          <div
            v-if="sectionFields.length === 0"
            class="p-4 flex items-center justify-center absolute inset-0 w-full pointer-events-none"
          >
            {{ t('form_placeholder_text') }}
          </div>
        </div>
      </template>
    </component>
  </MCol>
</template>

<script setup>
import { computed, useAttrs } from 'vue'
import Moment from 'moment'
import { VueDraggable } from 'vue-draggable-plus'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { methods } from '../state'

import Section from './fields/section.vue'
import Text from './fields/text.vue'
import Dropdown from './fields/dropdown.vue'
import Dependent from './fields/dependent.vue'
import Radio from './fields/radio.vue'
import Checkbox from './fields/checkbox.vue'
import Attachment from './fields/attachment.vue'
import Label from './fields/label.vue'
import Datetime from './fields/datetime.vue'
import System from './fields/system.vue'
import Spacer from './fields/spacer.vue'
import Api from './fields/api.vue'
import Dynamic from './fields/dynamic.vue'
import Rating from './fields/rating.vue'
import Slider from './fields/slider.vue'
import BooleanField from './fields/boolean.vue'
import RichTextArea from './fields/rich-text-area.vue'
import Url from './fields/url.vue'
import Currency from './fields/currency.vue'

defineOptions({
  name: 'FieldPreview',
})

const props = defineProps({
  field: { type: Object, required: true },
  sectionId: { type: String, required: false, default: undefined },
})

const { t } = useI18n()
const attrs = useAttrs()

// Tailwind flex-basis override for each Tailwind width-class.
// Drives the field's rendered width via CSS directly so we don't depend on MCol's
// size→span grid math (which is unreliable inside the flex-row preview canvas).
const WIDTH_CLASS_TO_BASIS = {
  'w-1/2': '!basis-1/2',
  'w-1/3': '!basis-1/3',
  'w-2/3': '!basis-2/3',
  'w-1/4': '!basis-1/4',
  'w-3/4': '!basis-3/4',
  'w-1/5': '!basis-1/5',
  'w-2/5': '!basis-2/5',
  'w-3/5': '!basis-3/5',
  'w-4/5': '!basis-4/5',
  'w-full': '!basis-full',
}

const widthClassOverride = computed(() => {
  // Sections always span the full row, regardless of any stale widthClass.
  if (props.field.type === 'section') {
    return '!w-full !flex-grow !basis-full'
  }
  const widthClass = props.field.attributes?.widthClass || 'w-full'
  return `!max-w-full ${WIDTH_CLASS_TO_BASIS[widthClass] || '!basis-full'}`
})

const previewControl = computed(() => {
  if (props.field.type === 'section') {
    return Section
  }
  if (props.field.type === 'spacer') {
    return Spacer
  }
  if (props.field.type === 'dropdown') {
    return Dropdown
  }
  if (props.field.type === 'dependent') {
    return Dependent
  }
  if (props.field.type === 'radio') {
    return Radio
  }
  if (props.field.type === 'checkbox') {
    return Checkbox
  }
  if (props.field.type === 'upload') {
    return Attachment
  }
  if (props.field.type === 'label') {
    return Label
  }
  if (props.field.type === 'datetime') {
    return Datetime
  }
  if (props.field.type === 'api') {
    return Api
  }
  if (props.field.type === 'dynamic') {
    return Dynamic
  }
  if (props.field.type === 'rating') {
    return Rating
  }
  if (props.field.type === 'slider') {
    return Slider
  }
  if (props.field.type === 'boolean') {
    return BooleanField
  }
  if (props.field.type === 'richtextarea') {
    return RichTextArea
  }
  if (props.field.type === 'url') {
    return Url
  }
  if (props.field.type === 'currency') {
    return Currency
  }
  if (props.field.isSystemField) {
    return System
  }
  return Text
})

const fieldDefaultValue = computed(() => {
  const { type, defaultValue } = props.field
  if (
    props.field.type === 'datetime' &&
    props.field.defaultValue &&
    (props.field.defaultValue === Constants.CURRENT_DATE_VALUE ||
      props.field.defaultValue === Constants.CURRENT_DATE_TIME_VALUE ||
      props.field.defaultValue === Constants.CURRENT_DATE_TIME ||
      props.field.defaultValue === Constants.CURRENT_DATE_TODAY)
  ) {
    return Moment().valueOf()
  }
  return defaultValue
})

const sectionFields = computed({
  get: () => props.field.fields || [],
  set: (val) => {
    props.field.fields = val
  },
})

// vue-draggable-plus deep-clones dragged items by default; the form state tracks
// fields by object identity, so hand over the original.
const keepIdentity = (element) => element

const handleSectionFieldAdd = ({ clonedData: element, newDraggableIndex: newIndex }) => {
  if ([Constants.CHANGE, Constants.RELEASE].indexOf(attrs['module-name']) >= 0) {
    element.stage = props.field.stage
  }
  if (!element.id) {
    methods.setCurrentActiveItem(element, newIndex, props.field.guid)
    return
  }
  methods.addFormElement(element, newIndex, props.field.guid, true)
}

const handleSectionFieldMove = ({ newDraggableIndex, oldDraggableIndex }) => {
  methods.moveElement(newDraggableIndex, oldDraggableIndex, props.field.guid)
}

// `data` is captured at drag start — v-model has already spliced the item out by now.
const handleSectionFieldRemove = ({ data }) => {
  methods.removeFormElement(data, props.field.guid)
}

const updateSectionField = (field) => methods.updateSingleField(field, props.field.guid, true)
const removeSectionField = (field) => methods.removeFormElement(field, props.field.guid, true)

// Sortable.js `put` callback — disallow dropping sections or system fields into a section.
const putFn = (_to, _from, element) => {
  if (element.getAttribute('data-field-type') === 'section') return false
  const source = element.children.length ? element.children[0] : element
  const sourceType = source.getAttribute('data-field-type')
  return sourceType !== 'system' && sourceType !== 'section'
}
</script>

<style lang="less" scoped>
.single-control {
  flex: unset;
  user-select: none;
  transition: width 0.4s ease;
  margin-bottom: 0.5rem;
  padding-left: 0.25rem;
  padding-right: 0.25rem;
}
</style>
