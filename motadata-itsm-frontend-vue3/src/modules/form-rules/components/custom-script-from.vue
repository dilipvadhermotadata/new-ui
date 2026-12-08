<template>
  <MRow :gutter="0">
    <MCol :size="12">
      <MRow :gutter="0">
        <MCol :size="6">
          <FlotoFormItem
            id="name-input"
            v-model="formData.name"
            :disabled="disabled"
            :placeholder="t('name')"
            rules="required|short_text"
            :label="t('name')"
          />
        </MCol>
      </MRow>
      <FlotoFormItem
        id="decription-input"
        v-model="formData.description"
        :rows="3"
        rules="description"
        :label="t('description')"
        :placeholder="t('description_instruction')"
        type="textarea"
      />
      <FlotoFormItem
        id="content-input"
        v-model="formData.content"
        rules="required"
        :label="tc('content')"
      >
        <div class="custom-script-content">
          <CodeEditor
            v-model="formData.content"
            :options="{
              mode: 'text/javascript',
            }"
          />
        </div>
      </FlotoFormItem>
    </MCol>
  </MRow>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import CodeEditor from '@components/code-editor.vue'

defineOptions({ name: 'CustomScriptForm' })

defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
  disabled: { type: Boolean, default: false },
})

const { t, tc } = useI18n()
</script>

<style lang="less">
.custom-script-content {
  height: 60vh;

  .cm-editor {
    height: 60vh !important;
    max-height: none !important;
    min-height: none !important;
    background-color: var(--code-mirror-bg);
  }
}
</style>
