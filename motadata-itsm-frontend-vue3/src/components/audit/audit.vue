<template>
  <MTimelineItem>
    <!-- Header row: who + what-kind-of-change + when. Uses props.owner
         directly (always present, including the -93102 "System" sentinel
         id FlotoUserDrawer already resolves to a System label) so this
         doesn't depend on parsing the freeform sentence below — reliable
         for every audit entry shape. No avatar here (show-avatar omitted) —
         the timeline dot already is the avatar, so this stays name-only to
         avoid showing the same avatar twice per entry. Time sits directly
         after the badge, not pushed to the far right. -->
    <div class="audit-header-row mb-0.5 flex flex-wrap items-center gap-1">
      <FlotoUserDrawer
        class="shrink-0 whitespace-nowrap audit-actor font-semibold"
        :user-id="owner"
        :sync-data-with-trigger="false"
      />
      <span v-if="activityBadge" class="audit-activity-badge shrink-0 whitespace-nowrap">{{
        activityBadge
      }}</span>
      <div class="text-light shrink-0 whitespace-nowrap">
        <small>{{ formattedDateTime }} ({{ timeAgo }})</small>
      </div>
    </div>

    <!-- Description row: the full sentence on its own line below the header.
         Only the leading mention is ever dropped, and only when it's the
         exact same person the header avatar already names (the common "X
         has done Y" narration) — anyone else mentioned later in the
         sentence (e.g. a different approver/assignee) still renders. -->
    <div class="audit-desc-row flex flex-wrap items-center gap-0.5 mx-1">
      <template v-for="(part, index) in descriptionParts" :key="index">
        <!-- External Link -->
        <FlotoLink v-if="part.link" :to="part.link" target="_blank" class="hover:underline">
          {{ part.text }}
        </FlotoLink>

        <!-- User Drawer -->
        <FlotoUserDrawer
          v-else-if="part.user"
          class="mx-1"
          :user-id="part.user.id"
          :user="part.user"
          show-avatar
          :sync-data-with-trigger="false"
        />

        <!-- Asset Update Drawer -->
        <ApprovalAssetUpdateDrawer v-else-if="part.assetAudit" :stage-id="part.assetAudit.id">
          <template #trigger>
            {{ tc('asset_update') }}
          </template>
        </ApprovalAssetUpdateDrawer>

        <!-- Task Drawer -->
        <FlotoTaskDrawer v-else-if="part.task" :task-id="part.task.id" disabled>
          <template #trigger="{ open }">
            <FlotoAnchorLink :aria-label="part.text" @click="open" class="cursor-pointer">
              {{ part.text }}
            </FlotoAnchorLink>
          </template>
        </FlotoTaskDrawer>

        <!-- External Link (different type) -->
        <FlotoAnchorLink
          v-else-if="part.externalLink"
          :href="part.externalLink"
          target="_blank"
          rel="noopener noreferrer"
          class="hover:underline"
        >
          {{ part.text }}
        </FlotoAnchorLink>

        <!-- Tooltip -->
        <MTooltip v-else-if="part.tooltip">
          <template #trigger>
            <span class="audit-tooltip-term"> '{{ part.text }}' </span>
          </template>
          {{ part.tooltip }}
        </MTooltip>

        <!-- Plain text -->
        <span v-else class="audit-plain-text">
          {{ part.text }}
        </span>
      </template>

      <!-- View/Hide changes toggle -->
      <FlotoDotSeparator v-if="showDetails" class="ml-1" />
      <div v-if="showDetails" class="mx-2">
        <FlotoAnchorLink
          :aria-label="`${tc('view_change', 2)}`"
          @click="toggleExpand"
          class="cursor-pointer"
        >
          <small>{{ tc('view_change', 2) }}</small>
        </FlotoAnchorLink>
      </div>

      <!-- Action slot -->
      <template v-if="$slots.action">
        <FlotoDotSeparator class="mr-1" />
        <div>
          <slot name="action" />
        </div>
      </template>
    </div>

    <!-- Short field changes read as a chip inline: "Status  Open → In Progress".
         Long-text fields carry showDetails and open the changes modal instead. -->
    <div v-if="parsedFieldChange" class="audit-change-chip mt-1">
      <span class="audit-change-field">{{ parsedFieldChange.field }}</span>
      <span class="audit-change-old">{{ parsedFieldChange.oldValue }}</span>
      <MIcon name="lucide-arrow-right" size="sm" class="audit-change-arrow" />
      <span class="audit-change-new">{{ parsedFieldChange.newValue }}</span>
    </div>

    <!-- Before/after comparison for long-text fields -->
    <MModal
      :open="expanded"
      centered
      closable
      :width="920"
      overlay-class-name="audit-changes-modal"
      @cancel="expanded = false"
    >
      <template #title>
        <h4 class="m-0">{{ changesModalTitle }}</h4>
      </template>
      <div class="audit-changes-body flex items-stretch gap-3">
        <div class="audit-changes-col min-w-0 flex-1">
          <div class="audit-changes-label audit-changes-label-before">{{ t('before') }}</div>
          <div
            ref="oldValueContainer"
            class="audit-changes-box audit-value-old"
            @wheel="handleScroll($event, 'oldValueContainer')"
          >
            <div
              v-if="isPlainValue(oldValue)"
              class="audit-changes-text px-4 py-3 whitespace-pre-line"
            >
              {{ displayOldValue }}
            </div>
            <FlotoRichEditor
              v-else
              v-model="oldValueModel"
              disabled
              :affix-toolbar="false"
              class="rich-text-box"
            />
          </div>
        </div>
        <div class="audit-changes-arrow-col">
          <MIcon name="lucide-arrow-right" size="lg" />
        </div>
        <div class="audit-changes-col min-w-0 flex-1">
          <div class="audit-changes-label audit-changes-label-after">{{ t('after') }}</div>
          <div
            ref="newValueContainer"
            class="audit-changes-box audit-value-new"
            @wheel="handleScroll($event, 'newValueContainer')"
          >
            <div
              v-if="isPlainValue(newValue)"
              class="audit-changes-text px-4 py-3 whitespace-pre-line"
            >
              {{ displayNewValue }}
            </div>
            <FlotoRichEditor
              v-else
              v-model="newValueModel"
              disabled
              :affix-toolbar="false"
              class="rich-text-box"
            />
          </div>
        </div>
      </div>
    </MModal>

    <!-- Dot: the actor's own avatar instead of a generic icon, so the
         timeline's connecting line threads through actual avatars like the
         prototype (icon was always the same default 'circle' anyway —
         audit-container.vue never sets a per-entry icon). -->
    <template #dot>
      <FlotoUserDrawer :user-id="owner" :sync-data-with-trigger="false">
        <template #default="{ open, mainUser }">
          <span class="cursor-pointer" @click="open">
            <FlotoUserAvatar :size="20" :avatar="(mainUser || {}).avatar" />
          </span>
        </template>
      </FlotoUserDrawer>
    </template>
  </MTimelineItem>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import Replace from 'lodash/replace'
import ApprovalAssetUpdateDrawer from '@/components/approval/components/approval-asset-update-drawer.vue'
import constants from '@/constants'
import { useModulesStore } from '@/state/modulesStore'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'

defineOptions({ name: 'Audit' })

// Props with better validation and defaults
const props = defineProps({
  owner: {
    type: Number,
    required: true,
  },
  text: {
    type: String,
    required: true,
  },
  moduleName: {
    type: String,
    required: true,
  },
  parentId: {
    type: Number,
    required: true,
  },
  links: {
    type: Array,
    default: () => [],
  },
  createdAt: {
    type: Number,
    required: true,
    validator: (timestamp) => timestamp > 0,
  },
  icon: {
    type: String,
    default: 'circle',
  },
  oldValue: { type: String, default: '' },
  newValue: { type: String, default: '' },
  fieldType: { type: String, default: '' },
  showDetails: { type: Boolean, default: false },
  auditEvent: { type: String, default: '' },
  // Server-localized display labels — the only source for the change chip.
  fieldLabel: { type: String, default: '' },
  oldValueLabel: { type: String, default: '' },
  newValueLabel: { type: String, default: '' },
})

// Composables
const { isPortalLogin } = useAuthComputed()
const { getModuleRoute } = useModulesStore()
const { t, tc } = useI18n()

const oldValueContainer = ref(null)
const newValueContainer = ref(null)

const handleScroll = (event, containerRef) => {
  const container =
    containerRef === 'oldValueContainer' ? oldValueContainer.value : newValueContainer.value

  if (!container) return

  const { scrollTop, scrollHeight, clientHeight } = container
  const isScrollingDown = event.deltaY > 0
  const isScrollingUp = event.deltaY < 0

  const isAtBottom = scrollTop + clientHeight >= scrollHeight - 1
  const isAtTop = scrollTop <= 1
  if ((isScrollingDown && !isAtBottom) || (isScrollingUp && !isAtTop)) {
    event.stopPropagation()
  }
}

// Model type mappings for better maintainability
const MODEL_MAPPINGS = {
  // Ticket types
  TICKETS: [constants.REQUEST, constants.PROBLEM, constants.CHANGE, constants.RELEASE],
  // Asset types
  ASSETS: [
    constants.ASSET_HARDWARE,
    constants.ASSET_SOFTWARE,
    constants.ASSET_NON_IT,
    constants.ASSET_CONSUMABLE,
  ],
  // Survey types
  SURVEYS: [constants.USER_SURVEY, constants.USER_SURVEY_SCHEDULE],
  // Remote deployment types
  REMOTE_DEPLOYMENTS: {
    [constants.PATCH_REMOTE_DEPLOYMENT]: 'patch',
    [constants.PACKAGES_REMOTE_DEPLOYMENT]: 'packages',
    [constants.REGISTRY_REMOTE_DEPLOYMENT]: 'registry',
  },
}

const getLinkForModel = (model, id, text, externalLink, extraData) => {
  // Return empty object for portal login users
  if (isPortalLogin.value) {
    return {}
  }

  try {
    // Ticket types
    if (MODEL_MAPPINGS.TICKETS.includes(model)) {
      return {
        link: getModuleRoute('ticket', 'view', {
          params: { id, ticketType: model },
        }),
      }
    }

    // Asset types
    if (MODEL_MAPPINGS.ASSETS.includes(model)) {
      return {
        link: getModuleRoute('asset', 'view', {
          params: { id, assetType: model },
        }),
      }
    }

    // CMDB
    if (model === constants.CMDB) {
      return {
        link: getModuleRoute('cmdb', 'view', {
          params: { id, ciType: model },
        }),
      }
    }

    // Software License
    if (model === constants.SOFTWARE_LICENSE) {
      return {
        link: getModuleRoute('software-license', 'view', {
          params: { id },
        }),
      }
    }

    // Asset Movement
    if (model === constants.ASSET_MOVEMENT) {
      return {
        link: getModuleRoute('asset-management', 'movement-view', {
          params: { id },
        }),
      }
    }

    // User Survey with external link
    if (MODEL_MAPPINGS.SURVEYS.includes(model) && externalLink) {
      return {
        tooltip: externalLink,
      }
    }

    // User Survey
    if (model === constants.USER_SURVEY) {
      return {
        link: getModuleRoute('user-survey', 'view', {
          params: { id },
        }),
      }
    }

    // User Survey Schedule
    if (model === constants.USER_SURVEY_SCHEDULE) {
      return {
        link: getModuleRoute('user-survey', 'edit-schedule-survey', {
          params: { id },
        }),
      }
    }

    // Contract
    if (model === constants.CONTRACT) {
      return {
        link: getModuleRoute('contract', 'view', {
          params: { id },
        }),
      }
    }

    // Purchase
    if (model === constants.PURCHASE) {
      return {
        link: getModuleRoute('purchase', 'view', {
          params: { id },
        }),
      }
    }

    // Patch
    if (model === constants.PATCH) {
      return {
        link: getModuleRoute('patch', 'view', {
          params: { id },
        }),
      }
    }

    // Remote Deployments
    if (model in MODEL_MAPPINGS.REMOTE_DEPLOYMENTS) {
      return {
        link: getModuleRoute('remote-deployment', 'view', {
          params: { id, configType: model },
        }),
      }
    }

    // User
    if (model === constants.USER) {
      return {
        user: {
          id,
          name: text,
        },
      }
    }

    // Request Integration (typo fixed)
    if (model === 'request_integration') {
      return {
        externalLink: externalLink,
      }
    }

    // Task
    if (model === constants.TASK) {
      return {
        task: {
          id,
          name: text,
        },
      }
    }

    // Project
    if (model === constants.PROJECT) {
      return {
        link: getModuleRoute('project', 'view', {
          params: { id },
        }),
      }
    }

    // Geolocation History
    if (model === 'asset_geo_location_history') {
      return {
        geolocationAudit: {
          id,
          name: text,
          extraData: extraData,
        },
      }
    }

    // Maker Checker
    if (model === 'maker_checker') {
      return {
        assetAudit: {
          id,
          name: text,
        },
      }
    }

    return {}
  } catch (error) {
    console.warn(`Error generating link for model ${model}:`, error)
    return {}
  }
}

const auditParts = computed(() => {
  if (props.links && props.links.length) {
    const markedString = props.links.reduce((result, link) => {
      return Replace(` ${result}`, ` ${link.text}`, ` ##${link.text}## `)
    }, props.text)

    const auditParts = markedString
      .split('##')
      // The reduce above prepends a space before searching for each link marker,
      // which can leave a whitespace-only leading fragment after the split —
      // Boolean('  ') is true, so a plain .filter(Boolean) would keep it as a
      // stray empty-looking part.
      .filter((part) => part.trim() !== '')
      .map((part) => {
        let obj = { text: part }
        const linkPart = props.links.find(({ text }) => text === part)
        if (linkPart) {
          obj = {
            ...obj,
            ...getLinkForModel(
              linkPart.model,
              linkPart.id,
              linkPart.text,
              linkPart.externalLink,
              linkPart.extraData,
              linkPart
            ),
          }
        }
        return obj
      })
    return auditParts
  }
  return [{ text: props.text }]
})

// Drops the leading part from the description row when it's a user-drawer
// mention of the same person already shown in the header row's avatar —
// avoids "John [avatar+name] / John [avatar+name] has changed..." repeating
// the same person on both lines for the common single-actor narration.
const descriptionParts = computed(() => {
  const parts = auditParts.value
  if (parts.length && parts[0].user && parts[0].user.id === props.owner) {
    return parts.slice(1)
  }
  return parts
})

const escapeRegExp = (string) => {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

const getLocationCoordinates = (data) => {
  if (!Array.isArray(data) || data.length < 2) {
    console.warn('Invalid geolocation data:', data)
    return []
  }

  return [
    {
      latLng: {
        lat: parseFloat(data[0]),
        lng: parseFloat(data[1]),
      },
    },
  ]
}

const formattedDateTime = computed(() => {
  try {
    return datetime(props.createdAt)
  } catch (error) {
    console.error('Error formatting datetime:', error)
    return 'Invalid date'
  }
})

const timeAgo = computed(() => {
  try {
    return timeago(props.createdAt)
  } catch (error) {
    console.error('Error formatting timeago:', error)
    return ''
  }
})

// View changes handling
const expanded = ref(false)
const toggleExpand = () => {
  expanded.value = !expanded.value
}

// The backend omits fieldType entirely, so the only reliable signal for whether a
// value needs the rich editor is the value itself carrying markup. Decided per
// value, so a plain "None" old value doesn't render in an editor just because the
// new value is rich text.
const HTML_VALUE_RE = /<[a-z][\s\S]*>/i

const isPlainValue = (value) => {
  if (props.fieldType === 'TextAreaField' || props.fieldType === 'TextField') {
    return true
  }
  if (props.fieldType === 'RichTextField') {
    return false
  }
  return !HTML_VALUE_RE.test(value)
}

const showingPlainText = computed(
  () => isPlainValue(props.oldValue) && isPlainValue(props.newValue)
)

const activityBadge = computed(() => {
  if (props.auditEvent === 'create') {
    return tc('created')
  }
  if (props.auditEvent === 'delete') {
    return tc('deleted')
  }
  if (props.auditEvent === 'approval_created') {
    return t('ask_for_approval')
  }
  if (props.auditEvent === 'field_update') {
    return props.fieldLabel ? t('field_updated', { field: props.fieldLabel }) : tc('updated')
  }
  return ''
})

// Display labels come from the server already localized and formatted (ids
// resolved, dates in the user's format) — the component never derives them from
// oldValue/newValue, which are raw ids/epochs, nor from the audit sentence.
const parsedFieldChange = computed(() => {
  // showDetails marks the long-text fields, which get the changes modal instead.
  if (props.auditEvent !== 'field_update' || props.showDetails) {
    return null
  }
  if (!props.fieldLabel || (!props.oldValueLabel && !props.newValueLabel)) {
    return null
  }
  return {
    field: props.fieldLabel,
    oldValue: props.oldValueLabel || tc('none'),
    newValue: props.newValueLabel || tc('none'),
  }
})

const changesModalTitle = computed(() =>
  props.fieldLabel ? t('field_changes', { field: props.fieldLabel }) : tc('change', 2)
)

const displayOldValue = computed(() => {
  return props.oldValue !== '' ? props.oldValue : tc('none')
})
const displayNewValue = computed(() => {
  return props.newValue !== '' ? props.newValue : tc('none')
})

// Models for rich editor (since it's v-model based)
const oldValueModel = ref(props.oldValue)
const newValueModel = ref(props.newValue)
watch(
  () => props.oldValue,
  (v) => {
    oldValueModel.value = v
  }
)
watch(
  () => props.newValue,
  (v) => {
    newValueModel.value = v
  }
)
</script>

<style lang="less">
/* Actor + activity badge + timestamp, on one wrapping line. */
/* The narration sentence and its inline drawers/links, below the header. */
/* Tooltip trigger inside the narration — dashed underline in the current text
   colour (the original border-gray-400 resolved to no colour under this
   project's replaced Tailwind palette, i.e. currentColor). */
.audit-tooltip-term {
  border-bottom: 1px dashed;
  cursor: help;
}

/* Plain (non-link) narration fragments. !important mirrors the original inline
   utility — the timeline/link styles otherwise tint this text. */
.audit-plain-text {
  color: var(--page-text-color) !important;
}

.audit-activity-badge {
  padding: 1px 8px;
  font-size: var(--text-caption);
  color: var(--neutral-regular);
  text-transform: capitalize;
  background: var(--neutral-lightest);
  border-radius: 10px;
}

/* Prototype renders the actor as a dark bold label, not a blue link. The
   FlotoUserDrawer root IS the <a> (class lands on it), with the name in nested
   spans that inherit the link colour — so target the element and its spans. */
.audit-actor,
.audit-actor a,
.audit-actor span {
  color: var(--page-text-color) !important;
}
/* Prototype audit change pill: "Field  old → new" — old struck through/muted,
   new in success green, on a subtle bordered chip. */
.audit-change-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  font-size: var(--text-sm);
  background: var(--page-background-color);
  border: 1px solid var(--border-color);
  border-radius: 6px;
}
.audit-change-field {
  color: var(--neutral-regular);
}
.audit-change-arrow {
  color: var(--neutral-regular);
}
.audit-change-old {
  color: var(--neutral-regular);
  text-decoration: line-through;
  opacity: 0.75;
}
.audit-change-new {
  color: var(--secondary-green);
  font-weight: 500;
}

/* The changes dialog is read-only, but MModal falls back to ant's default
   OK/Cancel footer whenever no #footer slot is passed, and its root element is a
   <span> — so `:footer="null"` never reaches the inner a-modal. Hide it for this
   overlay only. */
.audit-changes-modal .ant-modal-footer {
  display: none;
}

/* Before → after comparison inside the changes modal. Columns sit side by side
   and stack (arrow rotated) once there isn't room for two readable columns. */
.audit-changes-arrow-col {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  color: var(--neutral-light);
}

.audit-changes-label {
  margin-bottom: 6px;
  font-size: var(--text-caption);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
.audit-changes-label-before {
  color: var(--secondary-red);
}
.audit-changes-label-after {
  color: var(--secondary-green);
}

.audit-changes-box {
  max-height: 55vh;
  overflow: auto;
  font-size: var(--text-body);
  line-height: 1.6;
  word-break: break-word;
  border-radius: 8px;
}

@media (max-width: 640px) {
  .audit-changes-body {
    flex-direction: column;
  }
  .audit-changes-arrow-col {
    transform: rotate(90deg);
  }
}

.audit-value-new {
  color: var(--page-text-color);
  background-color: color-mix(in srgb, var(--secondary-green) 16%, var(--page-background-color));
  .rich-text-box {
    .editor-container.disabled {
      background: transparent;
    }
  }
}

.audit-value-old {
  color: var(--page-text-color);
  background-color: color-mix(in srgb, var(--secondary-red) 16%, var(--page-background-color));
  .rich-text-box {
    .editor-container.disabled {
      background: transparent;
    }
  }
}

.rich-text-box {
  padding: 0% !important;
  margin: 0% !important;
  background-color: transparent !important;
  border: none !important;

  :deep(.editor-container) {
    background: transparent !important;
  }
}
</style>
