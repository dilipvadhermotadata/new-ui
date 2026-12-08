<template>
  <!-- Route entry and the embed point my-approval / support-portal import;
       everything else lives in components/detail.vue. -->
  <FlotoFixedView>
    <KnowledgeDetail
      :id="id"
      :is-approval="isApproval"
      :approval="approval"
      :back-link="backLink"
      :resource-id="resourceId"
      :disabled="disabled"
      :is-page="isPage"
      @resource="emit('resource', $event)"
    >
      <template #actions>
        <slot name="actions"></slot>
      </template>
      <template #title-extra>
        <slot name="title-extra" />
      </template>
      <template #comments>
        <slot name="comments"></slot>
      </template>
    </KnowledgeDetail>
  </FlotoFixedView>
</template>

<script setup>
import KnowledgeDetail from '../components/detail.vue'

defineOptions({ name: 'Read' })

defineProps({
  id: { type: Number, default: undefined },
  isApproval: { type: Boolean, default: false },
  approval: { type: Object, default: undefined },
  backLink: { type: Object, default: undefined },
  resourceId: { type: [String, Number], default: undefined },
  disabled: { type: Boolean, default: false },
  isPage: { type: Boolean, default: true },
})

const emit = defineEmits(['resource'])
</script>
