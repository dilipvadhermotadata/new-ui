<template>
  <FlotoForm ref="formRef" @submit="handleSubmit" :show-notification="false">
    <MCollapse
      v-model:activeKey="activeKey"
      :bordered="false"
      class="size-large collapse-menu grey-header"
      accordion
    >
      <MCollapsePanel
        v-for="section in sections"
        :key="section.key"
        :class="{ 'shadow-sm': activeKey === section.key }"
      >
        <template #header>
          <div class="flex items-center justify-between w-full p-2">
            <div class="flex items-center">
              <MButton
                :id="section.key"
                tabindex="0"
                variant="transparent"
                :aria-label="section.label"
                class="relative !h-12 w-12 !flex items-center justify-center"
                :class="[section.bgColor]"
                @click="setActiveKey(section.key)"
              >
                <MIcon :name="section.icon" size="xl" :class="[section.iconColor]" />
                <div
                  v-if="section.hasCompletionCheck && isSectionComplete(section.key)"
                  class="absolute -top-1 -right-1 z-[1] flex items-center justify-center w-[13px] h-[13px] bg-[var(--success-button-bg)] rounded-full"
                >
                  <MIcon name="check" size="xs" class="!text-white" />
                </div>
              </MButton>
              <div class="ml-2">
                <h6 class="mb-0 font-500">{{ t(section.label) }}</h6>
                <p class="opacity-70">
                  {{ t(section.description) }}
                </p>
              </div>
            </div>
          </div>
        </template>
        <MRow>
          <MCol>
            <component
              :is="section.component"
              v-model="formData"
              :disabled="getSectionDisabled(section.key)"
              :oob-mode="getSectionOobMode(section.key)"
            />
          </MCol>
        </MRow>
      </MCollapsePanel>
    </MCollapse>
    <template #submit>
      <slot name="submit">
        <span />
      </slot>
    </template>
  </FlotoForm>
</template>

<script setup>
import { defineAsyncComponent, ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
// Only the active tab renders via <component :is>, so the rest are pure
// download weight until opened.
const GeneralSection = defineAsyncComponent(() => import('./general-section.vue'))
const AgentOperatingPrinciplesSection = defineAsyncComponent(
  () => import('./agent-operating-principles-section.vue')
)
const KnowledgeToolsSection = defineAsyncComponent(() => import('./knowledge-tools-section.vue'))
const InteractiveActionsSection = defineAsyncComponent(
  () => import('./interactive-actions-section.vue')
)
const ResponsibleAISection = defineAsyncComponent(() => import('./responsible-ai-section.vue'))
import { useNotifications } from '@/composables/useNotifications'

const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({}),
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  isOob: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue', 'submit'])

const { t } = useI18n()
const { errorNotification } = useNotifications()

const formRef = ref(null)
const activeKey = ref('general')

const formData = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})

// OOB sections that should be fully disabled
const oobDisabledSections = ['general', 'operating-principles', 'interactive-actions']
// OOB sections that should have partial editing (oobMode)
const oobPartialSections = ['knowledge-tools', 'responsible-ai']

const getSectionDisabled = (sectionKey) => {
  if (props.disabled) return true
  if (props.isOob && oobDisabledSections.includes(sectionKey)) return true
  return false
}

const getSectionOobMode = (sectionKey) => {
  if (props.isOob && oobPartialSections.includes(sectionKey)) return true
  return false
}

const sections = [
  {
    key: 'general',
    icon: 'agent-information',
    label: 'general',
    iconColor: '!text-blue-600',
    bgColor: '!bg-[var(--ai-agent-general-bg)]',
    description: 'general_description',
    component: GeneralSection,
    hasCompletionCheck: true,
  },
  {
    key: 'operating-principles',
    icon: 'agent-operating',
    label: 'agent_operating_principles',
    iconColor: '!text-purple-600',
    bgColor: '!bg-[var(--ai-agent-operating-bg)]',
    description: 'agent_operating_principles_description',
    component: AgentOperatingPrinciplesSection,
    hasCompletionCheck: true,
  },
  {
    key: 'knowledge-tools',
    icon: 'lightbulb',
    label: 'knowledge_and_tools',
    iconColor: '!text-indigo-600',
    bgColor: '!bg-[var(--ai-agent-knowledge-bg)]',
    description: 'knowledge_and_tools_description',
    component: KnowledgeToolsSection,
    hasCompletionCheck: true,
  },
  {
    key: 'interactive-actions',
    icon: 'interactive-actions',
    label: 'interactive_actions',
    iconColor: '!text-orange-600',
    bgColor: '!bg-[var(--ai-agent-interactive-bg)]',
    description: 'interactive_actions_description',
    component: InteractiveActionsSection,
    hasCompletionCheck: true,
  },
  {
    key: 'responsible-ai',
    icon: 'responsible-ai',
    label: 'responsible_ai',
    iconColor: '!text-red-600',
    bgColor: '!bg-[var(--ai-agent-responsible-bg)]',
    description: 'responsible_ai_description',
    component: ResponsibleAISection,
    hasCompletionCheck: true,
  },
]

const setActiveKey = (key) => {
  activeKey.value = key
}

const isSectionComplete = (section) => {
  if (section === 'general') {
    return formData.value.name && formData.value.name.trim()
  }
  if (section === 'operating-principles') {
    return (
      formData.value.persona &&
      formData.value.persona.trim() &&
      formData.value.goal &&
      formData.value.goal.trim() &&
      formData.value.instruction &&
      formData.value.instruction.trim()
    )
  }
  if (section === 'interactive-actions') {
    return (
      formData.value.welcomeMessage &&
      formData.value.welcomeMessage.trim() &&
      formData.value.suggestedActions &&
      formData.value.suggestedActions.length > 0
    )
  }
  if (section === 'responsible-ai') {
    return (
      formData.value.restrictedWords &&
      formData.value.restrictedWords.length > 0 &&
      formData.value.restrictedTopics &&
      formData.value.restrictedTopics.length > 0 &&
      formData.value.piiConfig &&
      formData.value.piiConfig.enabled &&
      formData.value.piiConfig.entities &&
      formData.value.piiConfig.entities.length > 0
    )
  }
  if (section === 'knowledge-tools') {
    return (
      formData.value.aiKnowledgeRetrievalConfig &&
      formData.value.aiKnowledgeRetrievalConfig.aiKnowledgeSetIds &&
      formData.value.aiKnowledgeRetrievalConfig.aiKnowledgeSetIds.length > 0
    )
  }
  return true
}

const validateRequiredFields = () => {
  const errors = []

  // General Section
  if (!formData.value.name || !formData.value.name.trim()) {
    errors.push({ section: 'general', message: t('agent_name_required') })
  }

  // Operating Principles Section
  if (!formData.value.persona || !formData.value.persona.trim()) {
    errors.push({
      section: 'operating-principles',
      message: t('agent_persona_required'),
    })
  }
  if (!formData.value.goal || !formData.value.goal.trim()) {
    errors.push({
      section: 'operating-principles',
      message: t('agent_goal_required'),
    })
  }

  if (errors.length > 0) {
    errorNotification({
      message: t('validation_failed'),
      description: t('please_fill_required_fields'),
    })

    // Expand the first section with an error
    activeKey.value = errors[0].section
    return false
  }

  return true
}

const handleSubmit = () => {
  emit('submit', formData.value)
}

const submit = () => {
  if (!validateRequiredFields()) {
    formRef.value?.validate()
    return
  }
  formRef.value?.submit()
}

defineExpose({
  submit,
})
</script>
