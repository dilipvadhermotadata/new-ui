<template>
  <div>
    <MultipleFormItems
      v-model="outgoingMailRules"
      button-size="small"
      :show-icon="false"
      sortable
      :default-data="defaultOutgoingEmailRules"
      :sortable-props="{ handle: '.drag-handle' }"
      sort-key="ruleOrder"
    >
      <template v-slot:add-item="{ add }">
        <FlotoAnchorLink :aria-label="tc('add')" class="inline-flex items-center mb-2" @click="add">
          <MIcon name="plus-circle" class="mr-1" />
          <slot name="button-title"></slot>
        </FlotoAnchorLink>
      </template>
      <template v-slot="{ item, remove }">
        <div class="flex items-center">
          <div class="flex-1 min-w-0">
            <OutgoingEmailRuleItem
              :key="item.guid"
              class="rounded border border-solid border-neutral-lighter p-2 my-2"
              :item="item"
              :remove="remove"
              v-bind="$attrs"
              :module-name="moduleName"
              :sub-module-name="subModuleName"
              :qualification-options="qualificationOptions"
            />
          </div>
        </div>
      </template>
    </MultipleFormItems>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import MultipleFormItems from '@components/multiple-form-item.vue'
import { generateId } from '@utils/id'
import OutgoingEmailRuleItem from './outgoing-email-rule-item.vue'

defineOptions({ name: 'OutgoingEmailRulesInput' })

const props = defineProps({
  modelValue: {
    type: Array,
    default() {
      return []
    },
  },
  qualificationOptions: {
    type: Array,
    default() {
      return []
    },
  },
  moduleName: {
    type: String,
    default: undefined,
  },
  subModuleName: {
    type: String,
    default: undefined,
  },
})

const emit = defineEmits(['update:modelValue'])

const { tc } = useI18n()

const guid = generateId()
const defaultOutgoingEmailRules = {
  qualifications: { groups: [], operators: [] },
}

const outgoingMailRules = computed({
  get() {
    return props.modelValue || []
  },
  set(outgoingMailRules) {
    return emit('update:modelValue', outgoingMailRules || [])
  },
})
</script>
