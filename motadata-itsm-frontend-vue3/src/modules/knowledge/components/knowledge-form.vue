<template>
  <FlotoFixedView>
    <MRow :gutter="0">
      <MCol :lg="8" :sm="10" auto-size>
        <FlotoPageHeader
          use-divider
          :back-link="backLink"
          :title="t(kb.id ? 'edit_knowledge' : 'create_knowledge')"
        >
          <template #after-title>
            <div class="inline-flex justify-end">
              <MButton
                id="save-as-draft-update-draft-btn"
                class="!mx-1"
                :loading="processing"
                @click="formRef.submit()"
              >
                {{
                  t(
                    kb.id
                      ? kb.status === 'published'
                        ? 'save_as_draft'
                        : 'update_draft'
                      : 'save_as_draft'
                  )
                }}
              </MButton>
              <FlotoLink id="cancel-btn" :to="backLink" as-button variant="default">
                {{ t('cancel') }}
              </FlotoLink>
            </div>
          </template>
        </FlotoPageHeader>
      </MCol>
    </MRow>
    <FlotoScrollView class="flex-1 min-h-0">
      <FlotoForm ref="formRef" @submit="handleSubmit">
        <!-- Title Field - Large -->
        <MRow :gutter="0" class="px-2">
          <MCol :lg="8" :sm="10" auto-size>
            <FlotoFormItem
              id="title-input"
              v-model="kb.subject"
              :placeholder="t('title')"
              :label="t('title')"
              rules="required|subject"
            />
          </MCol>
        </MRow>

        <!-- Folder Field - Small -->
        <MRow :gutter="0" class="px-2">
          <MCol :lg="4" :sm="10" auto-size>
            <FlotoFormItem
              id="folder-picker"
              v-model="kb.folderId"
              :label="t('folder')"
              rules="required"
            >
              <FolderPicker v-model="kb.folderId" />
            </FlotoFormItem>
          </MCol>
        </MRow>

        <!-- Expiry Date - Medium -->
        <MRow :gutter="0" class="px-2">
          <MCol :lg="4" :sm="10" auto-size>
            <FlotoFormItem id="expiry-date" v-model="kb.expiryDate" :label="t('expiry_date')">
              <FlotoDatePicker
                v-model="kb.expiryDate"
                :min-date="Moment().add(1, 'day').valueOf()"
                :show-time="false"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>

        <!-- Attachments - Large -->
        <MRow :gutter="0" class="px-2">
          <MCol :lg="10" :sm="10" auto-size>
            <FlotoFormItem
              id="attachment-btn"
              v-model="kb.fileAttachments"
              :label="t('attachment', {}, { plural: 2 })"
            >
              <FlotoAttachment v-model="kb.fileAttachments" use-public-api />
            </FlotoFormItem>
          </MCol>
        </MRow>

        <!-- Tags - Medium -->
        <MRow :gutter="0" class="px-2">
          <MCol :lg="6" :sm="10" auto-size>
            <FlotoFormItem id="tags-picker" v-model="kb.tags" :label="t('tag', {}, { plural: 2 })">
              <FlotoTagsPicker v-model="kb.tags" />
            </FlotoFormItem>
          </MCol>
        </MRow>

        <!-- Content - Full Width -->
        <MRow :gutter="0" class="px-2">
          <MCol :lg="8" :sm="10" auto-size>
            <FlotoFormItem
              id="content-input"
              v-model="kb.content"
              :label="t('content')"
              rules="required"
            >
              <FlotoRichEditor
                v-model="kb.content"
                use-public-api
                :min-rows="8"
                :placeholder="t('content')"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <template #submit>
          <span />
        </template>
      </FlotoForm>
    </FlotoScrollView>
  </FlotoFixedView>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { DraftPublishedStatusOptions } from '@utils/status'
import FolderPicker from './folder-picker.vue'
import Moment from 'moment'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useModules } from '@/composables/useModules'

defineOptions({ name: 'KnowledgeForm' })

const props = defineProps({
  defaultValue: {
    type: Object,
    default() {
      return {}
    },
  },
  processing: { type: Boolean, default: false },
})

const emit = defineEmits(['submit'])

const { t } = useI18n()

// expose for template usage
// Moment is used directly in template for min-date calculation
// no need to wrap, just reference

const kb = ref({ ...props.defaultValue })
const statusOptions = DraftPublishedStatusOptions()
const formRef = ref(null)

const route = useRoute()
const { getModuleRoute } = useModules()
const backLink = computed(() => getModuleRoute('knowledge', ''))

watch(
  () => props.defaultValue,
  (val) => {
    kb.value = { ...val }
  }
)

const handleSubmit = () => {
  emit('submit', kb.value)
}

// make Moment available to template
// eslint-disable-next-line no-undef
// expose to template scope
// Using defineExpose is not required; reference directly
</script>
