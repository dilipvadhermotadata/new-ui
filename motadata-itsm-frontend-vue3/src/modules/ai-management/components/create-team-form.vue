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
            <div v-if="section.key === 'agent-assignment'" class="w-full">
              <component
                :is="section.component"
                v-model="formData"
                component-props="team"
                :validation-rules="section.validationRules"
                :disabled="getSectionDisabled(section.key)"
                :oob-mode="getSectionOobMode(section.key)"
              />
            </div>
            <component
              v-else
              :is="section.component"
              v-model="formData"
              component-props="team"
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
import { defineAsyncComponent, computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
// Only the active tab renders via <component :is>, so the rest are pure
// download weight until opened.
const GeneralSection = defineAsyncComponent(() => import('./general-section.vue'))
const ManagerAgentSection = defineAsyncComponent(() => import('./manager-agent-section.vue'))
const AgentAssignmentSection = defineAsyncComponent(() => import('./agent-assignment-section.vue'))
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
const oobDisabledSections = ['general', 'manager-agent', 'agent-assignment', 'interactive-actions']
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
    icon: 'team-general',
    label: 'general',
    iconColor: '!text-blue-600',
    bgColor: '!bg-[var(--ai-team-general-bg)]',
    description: 'general_description_team',
    component: GeneralSection,
    hasCompletionCheck: true,
  },
  {
    key: 'manager-agent',
    icon: 'agent-operating',
    label: 'manager_agent',
    iconColor: '!text-purple-600',
    bgColor: '!bg-[var(--ai-team-manager-bg)]',
    description: 'manager_agent_description',
    component: ManagerAgentSection,
    hasCompletionCheck: true,
  },
  {
    key: 'agent-assignment',
    icon: 'users',
    label: 'agents_assignment',
    iconColor: '!text-green-600',
    bgColor: '!bg-[var(--ai-team-assignment-bg)]',
    description: 'agents_assignment_description',
    component: AgentAssignmentSection,
    hasCompletionCheck: true,
    validationRules: 'array_min_length:1|array_max_length:10',
  },
  {
    key: 'knowledge-tools',
    icon: 'lightbulb',
    label: 'knowledge_and_tools',
    iconColor: '!text-indigo-600',
    bgColor: '!bg-[var(--ai-team-knowledge-bg)]',
    description: 'knowledge_and_tools_description',
    component: KnowledgeToolsSection,
    hasCompletionCheck: true,
  },
  {
    key: 'interactive-actions',
    icon: 'interactive-actions',
    label: 'interactive_actions',
    iconColor: '!text-orange-600',
    bgColor: '!bg-[var(--ai-team-interactive-bg)]',
    description: 'interactive_actions_description',
    component: InteractiveActionsSection,
    hasCompletionCheck: true,
  },
  {
    key: 'responsible-ai',
    icon: 'responsible-ai',
    label: 'responsible_ai',
    iconColor: '!text-red-600',
    bgColor: '!bg-[var(--ai-team-responsible-bg)]',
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
    return formData.value.name && formData.value.name.trim() !== ''
  }
  if (section === 'manager-agent') {
    return (
      formData.value.persona &&
      formData.value.persona.trim() &&
      formData.value.goal &&
      formData.value.goal.trim() &&
      formData.value.instruction &&
      formData.value.instruction.trim()
    )
  }
  if (section === 'agent-assignment') {
    return (
      formData.value.members &&
      formData.value.members.length > 0 &&
      formData.value.members.every((m) => m.memberUuid && m.role?.trim())
    )
  }
  if (section === 'knowledge-tools') {
    return (
      formData.value.aiKnowledgeRetrievalConfig &&
      formData.value.aiKnowledgeRetrievalConfig.aiKnowledgeSetIds &&
      formData.value.aiKnowledgeRetrievalConfig.aiKnowledgeSetIds.length > 0
    )
  }
  if (section === 'interactive-actions') {
    return (
      (formData.value.welcomeMessage && formData.value.welcomeMessage.trim() !== '') ||
      formData.value.suggestedActions?.some((a) => a.actionName?.trim() && a.prompt?.trim())
    )
  }
  if (section === 'responsible-ai') {
    return (
      (formData.value.guardrailsInstruction &&
        formData.value.guardrailsInstruction.trim() !== '') ||
      (formData.value.piiConfig?.enabled && formData.value.piiConfig?.entities?.length > 0)
    )
  }
  return false
}

const validateRequiredFields = () => {
  const errors = []

  // General Section
  if (!formData.value.name || !formData.value.name.trim()) {
    errors.push({ section: 'general' })
  }

  if (!formData.value.persona || !formData.value.persona.trim()) {
    errors.push({ section: 'manager-agent' })
  }
  if (!formData.value.goal || !formData.value.goal.trim()) {
    errors.push({ section: 'manager-agent' })
  }

  // Agent Assignment Section
  if (!formData.value.members || formData.value.members.length === 0) {
    errors.push({ section: 'agent-assignment' })
  } else {
    const hasInvalidMember = formData.value.members.some(
      (m) => !m.memberUuid || !m.role || !m.role.trim()
    )
    if (hasInvalidMember) {
      errors.push({ section: 'agent-assignment' })
    }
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
