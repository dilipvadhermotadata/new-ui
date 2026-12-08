<template>
  <FlotoDrawerForm :open="open" @submit="handleSubmit" @cancel="handleCancel">
    <template v-slot:header> {{ t('add_member') }} </template>
    <div class="flex flex-col flex-1">
      <UserList
        :type="hasProjectRequesterLicense ? 'requester' : 'technician'"
        selectable
        searchable
        :fetch-fn="fetchUsers"
        :hidden-columns="userHiddenColumns"
        @selection-change="handleTargetSelection"
      />
    </div>
    <template v-slot:actions="{ submit, hide }">
      <MRow>
        <MCol :size="12" class="text-right">
          <MButton id="add-btn" :loading="processing" @click="submit">{{ tc('add') }}</MButton>
          <MButton id="cancel-btn" variant="default" @click="hide">
            {{ tc('cancel') }}
          </MButton>
        </MCol>
      </MRow>
    </template>
  </FlotoDrawerForm>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { buildRelationalQualificationStructure } from '@data/qualification'
import { getUsersApi } from '@modules/users/users-api'
import UserList from '@components/item-selection-list/user-list.vue'
import { getMembersApi } from '../../project-api'
import { useLicenseComputed } from '@/state/license'

const { t, tc } = useI18n()

const props = defineProps({
  createFn: { type: Function, required: true },
  resource: { type: Object, required: true },
  resourceId: { type: Number, required: true },
  availableMemberIds: { type: Array, required: true },
})

const emit = defineEmits(['hide'])

// Constants
const userHiddenColumns = ['department', 'location']

// Refs
const processing = ref(false)
const open = ref(true)
const formData = ref({})

// Store composables
const { hasProjectRequesterLicense } = useLicenseComputed()

// Methods
const fetchUsers = (type, searchCriterias, limit, offset) => {
  const availableMemberIds = props.availableMemberIds.map((member) => {
    return Object.hasOwn(member, 'memberId') ? member.memberId : member
  })
  const quals = []

  quals.push(buildRelationalQualificationStructure('user.id', 'not_in', availableMemberIds, 'long'))

  if (hasProjectRequesterLicense.value) {
    quals.push(buildRelationalQualificationStructure('cxoUser', 'equal', false, 'boolean', 'db'))
    quals.push(buildRelationalQualificationStructure('cxoUser', 'equal', true, 'boolean', 'db'))
  }

  const updatedCriteria = {
    quals: [...quals, ...searchCriterias.quals],
    type: searchCriterias.type || 'FlatQualificationRest',
  }
  return getUsersApi(type, {}, updatedCriteria, limit, offset)
}

const getMembers = (limit, offset) => {
  return getMembersApi(props.resourceId, limit, offset)
}

const handleSubmit = () => {
  processing.value = true
  return props
    .createFn({
      id: props.resourceId,
      ...formData.value,
    })
    .then(() => {
      open.value = false
      setTimeout(() => {
        emit('hide')
      }, 400)
    })
    .finally(() => {
      processing.value = false
    })
}

const handleCancel = () => {
  open.value = false
  setTimeout(() => {
    emit('hide')
  }, 400)
}

const handleTargetSelection = ($event) => {
  formData.value = {
    ...formData.value,
    projectMemberDetails: $event
      .map(({ id }) => {
        return {
          memberId: id,
          roleId: 0,
        }
      })
      .concat(props.availableMemberIds),
  }
}
</script>
