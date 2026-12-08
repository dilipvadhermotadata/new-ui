<template>
  <!-- Trigger-slot callers open the drawer themselves; callers that pass `open`
       (row menus, FAB) drive it from outside. -->
  <FlotoAnchorLink
    v-if="$slots.trigger"
    :aria-label="`${t('create_dashboard')}`"
    @click="triggerAction"
  >
    <slot name="trigger" />
  </FlotoAnchorLink>
  <FlotoDrawerForm
    :open="isDrawerOpen"
    width="42%"
    @cancel="cancelAction"
    @hide="cancelAction"
    @submit="handleSubmit"
  >
    <template #header>
      <div class="flex flex-col">
        <span>{{ headerTitle }}</span>
      </div>
    </template>

    <div class="w-full">
      <section class="pb-3 mb-3 border-b border-line">
        <h4 class="m-0 mb-2 text-body font-semibold text-regular">
          {{ t('basics') }}
        </h4>
        <MRow>
          <MCol>
            <FlotoFormItem
              id="name-input"
              v-model="formData.name"
              :label="`${tc('name')}`"
              :placeholder="`${tc('name')}`"
              :validation-label="`${t('dashboard_name')}`"
              rules="required|short_text"
            />
          </MCol>
        </MRow>
        <MRow>
          <MCol>
            <FlotoFormItem
              id="description-input"
              v-model="formData.description"
              :label="`${tc('description')}`"
              :placeholder="`${tc('description')}`"
              type="textarea"
              :rows="3"
            />
          </MCol>
        </MRow>
        <FlotoFormItem id="category-picker" :label="`${tc('category')}`">
          <div ref="categoryRowRef" class="flex items-center gap-2">
            <div class="flex-1 min-w-0 w-full!">
              <FlotoDropdownPicker
                v-model="formData.categoryId"
                :options="categoryOptions"
                as-input
                :placeholder="`${tc('select')}`"
              />
            </div>
            <MPopover
              placement="bottomRight"
              overlay-class-name="form-overlay"
              :overlay-style="{ width: '280px' }"
              :get-popup-container="() => categoryRowRef || document.body"
              @hide="newCategory = ''"
            >
              <template #content="{ hide }">
                <FlotoFormItem
                  id="new-category-input"
                  v-model="newCategory"
                  :label="`${t('category_name')}`"
                  :placeholder="`${t('new_category')}`"
                  @keydown.enter.prevent="addCategory(hide)"
                />
                <div class="flex justify-end gap-2">
                  <MButton variant="default" @click="hide">
                    {{ t('cancel') }}
                  </MButton>
                  <MButton
                    variant="primary"
                    :disabled="!newCategory.trim()"
                    @click="addCategory(hide)"
                  >
                    {{ t('save') }}
                  </MButton>
                </div>
              </template>
              <template #trigger>
                <MButton variant="neutral-lighter" class="flex! items-center gap-1">
                  {{ t('new_category') }}
                  <MIcon name="plus" size="md" />
                </MButton>
              </template>
            </MPopover>
          </div>
        </FlotoFormItem>
      </section>

      <section class="pb-3 mb-3">
        <h4 class="m-0 mb-2 text-body font-semibold text-regular">
          {{ t('visibility_and_sharing') }}
        </h4>
        <div class="w-fit max-w-full">
          <FlotoFormItem
            id="dashboard-access-level-picker"
            v-model="formData.dashboardAccessLevel"
            rules="required"
            :label="`${t('dashboard_access_level')}`"
          >
            <MRadioGroup
              variant="white"
              v-model="formData.dashboardAccessLevel"
              as-button
              :options="accessLevelOptions"
            />
          </FlotoFormItem>
          <InfoHint>{{ accessLevelHint }}</InfoHint>
        </div>

        <MRow v-if="formData.dashboardAccessLevel === 'restricted'" :gutter="8">
          <MCol :size="6">
            <FlotoFormItem
              id="technician-group-access-level-picker"
              v-model="formData.groupIds"
              :label="`${t('technician_group_access_level')}`"
            >
              <FlotoTechnicianGroupPicker v-model="formData.groupIds" multiple as-input />
            </FlotoFormItem>
          </MCol>
          <MCol :size="6">
            <FlotoFormItem
              id="technician-access-level-picker"
              v-model="formData.userIds"
              :label="`${t('technician_access_level')}`"
            >
              <FlotoTechnicianPicker
                v-model="formData.userIds"
                multiple
                as-input
                :additional-options="cxoUsers"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
      </section>

      <section>
        <SwitchRow
          :title="t('default_landing_dashboard')"
          :description="t('default_landing_dashboard_hint')"
          :checked="formData.makeDefault"
          @change="formData.makeDefault = $event"
        />
      </section>

      <section>
        <SwitchRow
          :title="t('layout_lock')"
          :description="t('layout_lock_hint')"
          :checked="formData.layoutLock"
          @change="formData.layoutLock = $event"
        />
      </section>
    </div>

    <template #actions="{ submit, hide }">
      <MButton id="submit-btn" variant="primary" :loading="processing" @click="submit">
        <MIcon name="check" size="xs" class="mr-1" />
        {{ submitLabel }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="hide">
        {{ tc('cancel') }}
      </MButton>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { useDefaultDashboard } from '../composables/useDefaultDashboard'
import { useDashboardCategories } from '../composables/useDashboardCategories'
import { useDashboardApi } from '../composables/useDashboardApi'
import CONSTANTS from '@/constants'
import SwitchRow from '@/components/switch-row.vue'
import InfoHint from '@/components/info-hint.vue'

defineOptions({ name: 'CreateDashboardDrawer' })

const props = defineProps({
  open: { type: Boolean, default: undefined },
  mode: { type: String, default: undefined },
  defaultData: { type: Object, default: () => ({}) },
  cxoUsers: { type: Array, default: () => [] },
})

const emit = defineEmits(['trigger', 'refresh', 'saved', 'update:open'])

const router = useRouter()
const { t, tc } = useI18n()
const { getModuleRoute } = useModules()
const { defaultDashboardId, setDefaultDashboard } = useDefaultDashboard()
const { createDashboardApi, updateDashboardMetaApi, cloneDashboardApi } = useDashboardApi()
const { categories, load: loadCategories, createCategory } = useDashboardCategories()

const moduleName = CONSTANTS.DASHBOARD
const processing = ref(false)
const formData = ref({})
const internalOpen = ref(false)

const controlled = computed(() => props.open !== undefined)
const isClone = computed(() => props.mode === 'clone')

const isDrawerOpen = computed({
  get: () => (controlled.value ? props.open : internalOpen.value),
  set: (value) => {
    internalOpen.value = value
    emit('update:open', value)
  },
})

const headerTitle = computed(() =>
  isClone.value
    ? t('clone_dashboard')
    : formData.value.id
      ? tc('edit_dashboard')
      : t('create_dashboard')
)

const submitLabel = computed(() =>
  isClone.value ? tc('clone') : formData.value.id ? t('save_changes') : tc('create')
)

const accessLevelOptions = computed(() => [
  { value: 'public', text: t('public') },
  { value: 'private', text: t('private') },
  { value: 'restricted', text: t('restricted') },
])

const accessLevelHint = computed(
  () =>
    ({
      public: t('access_hint_public'),
      private: t('access_hint_private'),
      restricted: t('access_hint_restricted'),
    })[formData.value.dashboardAccessLevel] || ''
)

const categoryOptions = computed(() =>
  categories.value.map((c) => ({ key: c.id, label: c.name, value: c.id, text: c.name }))
)

const buildForm = () => {
  const d = props.defaultData || {}
  return {
    ...d,
    id: isClone.value ? undefined : d.id,
    name: isClone.value ? `${d.name} - ${tc('copy')}` : d.name || '',
    description: d.description || '',
    dashboardAccessLevel: d.dashboardAccessLevel || 'private',
    userIds: d.userIds || [],
    groupIds: d.groupIds || [],
    makeDefault: d.id ? defaultDashboardId.value === d.id : false,
    layoutLock: d.layoutLock === true,
  }
}

const categoryRowRef = ref(null)
const newCategory = ref('')
const addCategory = async (hide) => {
  const name = newCategory.value.trim()
  if (!name) return
  const existing = categories.value.find((c) => c.name.toLowerCase() === name.toLowerCase())
  const category = existing || (await createCategory(name))
  formData.value.categoryId = category.id
  newCategory.value = ''
  hide()
}

const cancelAction = () => {
  isDrawerOpen.value = false
}

const triggerAction = () => {
  emit('trigger')
  formData.value = buildForm()
  loadCategories()
  isDrawerOpen.value = true
}

const save = () => {
  // The server clone copies the tiles; the form only renames and re-shares the copy.
  if (isClone.value) {
    return cloneDashboardApi(props.defaultData.id).then((copy) =>
      updateDashboardMetaApi({ ...formData.value, id: copy.id })
    )
  }
  return formData.value.id
    ? updateDashboardMetaApi(formData.value)
    : createDashboardApi(formData.value)
}

const handleSubmit = () => {
  processing.value = true
  const isUpdate = Boolean(formData.value.id)
  return save()
    .then(async (data) => {
      if (formData.value.makeDefault) {
        await setDefaultDashboard(data.id)
      }
      cancelAction()
      if (isUpdate) emit('refresh')
      emit('saved', data)
      // a self-opened create has no caller holding the new id — land on the new board
      if (!controlled.value && !isUpdate) {
        router.push(getModuleRoute('dashboard', 'edit', { params: { id: data.id } }))
      }
    })
    .finally(() => {
      processing.value = false
    })
}

watch(
  () => [props.open, props.defaultData],
  ([open]) => {
    if (!open) return
    formData.value = buildForm()
    loadCategories()
  },
  { immediate: true }
)
</script>
