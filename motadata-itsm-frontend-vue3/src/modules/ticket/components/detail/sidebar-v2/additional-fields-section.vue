<template>
  <!-- Sidebar: compact read-mostly rows under the shared preview provider (see
       its docblock for why the modal path must stay outside it). Form: the
       full-page FormConsumer look the FieldsFormModal wants. -->
  <component :is="layout === 'sidebar' ? FieldValuePreviewProvider : 'div'">
    <div :class="layout === 'sidebar' ? 'sidebar-form-fields sidebar-form-fields--flat' : ''">
      <!-- Change/Release: one SECTION per stage — every stage's custom fields
           are shown (as the legacy change-form-consumer did), editable only
           for the active stage. A flat caption + hairline, like every other
           custom-field section here, not a second card inside the card. -->
      <template v-if="isChangeOrRelease && stageSections.length">
        <div
          v-for="stage in stageSections"
          :key="stage.key"
          class="afs-stage mt-2.5 border-b last:border-b-0 last:pb-0"
          :class="
            layout === 'form'
              ? 'afs-stage--form mb-5 pb-5 border-line'
              : 'mb-3 pb-2.5 border-line-subtle'
          "
        >
          <!-- One flat section per stage, same rhythm as .sidebar-form-fields .section. -->
          <div
            class="afs-stage-caption font-semibold text-[var(--page-text-color)]"
            :class="layout === 'form' ? 'my-1 text-base' : 'mb-[13px] pb-0.5 text-sm'"
          >
            {{ stage.text }}
          </div>
          <AdditionalInfo
            :ref="(el) => setStageRef(stage.key, el)"
            :layout="infoLayout"
            :module-name="moduleName"
            :resource="resource"
            :disabled="isStageDisabled(stage.key)"
            :stage="stage.key"
            :is-form-rules-available="isFormRulesAvailable"
            :search-query="searchQuery"
            :field-filter="fieldFilter"
            :is-field-required-fn="isFieldRequiredFn"
            :update-fn="runUpdate"
          />
          <!-- The modal drives every stage through submit() from its footer. -->
          <MButton
            v-if="
              layout === 'sidebar' && !isStageDisabled(stage.key) && stageRefs[stage.key]?.hasFields
            "
            class="afs-submit"
            :loading="stageRefs[stage.key]?.updating"
            @click="stageRefs[stage.key]?.submit()"
          >
            {{ t('update') }}
          </MButton>
        </div>
      </template>
      <template v-else>
        <AdditionalInfo
          ref="singleRef"
          :layout="infoLayout"
          :module-name="moduleName"
          :resource="resource"
          :disabled="disabled"
          :stage="changeStage"
          :is-form-rules-available="isFormRulesAvailable"
          :search-query="searchQuery"
          :field-filter="fieldFilter"
          :is-field-required-fn="isFieldRequiredFn"
          :update-fn="runUpdate"
        />
        <MButton
          v-if="layout === 'sidebar' && !disabled && singleRef?.hasFields"
          class="afs-submit"
          :loading="singleRef?.updating"
          @click="singleRef?.submit()"
        >
          {{ t('update') }}
        </MButton>
      </template>
    </div>
  </component>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import groupBy from 'lodash/groupBy'
import AdditionalInfo from '@/components/additional-information/additional-info.vue'
import FieldValuePreviewProvider from '@/components/field-value-preview-provider.vue'
import { changeStages, releaseStages } from '@/utils/status'
import { useFormComputed } from '@/state/form'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'
import constants from '@/constants'
import { useCustomFieldPin } from '@/composables/useCustomFieldPin'
import { applyCustomFieldPin, filterFieldsByTitle, filterFieldsByValueFilter } from '@data/form'

defineOptions({
  name: 'AdditionalFieldsSection',
})

const props = defineProps({
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  changeStage: { type: String, default: undefined },
  resource: { type: Object, required: true },
  isFormRulesAvailable: { type: Boolean, default: false },
  // Render filter from the panel's search box; submit still reads every field.
  searchQuery: { type: String, default: '' },
  fieldFilter: { type: String, default: 'all' },
  isFieldRequiredFn: { type: Function, default: undefined },
  // 'sidebar' = compact rows with a per-stage Update; 'form' = the modal's
  // full form, submitted as one through the exposed submit().
  layout: {
    type: String,
    default: 'sidebar',
    validator: (v) => ['sidebar', 'form'].includes(v),
  },
  // Overrides the default emit; the modal passes its own save.
  updateFn: { type: Function, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

// Update lives here, not inside AdditionalInfo — it renders no actions of its
// own, so each section drives its form through the exposed submit().
const singleRef = ref(null)
const stageRefs = reactive({})
function setStageRef(key, el) {
  stageRefs[key] = el
}

const { t } = useI18n()
const { errorNotification } = useNotifications()
const formComputed = useFormComputed()

// Label beside the value in the sidebar's narrow rows; the modal keeps the
// form's own stacked label so long titles are not clipped against the input.
const infoLayout = computed(() => (props.layout === 'sidebar' ? 'horizontal' : undefined))
const customFieldPin = useCustomFieldPin()

const isChangeOrRelease = computed(() =>
  [constants.CHANGE, constants.RELEASE].includes(props.moduleName)
)

const stagesList = computed(() =>
  props.moduleName === constants.RELEASE ? releaseStages() : changeStages()
)

// "all" bucket first, then every stage that actually has custom fields
// (approval excluded, as in the legacy consumer).
const stageSections = computed(() => {
  if (!isChangeOrRelease.value) return []
  const fieldsGetter = formComputed[`${props.moduleName}Fields`]
  if (!fieldsGetter) return []
  // Same search, filter and pin split each stage's form applies, so a stage
  // whose fields all drop out gets no caption either.
  const grouped = groupBy(
    applyCustomFieldPin(
      filterFieldsByValueFilter(
        filterFieldsByTitle(fieldsGetter({ exclude: ['system'] }), props.searchQuery),
        props.fieldFilter,
        props.resource,
        props.isFieldRequiredFn
      ),
      customFieldPin
    ),
    'stage'
  )
  const present = Object.keys(grouped)
  return [{ text: t('all'), key: 'all' }]
    .concat(stagesList.value.filter((s) => s.key !== 'approval'))
    .filter((s) => present.includes(s.key))
})

// `disabled` already folds in isTicketClosed/isChangeDisabled upstream, so the
// "all" bucket is editable whenever the ticket itself is; every other stage is
// editable only while it is the current stage.
function isStageDisabled(stageKey) {
  if (props.disabled) return true
  if (stageKey === 'all') return false
  return stageKey !== props.changeStage
}

// A form only calls its updateFn once validation passed. In the sidebar that
// IS the save; in the modal the patch is captured instead (see submit), so
// every stage lands in one update — one request, one toast.
let capture = null
async function runUpdate(data) {
  if (capture) {
    capture(data)
    capture = null
    return
  }
  return saveNow(data)
}

function saveNow(data) {
  return props.updateFn ? props.updateFn(data) : emit('update:modelValue', data)
}

// FlotoForm.submit() is fire-and-forget (validate().then(emit)); the only
// signal that it went through is the updateFn call. Bounded so a form that
// never emits (a form rule blocking it) cannot hang the modal.
function captureSubmit(form) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      capture = null
      resolve(null)
    }, 5000)
    capture = (data) => {
      clearTimeout(timer)
      resolve(data)
    }
    form.submit?.()
  })
}

// Every mounted form, in stage order; the single form outside change/release.
const forms = computed(() =>
  isChangeOrRelease.value
    ? stageSections.value.map((s) => stageRefs[s.key]).filter(Boolean)
    : [singleRef.value].filter(Boolean)
)
const editableForms = computed(() =>
  isChangeOrRelease.value
    ? stageSections.value.filter((s) => !isStageDisabled(s.key)).map((s) => stageRefs[s.key])
    : forms.value
)

// The modal's single Update: validate every editable stage first (so errors
// show before anything is sent), then collect each stage's patch and save the
// lot once. Resolves to whether a save happened, so the host knows to close.
async function submit() {
  const targets = editableForms.value.filter((form) => form?.hasFields)
  if (!targets.length) return false
  for (const form of targets) {
    if (await form.validate?.()) continue
    // validate() only marks the fields; FlotoForm's own submit would also raise
    // this toast, so the modal's Update reads the same as any other form.
    errorNotification({
      message: t('error'),
      description: t('validation_failed_message'),
      key: 'formError',
    })
    return false
  }
  const patch = {}
  for (const form of targets) {
    const data = await captureSubmit(form)
    if (!data) return false
    Object.assign(patch, data)
  }
  await saveNow(patch)
  return true
}

const updating = computed(() => forms.value.some((f) => f?.updating))
const hasFields = computed(() => forms.value.some((f) => f?.hasFields))
const visibleFieldCount = computed(() =>
  forms.value.reduce((n, f) => n + (f?.visibleFieldCount ?? 0), 0)
)
const totalFieldCount = computed(() =>
  forms.value.reduce((n, f) => n + (f?.totalFieldCount ?? 0), 0)
)

defineExpose({
  submit,
  updating,
  hasFields,
  visibleFieldCount,
  totalFieldCount,
})
</script>
