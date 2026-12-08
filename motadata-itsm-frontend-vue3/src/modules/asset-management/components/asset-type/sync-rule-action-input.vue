<template>
  <MRow :gutter="0" class="px-4 py-2 sync-rule-action-input">
    <MCol :size="12" class="flex flex-col">
      <div class="text-neutral-light mb-2 justify-between flex">
        {{ tc('execution_group') }} {{ order }}
        <FlotoAnchorLink
          :aria-label="tc('remove')"
          class="text-neutral-light"
          @click="emit('remove')"
        >
          <MIcon name="times-circle" size="lg" />
        </FlotoAnchorLink>
      </div>
      <FlotoFormItem :label="tc('condition', 2)">
        <QualificationList
          ref="qualificationListRef"
          v-model="modelValue.qualifications"
          :module-name="moduleName"
          :operators="modelValue.qualifications.operators"
          :qualification-options="qualificationOptions"
        />
      </FlotoFormItem>
      <FlotoFormItem v-model="modelValue.fieldMapping" :label="tc('action', 2)" rules="required">
        <SyncRuleFieldMapping v-model="modelValue.fieldMapping" :module-name="moduleName" />
      </FlotoFormItem>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import QualificationList from '@/components/qualification/qualification-list.vue'
import SyncRuleFieldMapping from './sync-rule-field-mapping.vue'

defineOptions({ name: 'SyncRuleActionInput' })

const { tc } = useI18n()

const emit = defineEmits(['update:modelValue', 'remove'])

const props = defineProps({
  parentId: { type: Number, default: undefined },
  modelValue: { type: Object, required: true },
  order: { type: Number, required: true },
  actionOptions: { type: Array, required: true },
  qualificationOptions: { type: Array, required: true },
  moduleName: { type: String, required: true },
})

const qualificationListRef = ref(null)
</script>
<style lang="less" scoped>
.sync-rule-action-input {
  border-radius: 8px;

  border: 1px solid var(--border-color);
}
</style>
