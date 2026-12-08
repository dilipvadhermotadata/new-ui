<template>
  <FlotoFixedView :gutter="0">
    <MRow :gutter="0" class="px-4">
      <MCol :lg="8" :sm="10" auto-size>
        <FlotoPageHeader
          use-divider
          :use-padding="false"
          :back-link="backRoute"
          :title="t('value_discovery_pattern', { value: t(workflow.id ? 'edit' : 'create') })"
        >
          <template v-slot:after-title>
            <div class="inline-flex justify-end">
              <MButton
                id="create-update-workflow-btn"
                type="submit"
                :loading="processing"
                :disabled="disabled"
                @click="triggerSubmit"
              >
                {{ t(workflow.id ? 'update' : 'create') }}
              </MButton>
              <FlotoLink id="cancel-btn" :to="backRoute" as-button variant="default">
                {{ t('cancel') }}
              </FlotoLink>
            </div>
          </template>
        </FlotoPageHeader>
      </MCol>
    </MRow>
    <FlotoScrollView>
      <MRow :gutter="0" class="mb-4 px-4">
        <MCol :lg="8" :sm="10" auto-size>
          <FlotoForm ref="flotoFormRef" class="flex flex-col flex-1" @submit="handleSubmit">
            <MRow :gutter="0" class="flex-1">
              <MCol :size="12">
                <MRow :gutter="0">
                  <MCol class="mx-2">
                    <FlotoFormItem
                      id="workflow-name-input"
                      v-model="workflow.name"
                      :disabled="disabled"
                      :label="t('name')"
                      :placeholder="t('name')"
                      rules="required|short_text"
                    />
                  </MCol>
                </MRow>
              </MCol>
              <MCol :size="12">
                <MRow :gutter="0">
                  <MCol class="mx-2">
                    <FlotoFormItem :model-value="workflow.type" :label="t('type')" rules="required">
                      <MRadioGroup
                        v-model="workflow.type"
                        as-button
                        :disabled="Boolean(workflow.id)"
                        :options="[
                          {
                            text: tc('classification'),
                            value: 'classification',
                          },
                          { text: tc('discovery'), value: 'discovery' },
                        ]"
                      />
                    </FlotoFormItem>
                  </MCol>
                </MRow>
              </MCol>
              <MCol v-if="workflow.type === Constants.DISCOVERY" :size="12">
                <MRow :gutter="0">
                  <MCol class="mx-2">
                    <FlotoFormItem
                      :label="t('discovery_type')"
                      :model-value="workflow.discoveryPatternType"
                      rules="required"
                    >
                      <MRadioGroup
                        v-model="workflow.discoveryPatternType"
                        as-button
                        :disabled="Boolean(workflow.id)"
                        :options="discoveryTypeOptions"
                      />
                    </FlotoFormItem>
                  </MCol>
                </MRow>
              </MCol>
              <MCol :size="12">
                <MRow :gutter="0">
                  <MCol class="mx-2">
                    <FlotoFormItem
                      id="description-input"
                      v-model="workflow.description"
                      :disabled="disabled"
                      :rows="4"
                      rules="description"
                      :label="t('description')"
                      :placeholder="t('description_instruction')"
                      type="textarea"
                    />
                  </MCol>
                </MRow>
              </MCol>
              <MCol :size="12">
                <MRow :gutter="0">
                  <MCol class="mx-2">
                    <FlotoFormItem :label="tc('condition', 2)">
                      <QualificationList
                        ref="qualificationList"
                        v-model="workflow.qualifications"
                        :disabled="disabled"
                        module-name="dummy"
                        :operators="workflow.qualifications.operators"
                      />
                    </FlotoFormItem>
                  </MCol>
                </MRow>
              </MCol>
              <MCol :size="12">
                <MRow :gutter="0">
                  <MCol :size="12" class="mx-2">
                    <FlotoFormItem
                      id="content-input"
                      :model-value="workflow.tasksDetails"
                      rules="required"
                      :label="tc('pattern')"
                    >
                      <div class="custom-script-content">
                        <CodeEditor
                          v-model="workflow.tasksDetails"
                          :disabled="disabled"
                          :options="{
                            json: true,
                            mode: { name: 'javascript', json: true },
                          }"
                        />
                      </div>
                    </FlotoFormItem>
                  </MCol>
                </MRow>
              </MCol>
            </MRow>
            <template v-slot:submit>
              <span />
            </template>
          </FlotoForm>
        </MCol>
      </MRow>
    </FlotoScrollView>
  </FlotoFixedView>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import CodeEditor from '@/components/code-editor.vue'
import QualificationList from './qualification/qualification-list.vue'

defineOptions({ name: 'WorkflowDefinitionForm' })

const { t, tc } = useI18n()

const props = defineProps({
  defaultValue: { type: Object, required: true },
  processing: { type: Boolean, default: false },
  backRoute: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
})

const flotoFormRef = ref(null)
const emit = defineEmits(['submit'])

const discoveryTypeOptions = [
  {
    text: tc('infrastructure'),
    value: 'infrastructure',
  },
  { text: tc('application'), value: 'application' },
]

const workflow = reactive({
  ...props.defaultValue,
})

function triggerSubmit() {
  flotoFormRef.value?.submit()
}

function handleSubmit() {
  emit('submit', workflow)
}
</script>

<style lang="less">
.custom-script-content {
  height: 60vh;

  .cm-editor {
    height: 60vh !important;
    max-height: none !important;
    min-height: none !important;
  }
}
</style>
