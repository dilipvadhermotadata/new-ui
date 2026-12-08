<template>
  <MRow>
    <MCol>
      <MRow>
        <MCol>
          <FlotoFormItem
            v-model="data.noteName"
            auto-focus
            :label="tc('name')"
            :placeholder="t('name')"
            rules="required|min:1|max:100"
          />
        </MCol>
      </MRow>
      <MRow>
        <MCol>
          <FlotoFormItem
            v-model="data.noteDescription"
            :label="t('description')"
            rules="required|description"
            type="textarea"
            :rows="5"
            :placeholder="t('description')"
          />
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { computed } from 'vue'

defineOptions({
  name: 'PlainTextNoteRuleForm',
})

const { t, tc } = useI18n()

const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({}),
  },
})

const emit = defineEmits(['update:modelValue'])

const data = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
  },
})
</script>
