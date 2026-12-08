<template>
  <FlotoDrawerForm :open="Boolean(group)" width="400px" @cancel="revert" @submit="save">
    <template #header>{{ t('edit_group') }}</template>

    <template v-if="group">
      <FlotoFormItem
        id="group-name-input"
        v-model="form.name"
        :label="t('group_title')"
        :placeholder="t('name_this_group')"
        :validation-label="t('group_title')"
        rules="required|short_text"
      />
      <FlotoFormItem id="group-header-colour" :label="t('header_colour')">
        <FlotoColorSelect v-model="form.style.bg" />
      </FlotoFormItem>
      <FlotoFormItem id="group-title-size" :label="t('title_size')">
        <MSelect v-model:value="sizeValue" :options="sizeOptions" />
      </FlotoFormItem>
      <FlotoFormItem id="group-align" :label="t('alignment')">
        <MRadioGroup variant="white" v-model="form.style.align" as-button :options="alignOptions">
          <template #option="{ option }">
            <MTooltip>
              <template #trigger><MIcon :name="option.icon" size="sm" /></template>
              {{ option.text }}
            </MTooltip>
          </template>
        </MRadioGroup>
      </FlotoFormItem>
    </template>

    <template #actions="{ submit, hide }">
      <!-- .actions is justify-end, so mr-auto is what pins reset to the far left -->
      <MButton id="reset-group-btn" variant="transparent" class="ml-4 mr-auto" @click="reset">
        <MIcon name="rotate-ccw" size="sm" class="mr-1" />
        {{ t('reset') }}
      </MButton>
      <MButton id="cancel-group-btn" variant="default" class="mr-2" @click="hide">
        {{ t('cancel') }}
      </MButton>
      <MButton id="save-group-btn" @click="submit">{{ t('save') }}</MButton>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { cloneDeep, isEqual } from 'lodash-es'
import { useI18n } from '@/composables/useI18n'
import {
  useDashboardGroups,
  GROUP_TITLE_SIZES,
  DEFAULT_GROUP_STYLE,
  groupStyleOf,
} from '../../composables/useDashboardGroups'

defineOptions({ name: 'GroupEditDrawer' })

const props = defineProps({
  dashboardId: { type: [String, Number], required: true },
  groupId: { type: String, default: null },
})

const emit = defineEmits(['close'])

const { t } = useI18n()
const { groups, updateGroup } = useDashboardGroups(() => props.dashboardId)

const group = computed(() => groups.value.find((g) => g.id === props.groupId) || null)

const form = ref(null)
// the board repaints as the form changes, so closing without saving has to put this back
let snapshot = null
let saved = false

// MSelect drops falsy option values, so auto (0) goes through the select as 'auto'
const AUTO_SIZE = 'auto'
const sizeOptions = computed(() =>
  GROUP_TITLE_SIZES.map((px) => ({ value: px || AUTO_SIZE, label: px ? `${px}px` : t('auto') }))
)
const sizeValue = computed({
  get: () => form.value?.style.size || AUTO_SIZE,
  set: (value) => {
    form.value.style.size = value === AUTO_SIZE ? 0 : value
  },
})
const alignOptions = computed(() => [
  { value: 'left', text: t('align_title_left'), icon: 'align-left' },
  { value: 'center', text: t('centre_the_title'), icon: 'align-center' },
])

watch(
  () => props.groupId,
  () => {
    saved = false
    snapshot = group.value && cloneDeep(group.value)
    form.value = snapshot && {
      name: snapshot.name,
      style: groupStyleOf(snapshot),
    }
  },
  { immediate: true }
)

// live preview of the look; nothing reaches the server until save
watch(
  () => form.value?.style,
  (style) => {
    if (!style || !group.value) return
    updateGroup(group.value.id, { style: { ...style } }, { persist: false })
  },
  { deep: true }
)

const reset = () => {
  form.value = { ...form.value, style: { ...DEFAULT_GROUP_STYLE } }
}

const revert = () => {
  if (!saved && snapshot) updateGroup(snapshot.id, { style: snapshot.style }, { persist: false })
  emit('close')
}

const save = () => {
  saved = true
  const name = form.value.name.trim()
  const unchanged =
    (!name || name === snapshot?.name) && isEqual(form.value.style, groupStyleOf(snapshot))
  if (group.value && !unchanged) {
    updateGroup(group.value.id, { style: { ...form.value.style }, ...(name ? { name } : {}) })
  }
  emit('close')
}
</script>
