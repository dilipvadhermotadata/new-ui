<template>
  <!-- Same callout shape as an internal conversation bubble: amber wash + a solid
       accent bar down the left edge, sharing the conversation tokens so the two
       stay in step in both themes. -->
  <div
    v-if="visible"
    class="btp-card mb-3 mt-2 flex items-center gap-3 rounded border-l-2 border-l-secondary-orange bg-[var(--conversation-bubble-internal-bg)] p-3"
  >
    <IconTile icon="reply" :size="36" color="var(--secondary-orange)" :alpha="0.16" />
    <div class="flex min-w-0 flex-col gap-0.5">
      <div
        v-if="rejectedLabel"
        class="btp-title truncate text-[length:var(--text-sm)] font-semibold text-[var(--detail-tag-warning-text)]"
      >
        {{ rejectedLabel }}
      </div>
      <FlotoAnchorLink
        class="inline-flex items-center gap-1 text-[length:var(--text-sm)] font-semibold"
        :aria-label="backToPlanningLabel"
        @click="handleClick"
      >
        <MIcon name="long-arrow-left" size="sm" class="flex-shrink-0" />
        {{ backToPlanningLabel }}
      </FlotoAnchorLink>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { stageConstants, ticketStageLabel } from '@/utils/status'
import { useStatusMethods } from '@/state/status/helpers'
import IconTile from '@/components/icon-tile.vue'

defineOptions({ name: 'BackToPlanningCard' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  // Change/Release only: the stage the record currently sits in.
  changeStage: { type: String, default: undefined },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['change'])

const { t } = useI18n()
const statusMethods = useStatusMethods()

const backToPlanningLabel = computed(() => t('back_to_planning'))

// `shouldGoBackToPlanning` off the API (see data/ticket.js) — the backend
// decides when the transition is legal, exactly as the pre-v2 stage strip read
// it. Portal/closed records pass `disabled` and get no action.
const visible = computed(
  () =>
    (props.moduleName === constants.CHANGE || props.moduleName === constants.RELEASE) &&
    !!props.resource.backToPlanning &&
    !props.disabled
)

// "Implementation Rejected" — the stage plus the status that parked the record.
// prevStatusId carries it once a transition is pending; before that the live
// statusId is the rejected one, and reading only prevStatusId left the callout
// untitled in exactly the state it exists to explain.
const rejectedLabel = computed(() => {
  const statusId = props.resource.prevStatusId || props.resource.statusId
  if (!statusId) return ''
  const status = statusMethods.findStatusFromId(props.moduleName, statusId)
  if (!status || !status.name) return ''
  return `${ticketStageLabel(props.moduleName, status.stage || props.changeStage)} ${status.name}`
})

function handleClick() {
  const status = statusMethods.findStatus(props.moduleName, 'in progress', stageConstants.PLANNING)
  if (status && status.id) {
    emit('change', { statusId: status.id })
  }
}
</script>
