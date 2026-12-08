<template>
  <div class="py-4">
    <div class="card-heading mb-4">
      <span class="text-primary font-500 text-sm tracking-wide">
        {{ t('assign_agents') }}
      </span>
    </div>

    <FlotoFormItem
      vid="members"
      label=""
      :rules="validationRules"
      :model-value="teamMembers"
      @update:modelValue="(value) => (teamMembers = value)"
    >
      <div class="assignment-list flex flex-col gap-3">
        <MRow
          v-for="assignment in teamMembers"
          :key="assignment.guid"
          :gutter="12"
          class="assignment-row flex-wrap items-start"
        >
          <MCol :size="6" class="min-w-0 flex-1">
            <FlotoFormItem
              :vid="'agent_' + assignment.guid"
              :label="t('ai_agents')"
              :model-value="assignment.memberUuid"
              rules="required"
            >
              <FlotoDropdownPicker
                :model-value="assignment.memberUuid"
                :options="getAvailableOptions(assignment.memberUuid)"
                as-input
                searchable
                :placeholder="t('select_agent')"
                :loading="loadingAgents"
                :disabled="disabled"
                @update:modelValue="
                  (value) => updateAssignment(assignment.guid, { memberUuid: value })
                "
              />
            </FlotoFormItem>
          </MCol>

          <MCol :size="6" class="min-w-0 flex-1">
            <div class="!flex items-start gap-2">
              <FlotoFormItem
                :vid="'role_' + assignment.guid"
                :label="t('agent_role')"
                :model-value="assignment.role"
                :placeholder="t('enter_agent_role')"
                rules="required|short_text"
                class="flex-1"
                :disabled="disabled"
                @update:modelValue="(value) => updateAssignment(assignment.guid, { role: value })"
              />
              <MButton
                v-if="!disabled"
                variant="transparent"
                class="!text-secondary-red w-10 h-10 mt-7 !flex items-center justify-center"
                @click="() => removeAssignment(assignment.guid)"
              >
                <MIcon name="trash-alt" />
              </MButton>
            </div>
          </MCol>
        </MRow>
      </div>

      <div v-if="!disabled" class="mt-4">
        <MButton
          variant="default"
          class="!flex items-center justify-center"
          @click="handleAddAgent"
        >
          <MIcon name="plus" class="mr-1" />
          <span class="text-sm">{{ t('add_agent') }}</span>
        </MButton>
      </div>
    </FlotoFormItem>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { getAgentsListApi } from '../ai-management-api'
import { generateId } from '@/utils/id'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'
import Constants from '@/constants'

const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({}),
  },
  validationRules: {
    type: String,
    default: '',
  },
  disabled: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue'])
const { t } = useI18n()
const { errorNotification } = useNotifications()

const formData = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})

const agentOptions = ref([])
const loadingAgents = ref(false)

const teamMembers = computed({
  get: () => {
    if (!Array.isArray(formData.value.members)) {
      formData.value.members = []
    }

    const normalized = formData.value.members.map((assignment) => ({
      ...assignment,
      guid: assignment.guid || generateId(),
    }))

    if (
      normalized.length !== formData.value.members.length ||
      normalized.some((item, index) => item.guid !== formData.value.members[index].guid)
    ) {
      formData.value.members = normalized
    }

    return formData.value.members
  },
  set: (value) => {
    formData.value = {
      ...formData.value,
      members: value,
    }
  },
})

const defaultAssignmentData = () => ({
  memberUuid: undefined,
  role: undefined,
})

const handleAddAgent = () => {
  if (teamMembers.value.length >= 10) {
    errorNotification({
      duration: 5,
      message: t('max_actions_message'),
      description: t('max_actions_description', {
        count: 10,
      }),
    })
    return
  }
  teamMembers.value = [...teamMembers.value, { guid: generateId(), ...defaultAssignmentData() }]
}

const updateAssignment = (guid, payload) => {
  teamMembers.value = teamMembers.value.map((assignment) =>
    assignment.guid === guid ? { ...assignment, ...payload } : assignment
  )
}

const removeAssignment = (guid) => {
  const filtered = teamMembers.value.filter((assignment) => assignment.guid !== guid)
  teamMembers.value = filtered.length
    ? filtered
    : [{ guid: generateId(), ...defaultAssignmentData() }]
}

const clearAssignment = (guid) => {
  updateAssignment(guid, { ...defaultAssignmentData(), guid })
}

const getAvailableOptions = (currentMemberUuid) => {
  const selectedMemberUuids = teamMembers.value
    .map((m) => m.memberUuid)
    .filter((uuid) => uuid && uuid !== currentMemberUuid)

  return agentOptions.value.filter((option) => !selectedMemberUuids.includes(option.value))
}

const fetchAgents = async () => {
  loadingAgents.value = true
  try {
    const { items } = await getAgentsListApi(Constants.AI_AGENT)
    agentOptions.value = (items || []).map((agent) => ({
      label: agent.name,
      value: agent.uuid,
    }))
  } catch (error) {
    console.error('Failed to load agents:', error)
  } finally {
    loadingAgents.value = false
  }
}

onMounted(() => {
  if (!teamMembers.value.length) {
    formData.value.members = [{ guid: generateId(), ...defaultAssignmentData() }]
  }
  fetchAgents()
})
</script>

<style scoped></style>
