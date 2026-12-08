<template>
  <!-- Shared by both AI-panel cards: the reference draws Similar Requests and
       Suggested Knowledge as the same soft-filled card — id pill over title,
       status right, author beneath. The chrome itself is ResourceRowCard, the
       one row card every detail list uses (asset Users and the patch panels
       included), so a change to it lands in every module at once. -->
  <ResourceRowCard
    no-border
    activatable
    hover-actions
    :pill="pill"
    :title="title"
    :status="status"
    @activate="emit('activate')"
  >
    <template v-if="$slots.actions" #actions><slot name="actions" /></template>

    <!-- Disabled is what makes this display-only: FlotoUserDrawer's click
         handler returns early, so it cannot open a profile from inside a card
         that is itself activatable. -->
    <template v-if="authorId || author || meta" #subtitle>
      <!-- `user` and `user-id` are mutually exclusive here, deliberately.
           FlotoUserDrawer seeds fullUser from `user`, then — if `user-id` is
           also set — re-resolves it from the TECHNICIAN store and assigns the
           result wholesale, discarding what was passed. Sending both showed the
           technician's record in a row about the requester. -->
      <FlotoUserDrawer
        v-if="authorId || author"
        :user-id="author ? undefined : authorId"
        :user="author"
        show-avatar
        :size="20"
        :disabled="true"
      />
      <span v-if="meta" class="sg-row__meta shrink-0">{{ meta }}</span>
    </template>
  </ResourceRowCard>
</template>

<script setup>
import ResourceRowCard from '@/components/detail-card/resource-row-card.vue'

defineOptions({ name: 'SuggestionRow' })

defineProps({
  /** Short identifier shown as a pill above the title (KB-1024, REQ-8901). */
  pill: { type: String, default: undefined },
  title: { type: String, default: undefined },
  /** `{ text, color }` — the tint is mixed from `color`. */
  status: { type: Object, default: undefined },
  authorId: { type: Number, default: undefined },
  /** Pre-resolved `{ id, name, email }`; avoids the id lookup when available. */
  author: { type: Object, default: undefined },
  /** Trailing note on the author line, e.g. a match percentage. */
  meta: { type: String, default: undefined },
})

const emit = defineEmits(['activate'])
</script>
