<template>
  <tr
    :key="item.id"
    :data-index="index"
    :class="{
      'active-cursor': index === currentCursorPosition,
      'cursor-pointer': view === 'split',
      'active-item': selectedItemIds.indexOf(item.id) >= 0 || (activeItem || {}).id === item.id,
    }"
    @click="onRowClick(item)"
  >
    <td v-if="selectable" class="checkbox" style="z-index: 0">
      <MCheckbox
        :checked="selectedItemIds.indexOf(item.id) >= 0"
        @click.stop="(e) => e"
        @change="toggleSelectItem(item)"
      />
    </td>
    <td
      v-for="(column, columnIndex) in columns"
      :key="column.key"
      :class="column.class"
      :align="column.align"
      :style="
        view === 'split'
          ? { padding: '12px 12px 8px 0px !important' }
          : columnWidths[columnIndex]
            ? { width: `${columnWidths[columnIndex]}px` }
            : {}
      "
    >
      <template v-if="column.key === 'subject'">
        <ResourceListTitle
          v-if="view === 'list'"
          :name="item.name"
          :subject="item.subject"
          :external-link="view === 'list'"
          :internal-link="view === 'list'"
          :view="view"
          :link="item.archived === false ? getTicketRoute(item) : undefined"
          @click.stop="onRowClick(item)"
        />
        <span v-else>
          <ResourceListTitle
            :name="item.name"
            :subject="item.subject"
            v-bind="
              view === 'split'
                ? {
                    requesterName: item.requesterData.name,
                    requesterEmail: item.requesterData.email,
                  }
                : {}
            "
            :external-link="view === 'list'"
            :internal-link="view === 'list'"
            :view="view"
            :link="item.archived === false ? getTicketRoute(item) : undefined"
            @click.stop="onRowClick(item)"
          />
          <ResourceListTitle
            class="mt-2"
            v-bind="
              view === 'split'
                ? {
                    requesterName: item.requesterData.name,
                    requesterEmail: item.requesterData.email,
                    createdAt: item.createdAt,
                  }
                : {}
            "
            :external-link="view === 'list'"
            :internal-link="view === 'list'"
            :owner-id="item.requesterData.id"
            :view="view"
            :link="item.archived === false ? getTicketRoute(item) : undefined"
            @click.stop="onRowClick(item)"
          />
        </span>
      </template>
      <template v-else-if="column.key === 'requesterId'">
        <FlotoRequesterPicker
          :model-value="item.requesterId"
          max-width="100%"
          :disabled="disabled || item.statusId === closedStatusId || item.archived"
          @update:model-value="
            (value) =>
              value &&
              value !== item.requesterId &&
              update({
                id: item.id,
                serviceCatalogId: item.serviceCatalogId,
                requesterId: value,
              })
          "
        >
          <template #trigger="{ currentItem }">
            <span
              :tabindex="disabled || item.statusId === closedStatusId || item.archived ? -1 : 0"
              :role="
                disabled || item.statusId === closedStatusId || item.archived ? undefined : 'button'
              "
              class="flex items-center requester-picker-trigger dropdown-pill-trigger text-ellipsis"
              :class="
                disabled || item.statusId === closedStatusId || item.archived
                  ? 'cursor-not-allowed pointer-events-none dropdown-pill-trigger--disabled'
                  : 'cursor-pointer'
              "
              :title="(currentItem || {}).text"
            >
              <FlotoUserAvatar
                :size="20"
                :avatar="(currentItem || {}).avatar"
                :style="{ minWidth: '20px' }"
              />
              <div class="text-ellipsis flex-1 min-w-0">
                {{ (currentItem || {}).text }}
              </div>
              <MIcon name="chevron-down-custom" class="action-icon" size="sm" />
            </span>
          </template>
        </FlotoRequesterPicker>
      </template>
      <template v-else-if="column.key === 'createdTime'">
        <div class="page-secondary-text-color text-ellipsis">
          {{ datetime(item.createdAt) }}
        </div>
      </template>
      <template v-else-if="column.key === 'technicianId'">
        <FlotoTechnicianPicker
          show-load-indicator
          :active-technicians="activeTechniciansContext.activeTechnicians"
          :model-value="item.technicianId"
          :module-name="moduleName"
          :group-id="item.groupId"
          :disabled="disabled || item.statusId === closedStatusId || item.archived"
          :mandatory-selection="isRequiredFn('technicianId')"
          @update:model-value="
            update({
              id: item.id,
              serviceCatalogId: item.serviceCatalogId,
              technicianId: $event,
            })
          "
        />
      </template>
      <template v-else-if="column.key === 'statusId'">
        <FlotoStatusPicker
          :model-value="item.statusId"
          :module-name="moduleName"
          :disabled="
            disabled ||
            item.statusId === closedStatusId ||
            item.archived ||
            moduleName === Constants.CHANGE ||
            moduleName === Constants.RELEASE
          "
          @update:model-value="
            update({
              id: item.id,
              serviceCatalogId: item.serviceCatalogId,
              statusId: $event,
              hasSecondaryTickets: item.hasSecondaryTickets,
            })
          "
        />
      </template>
      <template v-else-if="column.key === 'priorityId'">
        <FlotoPriorityPicker
          :model-value="item.priorityId"
          :disabled="disabled || item.statusId === closedStatusId || item.archived"
          @update:model-value="
            (value) => {
              update({
                id: item.id,
                serviceCatalogId: item.serviceCatalogId,
                priorityId: value,
              })
            }
          "
        />
      </template>
      <template v-else-if="column.key === 'dueBy'">
        <template v-if="item.dueBy < 0">
          {{ datetime(item.oldDueBy) }}
        </template>
        <template v-else-if="item.dueBy">
          {{ datetime(item.dueBy) }}
        </template>
        <template v-else> --- </template>
      </template>
      <template v-else-if="column.key === 'responseDue'">
        <span v-if="item.responseDue >= 0">
          {{ datetime(item.responseDue) }}
        </span>
        <span v-else>{{ datetime(item.oldResponseDue) }}</span>
      </template>
      <template v-else-if="column.key === 'affectedServices'">
        <FlotoBusinessServicePicker
          :model-value="item.affectedServices"
          placeholder="---"
          as-input
          multiple
          :disabled="disabled || item.statusId === closedStatusId || item.archived"
          @update:model-value="
            update({
              id: item.id,
              serviceCatalogId: item.serviceCatalogId,
              affectedServices: $event || null,
            })
          "
        />
      </template>
      <template v-else-if="column.key === 'resolutionDueLevel'">
        <FlotoDueDatePicker
          :model-value="item.dueBy"
          :show-icon="false"
          compact-view
          disabled
          :module-name="moduleName"
          :status-id="item.statusId"
        />
      </template>
      <template v-else-if="column.key === 'groupId'">
        <div class="flex items-center">
          <FlotoTechnicianGroupPicker
            :model-value="item.groupId"
            :as-input="false"
            :suggested-value="(suggestedValues || {}).suggestedGroupId"
            :disabled="disabled || item.statusId === closedStatusId || item.archived"
            :mandatory-selection="isRequiredFn('groupId')"
            @update:model-value="
              update({
                id: item.id,
                serviceCatalogId: item.serviceCatalogId,
                groupId: $event,
              })
            "
          />
        </div>
      </template>
      <template v-else-if="column.key === 'urgencyId'">
        <FlotoUrgencyPicker
          :model-value="item.urgencyId"
          :disabled="disabled || item.statusId === closedStatusId || item.archived"
          @update:model-value="
            update({
              id: item.id,
              serviceCatalogId: item.serviceCatalogId,
              urgencyId: $event,
            })
          "
        />
      </template>
      <template v-else-if="column.key === 'createdById'">
        <FlotoUserDrawer :user-id="item.createdBy" />
      </template>
      <template v-else-if="column.key === 'updatedById'">
        <FlotoUserDrawer :user="item.lastUpdatedByData" />
      </template>
      <template v-else-if="column.key === 'impactId'">
        <FlotoImpactPicker
          :model-value="item.impactId"
          :disabled="disabled || item.statusId === closedStatusId || item.archived"
          @update:model-value="
            update({
              id: item.id,
              serviceCatalogId: item.serviceCatalogId,
              impactId: $event,
            })
          "
        />
      </template>
      <template v-else-if="column.key === 'categoryId'">
        <div class="flex items-center">
          <FlotoCategoryPicker
            :model-value="item.categoryId"
            :module-name="moduleName"
            placeholder="---"
            :as-input="false"
            :disabled="disabled || item.statusId === closedStatusId || item.archived"
            :suggested-value="(suggestedValues || {}).suggestedCategoryId"
            @update:model-value="
              update({
                id: item.id,
                serviceCatalogId: item.serviceCatalogId,
                categoryId: $event,
              })
            "
          />
        </div>
      </template>
      <template v-else-if="column.key === 'departmentId'">
        <div class="flex items-center">
          <FlotoDepartmentPicker
            :model-value="item.departmentId"
            :as-input="false"
            placeholder="---"
            :module-name="moduleName"
            :disabled="disabled || item.statusId === closedStatusId || item.archived"
            @update:model-value="
              update({
                id: item.id,
                serviceCatalogId: item.serviceCatalogId,
                departmentId: $event,
              })
            "
          />
        </div>
      </template>
      <template v-else-if="column.key === 'companyId'">
        <CompanyPicker
          :model-value="item.companyId"
          :module-name="moduleName"
          :as-input="false"
          placeholder="---"
          :disabled="disabled || item.statusId === closedStatusId || item.archived"
          @update:model-value="
            update({
              id: item.id,
              serviceCatalogId: item.serviceCatalogId,
              companyId: $event,
            })
          "
        />
      </template>
      <template v-else-if="column.key === 'sourceId'">
        <FlotoSourcePicker
          :model-value="item.sourceId"
          :disabled="disabled || item.statusId === closedStatusId || item.archived"
          @update:model-value="
            update({
              id: item.id,
              serviceCatalogId: item.serviceCatalogId,
              sourceId: $event,
            })
          "
        />
      </template>
      <template v-else-if="column.key === 'locationId'">
        <div class="flex items-center">
          <FlotoLocationPicker
            :model-value="item.locationId"
            placeholder="---"
            :as-input="false"
            :module-name="moduleName"
            :disabled="disabled || item.statusId === closedStatusId || item.archived"
            @update:model-value="
              update({
                id: item.id,
                serviceCatalogId: item.serviceCatalogId,
                locationId: $event,
              })
            "
          />
        </div>
      </template>
      <template v-else-if="column.key === 'supportLevel'">
        <FlotoSupportLevelPicker
          v-if="item.supportLevel"
          :model-value="item.supportLevel"
          :disabled="disabled || item.statusId === closedStatusId || item.archived"
          @update:model-value="
            update({
              id: item.id,
              serviceCatalogId: item.serviceCatalogId,
              supportLevel: $event,
            })
          "
        />
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'natureOfProblem'">
        <FlotoDropdownPicker
          :model-value="item.natureOfProblem"
          :options="[
            { text: t('proactive'), key: 'proactive' },
            { text: t('reactive'), key: 'reactive' },
          ]"
          as-input
          placeholder="---"
          :disabled="disabled || item.statusId === closedStatusId || item.archived"
          @update:model-value="
            update({
              id: item.id,
              serviceCatalogId: item.serviceCatalogId,
              natureOfProblem: $event || null,
            })
          "
        />
      </template>
      <template v-else-if="column.key === 'knownError'">
        {{ t(item.knownError === 'true' ? 'yes' : 'no') }}
      </template>
      <template v-else-if="column.key === 'business-service'">
        <FlotoBusinessServicePicker
          :model-value="item.businessServiceId"
          placeholder="---"
          as-input
          :disabled="disabled || item.statusId === closedStatusId || item.archived"
          @update:model-value="
            update({
              id: item.id,
              serviceCatalogId: item.serviceCatalogId,
              businessServiceId: $event || null,
            })
          "
        />
      </template>
      <template v-else-if="column.key === 'riskTypeId' && moduleName === Constants.CHANGE">
        <FlotoRiskTypePicker
          :model-value="item.riskTypeId"
          placeholder="---"
          :disabled="disabled || item.statusId === closedStatusId || item.archived"
          @update:model-value="
            update({
              id: item.id,
              serviceCatalogId: item.serviceCatalogId,
              riskTypeId: $event || null,
            })
          "
        />
      </template>
      <template v-else-if="column.key === 'riskTypeId' && moduleName === Constants.RELEASE">
        <ReleaseRiskTypePicker
          :model-value="item.riskTypeId"
          placeholder="---"
          :disabled="disabled || item.statusId === closedStatusId || item.archived"
          @update:model-value="
            update({
              id: item.id,
              serviceCatalogId: item.serviceCatalogId,
              riskTypeId: $event || null,
            })
          "
        />
      </template>
      <template v-else-if="column.key === 'changeTypeId'">
        <FlotoChangeTypePicker
          :model-value="item.changeTypeId"
          placeholder="---"
          :disabled="disabled || item.statusId === closedStatusId || item.archived"
          @update:model-value="
            update({
              id: item.id,
              serviceCatalogId: item.serviceCatalogId,
              changeTypeId: $event || null,
            })
          "
        />
      </template>
      <template v-else-if="column.key === 'releaseTypeId'">
        <ReleaseTypePicker
          :model-value="item.releaseTypeId"
          placeholder="---"
          :disabled="disabled || item.statusId === closedStatusId || item.archived"
          @update:model-value="
            update({
              id: item.id,
              serviceCatalogId: item.serviceCatalogId,
              releaseTypeId: $event || null,
            })
          "
        />
      </template>
      <template v-else-if="column.key === 'reasonType' && moduleName === Constants.CHANGE">
        <FlotoReasonTypePicker
          :model-value="item.reasonType"
          placeholder="---"
          :disabled="disabled || item.statusId === closedStatusId || item.archived"
          @update:model-value="
            update({
              id: item.id,
              serviceCatalogId: item.serviceCatalogId,
              reasonType: $event || null,
            })
          "
        />
      </template>
      <template v-else-if="column.key === 'reasonType' && moduleName === Constants.RELEASE">
        <ReleaseReasonTypePicker
          :model-value="item.reasonType"
          placeholder="---"
          :disabled="disabled || item.statusId === closedStatusId || item.archived"
          @update:model-value="
            update({
              id: item.id,
              serviceCatalogId: item.serviceCatalogId,
              reasonType: $event || null,
            })
          "
        />
      </template>
      <template v-else-if="column.key === 'changeImplementor'">
        <FlotoTechnicianPicker
          :model-value="item.changeImplementor"
          :module-name="moduleName"
          :disabled="disabled || item.statusId === closedStatusId || item.archived"
          @update:model-value="
            update({
              id: item.id,
              serviceCatalogId: item.serviceCatalogId,
              changeImplementor: $event,
            })
          "
        />
      </template>
      <template v-else-if="column.key === 'releaseEngineer'">
        <FlotoTechnicianPicker
          :model-value="item.releaseEngineer"
          :module-name="moduleName"
          :disabled="disabled || item.statusId === closedStatusId || item.archived"
          @update:model-value="
            update({
              id: item.id,
              serviceCatalogId: item.serviceCatalogId,
              releaseEngineer: $event,
            })
          "
        />
      </template>
      <template v-else-if="column.key === 'changeManager'">
        <FlotoTechnicianPicker
          :model-value="item.changeManager"
          :module-name="moduleName"
          :disabled="disabled || item.statusId === closedStatusId || item.archived"
          @update:model-value="
            update({
              id: item.id,
              serviceCatalogId: item.serviceCatalogId,
              changeManager: $event,
            })
          "
        />
      </template>
      <template v-else-if="column.key === 'releaseManager'">
        <FlotoTechnicianPicker
          :model-value="item.releaseManager"
          :module-name="moduleName"
          :disabled="item.statusId === closedStatusId || item.archived"
          @update:model-value="
            update({
              id: item.id,
              serviceCatalogId: item.serviceCatalogId,
              releaseManager: $event,
            })
          "
        />
      </template>
      <template v-else-if="column.key === 'changeReviewer'">
        <FlotoTechnicianPicker
          :model-value="item.changeReviewer"
          :module-name="moduleName"
          :disabled="disabled || item.statusId === closedStatusId || item.archived"
          @update:model-value="
            update({
              id: item.id,
              serviceCatalogId: item.serviceCatalogId,
              changeReviewer: $event,
            })
          "
        />
      </template>
      <template v-else-if="column.key === 'releaseReviewer'">
        <FlotoTechnicianPicker
          :model-value="item.releaseReviewer"
          :module-name="moduleName"
          :disabled="disabled || item.statusId === closedStatusId || item.archived"
          @update:model-value="
            update({
              id: item.id,
              serviceCatalogId: item.serviceCatalogId,
              releaseReviewer: $event,
            })
          "
        />
      </template>
      <template v-else-if="column.key === 'qaManager'">
        <FlotoTechnicianPicker
          :model-value="item.qaManager"
          :module-name="moduleName"
          :disabled="disabled || item.statusId === closedStatusId || item.archived"
          @update:model-value="
            update({
              id: item.id,
              serviceCatalogId: item.serviceCatalogId,
              qaManager: $event,
            })
          "
        />
      </template>
      <template v-else-if="column.key === 'updatedTime'">
        {{ datetime(item.updatedAt) }}
      </template>
      <template v-else-if="column.key === 'startDate' && moduleName === Constants.RELEASE">
        {{ datetime(item.startDate) }}
      </template>
      <template v-else-if="column.key === 'endDate' && moduleName === Constants.RELEASE">
        {{ datetime(item.endDate) }}
      </template>
      <template v-else-if="column.key === 'lastResolvedTime'">
        {{ datetime(item.lastResolvedTime) }}
      </template>
      <template v-else-if="column.key === 'lastClosedTime'">
        {{ !item.lastClosedTime ? '---' : datetime(item.lastClosedTime) }}
      </template>
      <template v-else-if="column.key === 'lastApprovedDate'">
        {{ !item.lastApprovedDate ? '---' : datetime(item.lastApprovedDate) }}
      </template>
      <template v-else-if="column.key === 'ticketAge'">
        <FlotoDueDatePicker
          v-if="item.ticketAge"
          :model-value="item.ticketAge"
          disabled
          :module-name="moduleName"
          is-show-age
          icon-size="2x"
        />
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'approvalStatus'">
        <span v-if="item.approvalStatus">{{ tc(item.approvalStatus) }}</span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'digitalSignatureApprovalStatus'">
        <span v-if="item.digitalSignatureApprovalStatus">{{
          tc(item.digitalSignatureApprovalStatus)
        }}</span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'lastDigitalSignatureApprovedDate'">
        {{
          !item.lastDigitalSignatureApprovedDate
            ? '---'
            : datetime(item.lastDigitalSignatureApprovedDate)
        }}
      </template>
      <template v-else-if="column.key === 'closedBy'">
        <FlotoUserDrawer v-if="item.closedBy" :user-id="item.closedBy" />
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'resolvedBy'">
        <FlotoUserDrawer v-if="item.resolvedBy" :user-id="item.resolvedBy" />
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'firstResponseBy'">
        <FlotoUserDrawer v-if="item.firstResponseBy" :user-id="item.firstResponseBy" />
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'tags'">
        {{ (item.tags || []).length ? item.tags.join(', ') : '---' }}
      </template>
      <template v-else-if="column.key === 'totalResolutionTime'">
        <span v-if="item.resolutionTime">{{ duration(item.resolutionTime) }}</span>
        <span
          v-else-if="
            item.resolutionTime === 0 &&
            (item.statusId === closedStatusId || item.statusId === resolvedStatusId)
          "
          >0 {{ tc('seconds') }}</span
        >
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'closedTimeDuration'">
        <FlotoDueDatePicker
          v-if="item.lastClosedTime && item.lastClosedTime > item.createdAt"
          :model-value="item.lastClosedTime"
          disabled
          :module-name="moduleName"
          :calculated-diff="getClosedTimeDurationDiffFn"
          is-show-age
          icon-size="2x"
        />
        <span v-else-if="item.lastClosedTime <= item.createdAt && item.statusId === closedStatusId"
          >0 {{ tc('seconds') }}</span
        >
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'sentiment'">
        <SentimentIndicator
          v-if="hasAiLicense && item.sentiment"
          :sentiment="item.sentiment"
          :is-overall-sentiment="true"
        />
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'requestType'">
        {{ requestTypeLabel }}
      </template>
      <template v-else-if="/^\d+$/.test(column.key)">
        <ListTableCustomFieldValue :module-name="moduleName" :column="column" :item="item" />
      </template>
      <template v-else> Column Slot Missing! </template>
    </td>
  </tr>
</template>

<script setup>
import { computed, inject } from 'vue'
import { useRouter } from 'vue-router'
import Moment from 'moment'
import ReleaseReasonTypePicker from '@components/data-picker/release-reason-type-picker.vue'
import ReleaseRiskTypePicker from '@components/data-picker/release-risk-type-picker.vue'
import ReleaseTypePicker from '@components/data-picker/release-type-picker.vue'
import ResourceListTitle from '@components/resource/resource-list-title.vue'
import CompanyPicker from '@components/data-picker/company-picker.vue'
import ListTableCustomFieldValue from '@components/table/list-table-custom-field-value.vue'
import SentimentIndicator from '@/components/sentiment-indicator.vue'
import Constants from '@constants'
import { dropdownTypeMap } from '@data/qualification'
import { useModulesStore } from '@state/modulesStore'
import { useI18n } from '@/composables/useI18n'
import { useAiTextIntelligenceComputed } from '@/state/ai-text-intelligence'
import datetime from '@/filters/datetime'
import duration from '@/filters/duration'
// Component name
defineOptions({
  name: 'TableListRow',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  index: { type: Number, required: true },
  columnWidths: { type: Array, required: true },
  moduleName: { type: String, required: true },
  closedStatusId: { type: Number, default: null },
  resolvedStatusId: { type: Number, default: null },
  item: { type: Object, required: true },
  currentCursorPosition: { type: Number, required: true },
  selectedItemIds: { type: Array, required: true },
  activeItem: { type: Object, default: undefined },
  onRowClick: { type: Function, required: true },
  toggleSelectItem: { type: Function, required: true },
  update: { type: Function, required: true },
  view: { type: String, default: 'list' },
  columns: { type: Array, required: true },
  selectable: { type: Boolean, required: true },
  isRequiredFn: {
    type: Function,
    default: (e) => e,
  },
  disabled: { type: Boolean, default: false },
})

// Router and i18n
const router = useRouter()
const modulesStore = useModulesStore()
const { t, tc } = useI18n()
const { hasAiLicense } = useAiTextIntelligenceComputed()

const requestTypeLabel = computed(() => {
  const match = dropdownTypeMap.requestType().options.find((o) => o.key === props.item.requestType)
  return match ? match.text : '---'
})

// Inject contexts
const activeTechniciansContext = inject('activeTechniciansContext', {})
const suggestedFieldValuesContext = inject('suggestedFieldValuesContext', {})

// Computed
const suggestedValues = computed(() => {
  let value
  const fieldValue =
    ((suggestedFieldValuesContext || {}).suggestedFieldValues || []).find(
      (i) => i.refId === props.item.id
    ) || {}
  if ((fieldValue || {}).suggestedCategoryId || (fieldValue || {}).suggestedGroupId) {
    value = fieldValue
  }
  return value
})

const getClosedTimeDurationDiffFn = computed(() => {
  if (props.item.lastClosedTime && props.item.createdAt) {
    if (props.item.lastClosedTime < props.item.createdAt) {
      return 0
    }
    const createdTime = Moment.unix(Math.abs(props.item.createdAt) / 1000)
    const lastClosedTime = Moment.unix(Math.abs(props.item.lastClosedTime) / 1000)
    const diff = createdTime.diff(lastClosedTime, 'millisecond')
    return diff
  }
  return undefined
})

const getTicketRoute = (item) => {
  return modulesStore.getModuleRoute('ticket', 'view', {
    params: {
      id: item.id,
      ticketType: props.moduleName,
    },
    ...(item.serviceCatalogId ? { state: { serviceCatalogId: item.serviceCatalogId } } : {}),
  })
}
</script>

<style lang="less" scoped>
// The shared pill caps at 220px, which truncates requester names well before
// the column runs out of space. Let this cell's pill use the full column width.
.requester-picker-trigger {
  max-width: 100%;
}
</style>
