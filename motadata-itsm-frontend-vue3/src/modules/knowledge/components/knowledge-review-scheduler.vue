<template>
  <a @click="triggerSchedule">
    <slot>
      <MTooltip>
        <template #trigger>
          <MButton shape="circle" variant="neutral-lighter" :shadow="false">
            <MIcon name="calendar-days" size="md" />
          </MButton>
        </template>
        {{ t('review_schedule') }}
      </MTooltip>
    </slot>
    <FlotoDrawerForm
      :open="isDrawerOpen"
      class="flex"
      @cancel="cancelAction"
      @submit="handleSchedule"
      @update:open="isDrawerOpen = $event"
    >
      <template #header>
        {{ t('review_schedule_for') }}
        {{ item.name }}
      </template>
      <div v-if="!editing && !scheduleValue.id">
        <MRow class="mb-4" :gutter="0">
          <MCol :size="12" class="text-right">
            <MButton variant="primary" @click="editing = true">
              {{ t('create_schedule') }}
            </MButton>
          </MCol>
          <MCol :size="12" class="text-center mt-8">
            <FlotoNoData>
              <template #message>
                {{ t('not_scheduled') }}
              </template>
            </FlotoNoData>
          </MCol>
        </MRow>
      </div>
      <div v-else class="p-4 border border-solid rounded border-neutral-lighter relative">
        <MIcon
          v-if="editing"
          name="times"
          size="1x"
          class="md-text-lg text-neutral cursor-pointer"
          variant="default"
          :style="{ position: 'absolute', top: '5px', right: '10px' }"
          @click="cancelEditing"
        />
        <FlotoDeleteBtn
          v-if="!editing"
          :style="{
            color: '#f04e3e',
            position: 'absolute',
            top: '5px',
            right: '40px',
          }"
          :message="
            t('confirm_delete_item', {
              item: `${t('review_scheduler')}`,
            })
          "
          @confirm="deleteSchedule"
        />
        <MTooltip v-if="!editing">
          <template #trigger>
            <MIcon
              name="pencil"
              class="text-primary cursor-pointer"
              variant="default"
              :style="{ position: 'absolute', top: '9px', right: '20px' }"
              @click="editing = true"
            />
          </template>
          {{ t('edit') }}
        </MTooltip>
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              v-model="scheduleValue.frequency"
              :label="t('schedule_type')"
              rules="required"
            >
              <FlotoDropdownPicker
                v-if="editing"
                v-model="scheduleValue.frequency"
                as-input
                :options="scheduleFrequencyOptions"
              />
              <span v-else>
                {{
                  scheduleValue.frequency
                    ? (
                        scheduleFrequencyOptions.find((o) => o.key === scheduleValue.frequency) ||
                        {}
                      ).text
                    : '---'
                }}
              </span>
            </FlotoFormItem>
          </MCol>
        </MRow>
        <OnceInput
          v-if="scheduleValue.frequency === 'once'"
          v-model="scheduleValue"
          :disabled="!editing"
        />
        <MonthlyInput
          v-if="scheduleValue.frequency === 'monthly'"
          v-model="scheduleValue"
          :disabled="!editing"
        />
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              v-model="scheduleValue.gracePeriod"
              :label="t('grace_period')"
              rules="nonzero|required|max_value:365|min_value:1"
            >
              <MInputGroup v-if="editing" compact class="input-group-container">
                <div class="flex-1 mb-1">
                  <MInputNumber
                    id="grace-period-input"
                    v-model="scheduleValue.gracePeriod"
                    type="number"
                    :precision="0"
                  />
                </div>
                <div
                  class="px-2 mb-1 py-1 bg-neutral-lightest flex items-center justify-center text-neutral border-solid border-neutral-lighter border-l-0 border-t border-b border-r rounded rounded-tl-none rounded-bl-none"
                  style="display: inline-flex"
                >
                  {{ tc('days', 2) }}
                </div>
              </MInputGroup>
              <span v-else>
                {{ t('count_days', { count: scheduleValue.gracePeriod }) }}
              </span>
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="12">
            <h6>{{ tc('reviewer', 2) }}</h6>
            <MDivider class="mt-0" />
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="12">
            <FlotoTagsPicker
              v-model="scheduleValue.emails"
              :title="tc('email')"
              type="email"
              show-empty
              :disabled="!editing"
              class="mb-1"
            />
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="12" class="mb-2">
            <MCheckboxGroup
              v-model="scheduleValue.recipientKeywords"
              class="w-full"
              :disabled="!editing"
            >
              <div>
                <MRow v-for="option in recipientKeywordsOptions" :key="option.key" class="p-1">
                  <MCol>
                    <MCheckbox :value="option.key">
                      {{ option.text }}
                    </MCheckbox>
                  </MCol>
                </MRow>
              </div>
            </MCheckboxGroup>
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="6">
            <FlotoFormItem v-model="scheduleValue.technicianIds" :label="`${tc('technician', 2)}`">
              <FlotoTechnicianPicker
                v-model="scheduleValue.technicianIds"
                as-input
                searchable
                multiple
                :placeholder="!editing ? '---' : undefined"
                :disabled="!editing"
                :as-tag="!editing"
              />
            </FlotoFormItem>
          </MCol>
          <MCol :size="6">
            <FlotoFormItem
              v-model="scheduleValue.technicianGroupIds"
              :label="`${tc('technician_group', 2)}`"
            >
              <FlotoTechnicianGroupPicker
                v-model="scheduleValue.technicianGroupIds"
                as-input
                searchable
                multiple
                :placeholder="!editing ? '---' : undefined"
                :disabled="!editing"
                :as-tag="!editing"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="6">
            <FlotoFormItem v-model="scheduleValue.requesterIds" :label="`${tc('requester', 2)}`">
              <FlotoRequesterPicker
                v-model="scheduleValue.requesterIds"
                as-input
                searchable
                multiple
                :placeholder="!editing ? '---' : undefined"
                :disabled="!editing"
                :as-tag="!editing"
              />
            </FlotoFormItem>
          </MCol>
          <MCol :size="6">
            <FlotoFormItem
              v-model="scheduleValue.requesterGroupIds"
              :label="`${tc('requester_group', 2)}`"
            >
              <FlotoRequesterGroupPicker
                v-model="scheduleValue.requesterGroupIds"
                as-input
                searchable
                multiple
                :placeholder="!editing ? '---' : undefined"
                :disabled="!editing"
                :as-tag="!editing"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
      </div>
      <template #actions="{ hide, submit }">
        <MButton v-if="editing" class="mr-2" :loading="processing" @click="submit">
          {{ tc('save') }}
        </MButton>
        <MButton variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </a>
</template>
<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useUserGroupMethods } from '@state/user-group/helpers'
import CloneDeep from 'lodash/cloneDeep'
import MonthlyInput from '@components/schedule/monthly-input.vue'
import OnceInput from '@components/schedule/once-input.vue'
import {
  getKbReviewScheduleApi,
  createKbReviewScheduleApi,
  updateKbReviewScheduleApi,
  deleteKbReviewScheduleApi,
} from '../knowledge-api'

defineOptions({ name: 'ScheduleDrawer' })

const props = defineProps({
  item: { type: Object, required: true },
  resourceId: { type: Number, required: true },
})

const emit = defineEmits(['trigger', 'refresh'])

const { t, tc } = useI18n()
const { initUserGroups } = useUserGroupMethods()

const isDrawerOpen = ref(false)
const processing = ref(false)
const editing = ref(false)
const scheduleValue = ref({
  parentId: props.resourceId,
  gracePeriod: 1,
  emails: [],
  recipientKeywords: [],
  technicianIds: [],
  technicianGroupIds: [],
  requesterIds: [],
  requesterGroupIds: [],
})
const unTouchedData = ref({})

const scheduleFrequencyOptions = computed(() => [
  { text: tc('once'), key: 'once' },
  { text: t('monthly'), key: 'monthly' },
])

const recipientKeywordsOptions = computed(() => [
  {
    text: tc('knowledge_folder_owner'),
    key: '{#knowledge.folder.owner.email#}',
  },
  {
    text: tc('knowledge_author'),
    key: '{#knowledge.author.email#}',
  },
])

const cancelEditing = () => {
  editing.value = false
  scheduleValue.value = CloneDeep(unTouchedData.value)
}

const getKbReviewSchedule = () => {
  return getKbReviewScheduleApi(props.resourceId).then((data) => {
    scheduleValue.value = { ...data, parentId: props.resourceId }
    unTouchedData.value = { ...data, parentId: props.resourceId }
  })
}

const createKbReviewSchedule = (item) => {
  processing.value = true
  return createKbReviewScheduleApi(props.resourceId, item)
    .then((data) => {
      scheduleValue.value = data
      editing.value = false
      cancelAction()
      emit('refresh')
    })
    .finally(() => (processing.value = false))
}

const updateKbReviewSchedule = (item) => {
  processing.value = true
  return updateKbReviewScheduleApi(props.resourceId, item)
    .then((data) => {
      scheduleValue.value = data
      editing.value = true
      cancelAction()
      emit('refresh')
    })
    .finally(() => (processing.value = false))
}

const deleteKbReviewSchedule = (id) => {
  return deleteKbReviewScheduleApi(id).then(() => {
    cancelAction()
    emit('refresh')
  })
}

const triggerSchedule = () => {
  emit('trigger')
  setTimeout(() => {
    isDrawerOpen.value = true
    getKbReviewSchedule()
  }, 400)
}

const cancelAction = () => {
  isDrawerOpen.value = false
}

const deleteSchedule = () => {
  deleteKbReviewSchedule(scheduleValue.value.parentId)
}

const handleSchedule = () => {
  if (scheduleValue.value.id) {
    updateKbReviewSchedule(scheduleValue.value)
  } else {
    createKbReviewSchedule(scheduleValue.value)
  }
}

// Initialize user groups store when component mounts
onMounted(async () => {
  await initUserGroups()
})
</script>
