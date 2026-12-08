<template>
  <FlotoCrudContainer as-table prepend-new-item :fetch-fn="fetchData" :scrollable="scrollable">
    <template v-slot:add-controls>
      <MRow class="mb-4" :gutter="0">
        <MCol :size="6">
          <a
            v-if="showPageLink"
            target="_blank"
            :href="
              router.resolve(
                moduleManager.getModuleRoute('ticket', 'change-schedule-conflict', {
                  query: {
                    startDate: changeDates.startDate,
                    endDate: changeDates.endDate,
                  },
                  params: {
                    ticketType: moduleName,
                  },
                })
              ).href
            "
          >
            <h5 class="text-primary items-center">
              {{ tc('full_screen_view') }}
              <MIcon name="external-link" class="ml-1" />
            </h5>
          </a>
        </MCol>
        <MCol :size="6" class="text-right">
          <MTooltip v-if="allowCalendarView" placement="topRight">
            <template v-slot:trigger>
              <MButton
                shape="circle"
                variant="transparent"
                :shadow="false"
                @click="
                  (e) => {
                    handleViewChange(view === 'calendar' ? 'list' : 'calendar')
                  }
                "
              >
                <MIcon :name="view === 'calendar' ? 'list' : 'calendar-alt'" />
              </MButton>
            </template>
            {{ t(view === 'calendar' ? 'list_view' : 'calendar_view') }}
          </MTooltip>
        </MCol>
      </MRow>
    </template>
    <template v-slot:form> <span /> </template>
    <template v-slot:list-items="listSlotData">
      <div v-if="view === 'calendar'" class="w-full flex flex-col flex-1">
        <ChangeCalendarView v-bind="listSlotData" :initial-date="changeDates.startDate" />
      </div>
      <div v-else class="w-full flex flex-col flex-1 px-1">
        <MRow :gutter="0">
          <MCol
            v-for="item in listSlotData.items"
            :key="item.id"
            :size="12"
            class="py-2 border border-solid border-t-0 border-r-0 border-l-0 border-neutral-lighter"
          >
            <ResourceListTitle
              :name="item.name"
              :subject="item.subject"
              :created-at="item.updatedAt"
              v-bind="{
                requesterName: item.requesterData.name,
                requesterEmail: item.requesterData.email,
                createdAt: item.createdAt,
              }"
              open-in-new-tab
              external-link
              :link="
                moduleManager.getModuleRoute('ticket', 'view', {
                  params: { id: item.id, ticketType: moduleName },
                })
              "
            />
            <small class="flex flex-1 items-center text-neutral-light">
              <MTooltip
                v-if="item.changeTypeId"
                class="inline-flex items-center mar-2"
                placement="topLeft"
              >
                <template v-slot:trigger>
                  <MIcon name="change" class="mr-2 text-neutral-light" />
                  <div class="flex flex-col mr-2">
                    <FlotoChangeTypePicker text-only :model-value="item.changeTypeId" disabled />
                  </div>
                </template>
                {{ tc('change_type') }}
              </MTooltip>
              <MTooltip class="inline-flex items-center" placement="topLeft">
                <template v-slot:trigger>
                  <MIcon name="calendar" class="mr-2 text-neutral-light" />
                  <div class="flex flex-col">
                    {{ datetime(item.startDate) }} -
                    {{ datetime(item.endDate) }}
                  </div>
                </template>
                {{ tc('schedule') }}
              </MTooltip>
            </small>
          </MCol>
        </MRow>
      </div>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import { getChangeScheduleConflictApi } from '@/modules/ticket/ticket-api'
import ChangeCalendarView from '@/modules/ticket/components/list-with-preview/change-calendar-view.vue'
import datetime from '@/filters/datetime'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import moduleManager from '@/modules'

defineOptions({
  name: 'ChangeScheduleConflict',
})

// Props
const props = defineProps({
  allowCalendarView: {
    type: Boolean,
    default: true,
  },
  changeDates: { type: Object, required: true },
  showPageLink: { type: Boolean, default: false },
  defaultView: { type: String, default: 'list' },
  // Standalone page must own its scroll; embedded in a form the parent scrolls instead.
  scrollable: { type: Boolean, default: false },
})

// Composables
const router = useRouter()
const { t, tc } = useI18n()

// Data
const moduleName = constants.CHANGE
const view = ref(props.defaultView)

// Methods
const fetchData = (limit, offset) => {
  return getChangeScheduleConflictApi(moduleName, props.changeDates, limit, offset)
}

const handleViewChange = (newView) => {
  view.value = newView
}
</script>
