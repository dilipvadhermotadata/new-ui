<template>
  <div class="step-1-config h-full flex flex-col">
    <div class="flex-1 overflow-y-auto pr-2">
      <FlotoForm ref="formRef">
        <FlotoFormItem
          :label="t('website_url')"
          rules="required"
          v-model="internalData.url"
          placeholder="https://example.com"
          class="w-full"
        />

        <!-- Advanced Crawling Options -->
        <MCollapse :bordered="true" accordion class="collapse-menu grey-header">
          <MCollapsePanel key="1">
            <template #header>
              <div class="flex items-center gap-2 font-medium">
                <MIcon name="cog" />
                {{ t('advanced_crawling_options') }}
              </div>
            </template>

            <div>
              <MRow :gutter="16">
                <MCol :span="12" class="p-0">
                  <FlotoFormItem
                    v-model="internalData.depth"
                    type="number"
                    rules="required"
                    :min="1"
                    :precision="0"
                    :validation-label="t('depth')"
                    class="w-full"
                  >
                    <template #label>
                      <div class="flex items-center gap-1">
                        <span>{{ t('depth') }}</span>
                        <MTooltip>
                          <template #trigger>
                            <MIcon name="info-circle" class="text-primary cursor-pointer" />
                          </template>
                          {{ t('depth_desc') }}
                        </MTooltip>
                      </div>
                    </template>
                  </FlotoFormItem>
                </MCol>
                <MCol :span="12" class="p-0">
                  <FlotoFormItem
                    v-model="internalData.maxUrls"
                    type="number"
                    rules="required"
                    :min="1"
                    :precision="0"
                    :validation-label="t('max_urls')"
                    class="w-full mb-0"
                  >
                    <template #label>
                      <div class="flex items-center gap-1">
                        <span>{{ t('max_urls') }}</span>
                        <MTooltip>
                          <template #trigger>
                            <MIcon name="info-circle" class="text-primary cursor-pointer" />
                          </template>
                          {{ t('max_urls_desc') }}
                        </MTooltip>
                      </div>
                    </template>
                  </FlotoFormItem>
                </MCol>
              </MRow>
              <MRow :gutter="16">
                <MCol :span="12" class="">
                  <div class="mb-4">
                    <div class="flex items-center gap-1">
                      <span class="text-sm font-medium">{{ t('use_sitemap') }}</span>
                      <MTooltip>
                        <template #trigger>
                          <MIcon name="info-circle" class="text-primary cursor-pointer" />
                        </template>
                        {{ t('use_sitemap_desc') }}
                      </MTooltip>
                    </div>
                    <MSwitch v-model:checked="internalData.useSitemap" size="small" />
                  </div>
                </MCol>
                <MCol :span="12" class="">
                  <div class="mb-4">
                    <div class="flex items-center gap-1">
                      <span class="text-sm font-medium">{{ t('deep_crawl') }}</span>
                      <MTooltip>
                        <template #trigger>
                          <MIcon name="info-circle" class="text-primary cursor-pointer" />
                        </template>
                        {{ t('deep_crawl_desc') }}
                      </MTooltip>
                    </div>
                    <MSwitch v-model:checked="internalData.deepCrawl" size="small" />
                  </div>
                </MCol>
              </MRow>
            </div>
          </MCollapsePanel>
        </MCollapse>

        <!-- Chunk Config Accordion -->
        <ChunkConfigAccordion
          v-model:maxChunkLength="internalData.chunkSize"
          v-model:chunkOverlap="internalData.chunkOverlap"
        />
        <template #submit><span></span></template>
      </FlotoForm>
    </div>

    <WebsiteCrawlingScheduleModal
      v-model:open="isSchedulerModalOpen"
      v-model="internalData.schedule"
      :ai-knowledge-id="aiKnowledgeSourceId"
      @save="onScheduleSave"
    />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import WebsiteCrawlingScheduleModal from './WebsiteCrawlingScheduleModal.vue'
import ChunkConfigAccordion from '../ChunkConfigAccordion.vue'

const { t } = useI18n()

const props = defineProps(['modelValue', 'loading', 'aiKnowledgeSourceId'])
const emit = defineEmits(['update:modelValue', 'continue', 'reset'])

const formRef = ref(null)
const isSchedulerModalOpen = ref(false)

const internalData = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val),
})

const validate = async () => {
  if (formRef.value) {
    return await formRef.value.validate()
  }
  return true
}

const openSchedulerModal = () => {
  isSchedulerModalOpen.value = true
}

const onScheduleSave = (schedule) => {
  internalData.value.schedule = schedule
}

defineExpose({
  validate,
})
</script>
