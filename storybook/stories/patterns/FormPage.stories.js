import '@/validations' // product's vee-validate rules (required, email …) — main.js loads these at boot
import { reactive, ref } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import { successToast } from '@ui/services'
import FlotoPageHeader from '@components/_base-page-header.vue'
import FlotoForm from '@components/_base-form.vue'
import FlotoFormItem from '@components/_base-form-item.vue'
import FlotoPriorityPicker from '@components/data-picker/_base-priority-picker.vue'
import FlotoStatusPicker from '@components/data-picker/_base-status-picker.vue'
import FlotoUrgencyPicker from '@components/data-picker/_base-urgency-picker.vue'
import FlotoImpactPicker from '@components/data-picker/_base-impact-picker.vue'
import FlotoTechnicianGroupPicker from '@components/data-picker/_base-technician-group-picker.vue'
import FlotoTechnicianPicker from '@components/data-picker/_base-technician-picker.vue'
import { PICKER_ROUTES } from '@sb/fixtures/pickers'
import { withPickerStores } from '@sb/picker-stores'
import '../foundations/foundations.css'

/**
 * A complete "Create Incident" page: `FlotoPageHeader` + `FlotoForm` with
 * `FlotoFormItem` fields, ITSM pickers and the submit bar. `FlotoForm`
 * validates every field (vee-validate) before emitting `submit`, and shows the
 * standard "Validation failed" notification when something is missing.
 */
export default {
  title: 'Patterns/Form Page',
  component: FlotoForm,
  tags: ['!autodocs'],
  decorators: [withPickerStores],
  parameters: { layout: 'fullscreen', mockApi: PICKER_ROUTES, controls: { disable: true } },
  args: { onSubmit: fn(), onCancel: fn() },
}

const SIMILAR = [
  ['INC-1031', 'VPN disconnects every 60 minutes after client update', 'Resolved'],
  ['INC-0988', 'Cannot reach intranet over VPN from home', 'Closed'],
  ['KB-112', 'How to reinstall the GlobalProtect VPN client', 'Article'],
]

const page = (initial = {}) => ({
  render: (args) => ({
    components: {
      FlotoPageHeader,
      FlotoForm,
      FlotoFormItem,
      FlotoPriorityPicker,
      FlotoStatusPicker,
      FlotoUrgencyPicker,
      FlotoImpactPicker,
      FlotoTechnicianGroupPicker,
      FlotoTechnicianPicker,
    },
    setup() {
      const form = reactive({
        subject: '',
        description: '',
        priorityId: undefined,
        statusId: undefined,
        urgencyId: undefined,
        impactId: undefined,
        groupId: undefined,
        technicianId: undefined,
        ...initial,
      })
      const saving = ref(false)
      const onSubmit = () => {
        saving.value = true
        setTimeout(() => {
          saving.value = false
          successToast('Incident INC-1042 created')
          args.onSubmit({ ...form })
        }, 400)
      }
      return { form, saving, onSubmit, args, similar: SIMILAR }
    },
    template: `
      <div style="background:var(--page-background-color);min-height:100vh">
        <FlotoPageHeader title="Create Incident" back-link="/request" use-divider>
          <template #after-title>
            <span class="text-neutral-light" style="font-size:var(--text-caption)">Fields marked * are required</span>
          </template>
        </FlotoPageHeader>
        <div class="px-4 pb-4">
          <FlotoForm data-testid="incident-form" @submit="onSubmit">
            <MRow :gutter="24">
              <MCol :size="8">
                <MRow :gutter="16">
                  <MCol :size="12">
                    <FlotoFormItem v-model="form.subject" label="Subject" rules="required|max:200"
                                   placeholder="Short summary, e.g. VPN disconnects every hour" data-testid="subject" />
                  </MCol>
                  <MCol :size="12">
                    <FlotoFormItem v-model="form.description" label="Description" type="textarea" :rows="4"
                                   placeholder="What happened, since when, and who is affected?" />
                  </MCol>
                  <MCol :size="6">
                    <FlotoFormItem v-model="form.priorityId" label="Priority" rules="required">
                      <FlotoPriorityPicker v-model="form.priorityId" as-input placeholder="Select priority" />
                    </FlotoFormItem>
                  </MCol>
                  <MCol :size="6">
                    <FlotoFormItem v-model="form.statusId" label="Status">
                      <FlotoStatusPicker v-model="form.statusId" module-name="request" as-input />
                    </FlotoFormItem>
                  </MCol>
                  <MCol :size="6">
                    <FlotoFormItem v-model="form.urgencyId" label="Urgency">
                      <FlotoUrgencyPicker v-model="form.urgencyId" as-input />
                    </FlotoFormItem>
                  </MCol>
                  <MCol :size="6">
                    <FlotoFormItem v-model="form.impactId" label="Impact">
                      <FlotoImpactPicker v-model="form.impactId" as-input />
                    </FlotoFormItem>
                  </MCol>
                  <MCol :size="6">
                    <FlotoFormItem v-model="form.groupId" label="Technician Group">
                      <FlotoTechnicianGroupPicker v-model="form.groupId" />
                    </FlotoFormItem>
                  </MCol>
                  <MCol :size="6">
                    <FlotoFormItem v-model="form.technicianId" label="Assignee">
                      <FlotoTechnicianPicker v-model="form.technicianId" :group-id="form.groupId" as-input />
                    </FlotoFormItem>
                  </MCol>
                </MRow>
              </MCol>
              <MCol :size="4">
                <div class="fd-card" style="margin-top:22px;background:var(--detail-surface)">
                  <div class="font-600" style="font-size:var(--text-title);margin-bottom:4px">Similar requests</div>
                  <div class="text-neutral-light" style="font-size:var(--text-caption);margin-bottom:12px">Check these before raising a duplicate</div>
                  <div v-for="s in similar" :key="s[0]" style="padding:8px 0;border-top:1px solid var(--border-color)">
                    <div class="flex items-center gap-2" style="font-size:var(--text-caption)">
                      <span class="text-page-link font-500">{{ s[0] }}</span>
                      <span class="fd-pill">{{ s[2] }}</span>
                    </div>
                    <div style="font-size:var(--text-body);margin-top:2px">{{ s[1] }}</div>
                  </div>
                </div>
              </MCol>
            </MRow>
            <template #submit>
              <MDivider class="!my-3" />
              <div class="flex justify-end gap-2">
                <MButton variant="default" @click="args.onCancel()">Cancel</MButton>
                <MButton type="submit" :loading="saving" data-testid="create-btn">Create Incident</MButton>
              </div>
            </template>
          </FlotoForm>
        </div>
      </div>`,
  }),
})

/** The complete page, empty — ready to fill in. */
export const CreateIncident = {
  ...page(),
  name: 'Create Incident',
  play: async ({ canvasElement, args, step }) => {
    const canvas = within(canvasElement)
    const submit = await canvas.findByTestId('create-btn')

    await step('Submitting an empty form shows inline errors and does not submit', async () => {
      await userEvent.click(submit)
      await waitFor(() => expect(canvasElement.querySelectorAll('.ant-form-item-has-error').length).toBeGreaterThanOrEqual(2), { timeout: 4000 })
      await expect(args.onSubmit).not.toHaveBeenCalled()
    })

    await step('Fill the required fields and submit', async () => {
      const subject = canvasElement.querySelector('input[placeholder^="Short summary"]')
      await userEvent.type(subject, 'VPN disconnects every hour since client 4.2 update')
      // Pick "High" in the priority picker (popup renders in document.body)
      const priorityItem = [...canvasElement.querySelectorAll('.ant-form-item')].find((n) => n.textContent.includes('Priority'))
      const trigger = priorityItem.querySelector('input, .ant-select, [role="combobox"], .dropdown-trigger, .ant-input') || priorityItem.querySelector('.ant-form-item-control')
      await userEvent.click(trigger)
      const body = within(document.body)
      const option = await body.findByText('High', {}, { timeout: 4000 })
      await userEvent.click(option)
      await userEvent.click(submit)
      await waitFor(() => expect(args.onSubmit).toHaveBeenCalledTimes(1), { timeout: 4000 })
      await expect(args.onSubmit.mock.calls[0][0]).toMatchObject({ priorityId: 3 })
    })
  },
}

/** Editing an existing ticket: the same form, pre-filled. */
export const Prefilled = {
  ...page({
    subject: 'Outlook keeps asking for password on Finance laptops',
    description: 'Started after the MFA policy change on Monday. Affects 12 users in Finance.',
    priorityId: 3,
    statusId: 2,
    urgencyId: 3,
    impactId: 3,
    groupId: 1,
  }),
}
