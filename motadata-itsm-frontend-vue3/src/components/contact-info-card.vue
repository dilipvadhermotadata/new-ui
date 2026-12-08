<template>
  <div class="cic">
    <small
      v-if="label"
      class="cic-label block font-semibold text-neutral-regular uppercase tracking-[0.02em] mb-1.5"
      >{{ label }}</small
    >
    <FlotoUserDrawer v-if="userId" :user-id="userId" :disabled="disabled">
      <template #default="{ open, mainUser }">
        <div class="cic-header mb-2.5 flex items-center gap-2">
          <FlotoUserAvatar :avatar="userDetail(mainUser).avatar" :size="32" />
          <span class="cic-name text-body font-semibold text-regular">{{
            userDetail(mainUser).name ||
            userDetail(mainUser).email ||
            userDetail(mainUser).userLogOnName
          }}</span>
        </div>
        <div class="cic-details mb-2.5" @click.stop>
          <FieldRow :label="tc('email')">
            <span class="cic-detail-value block min-w-0 text-sm text-regular font-500 truncate">{{
              userDetail(mainUser).email || '---'
            }}</span>
          </FieldRow>
          <FieldRow :label="t('logon_name')">
            <span class="cic-detail-value block min-w-0 text-sm text-regular font-500 truncate">{{
              userDetail(mainUser).userLogOnName || '---'
            }}</span>
          </FieldRow>
          <FieldRow :label="tc('department')">
            <span class="cic-detail-value block min-w-0 text-sm text-regular font-500 truncate">
              <FlotoDepartmentPicker
                text-only
                disabled
                placeholder="---"
                :model-value="userDetail(mainUser).departmentId"
              />
            </span>
          </FieldRow>
          <FieldRow :label="tc('contact_no')">
            <span class="cic-detail-value block min-w-0 text-sm text-regular font-500 truncate">{{
              userDetail(mainUser).contactNo || '---'
            }}</span>
          </FieldRow>
        </div>
        <!-- Same card-footer action as the sidebar's SLA History / View all
             Knowledge buttons; the `card-action` variant owns the look. -->
        <MButton
          variant="card-action"
          :shadow="false"
          class="cic-more-btn mt-0.5"
          @click.stop="open"
        >
          <MIcon name="user" />
          {{ t('view_more_details') }}
        </MButton>
      </template>
    </FlotoUserDrawer>
    <FlotoNoData v-else size="sm" />
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import FieldRow from '@/components/detail-field-row/field-row.vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { getGlobalUserApi } from '@/modules/users/users-api'

defineOptions({
  name: 'ContactInfoCard',
})

const props = defineProps({
  // optional small heading, useful when stacking more than one card in the
  // same section
  label: { type: String, default: undefined },
  userId: { type: Number, default: undefined },
  // false by default so the name/avatar/button are clickable and open the
  // user detail drawer, matching FlotoUserDrawer's usage everywhere else in
  // the app — pass true only for read-only contexts (e.g. portal/self-service).
  disabled: { type: Boolean, default: false },
})

const { t, tc } = useI18n()

// Synthetic ids FlotoUserDrawer resolves locally — no user record to fetch.
const SYNTHETIC_USER_IDS = [constants.SYSTEM_USER_ID, constants.GUEST_USER_ID]

// FlotoUserDrawer's `mainUser` resolves from the technician cache, which only
// carries name/email — department and contact no. stay blank until the drawer
// is opened. Fetch the full record up front so the card is complete on load;
// the request is cached/deduped (userStore), so opening the drawer costs
// nothing extra.

const fullUser = ref({})

watch(
  () => props.userId,
  (userId) => {
    fullUser.value = {}
    if (!userId || SYNTHETIC_USER_IDS.includes(userId)) return
    getGlobalUserApi(userId, { archived: true })
      .then((user) => {
        if (props.userId === userId) fullUser.value = user || {}
      })
      // Non-fatal: the card still renders the drawer's cached name/email, just
      // without department and contact no.
      .catch((error) => {
        console.error('Error fetching user for contact info card:', error)
      })
  },
  { immediate: true }
)

const userDetail = (mainUser) => ({ ...(mainUser || {}), ...fullUser.value })
</script>

<style scoped>
/* <small>: the global small rule is un-layered and beats Tailwind's text-caption. */
.cic-label {
  font-size: var(--text-caption);
}
</style>
