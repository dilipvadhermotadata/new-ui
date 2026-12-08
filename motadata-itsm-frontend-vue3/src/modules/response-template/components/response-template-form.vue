<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <FlotoFormItem
        id="name-input"
        v-model="templateData.name"
        :placeholder="t('name')"
        rules="required|short_text"
        :label="t('name')"
      />
      <FlotoFormItem
        :label="t('content')"
        rules="required"
        v-model="templateData.content"
        style="position: relative"
      >
        <KeywordSelector
          is-response-template
          module-name="request"
          placement="bottomLeft"
          @selected="insertKeywordForContent"
          @hide="contentKeywordSelectorHide"
        />
        <div class="inline-block w-full">
          <FlotoRichEditor
            id="content-input"
            ref="templateContent"
            v-model="templateData.content"
            :placeholder="t('content')"
          />
        </div>
      </FlotoFormItem>
      <FlotoFormItem id="file-attachments" :label="tc('attachment', 2)">
        <FlotoAttachment v-model="templateData.fileAttachments" />
      </FlotoFormItem>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import KeywordSelector from '@/components/email-keywords/keyword-selector.vue'

defineOptions({ name: 'ResponseTemplateForm' })

const props = defineProps({
  templateData: { type: Object, required: true },
})

const { t, tc } = useI18n()

const templateContent = ref(null)

function insertKeywordForContent(keyword) {
  templateContent.value.addContentAtCurrentPosition(keyword.keyword)
}

function contentKeywordSelectorHide() {
  templateContent.value.focus()
}
</script>
