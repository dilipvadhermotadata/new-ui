import { ref, onMounted } from 'vue'
import { expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoNoData from '@components/_base-no-data.vue'
import FlotoContentLoader from '@components/_base-content-loader.vue'
import FlotoLoadError from '@components/_base-loading-error.vue'
import '../foundations/foundations.css'

/**
 * Every data region has four states: loading, loaded, empty and error.
 * `FlotoContentLoader` handles loading (with a skeleton matching the final
 * layout), `FlotoNoData` the empty state and `FlotoLoadError` failures.
 */
export default {
  title: 'Patterns/Empty, Loading & Error States',
  component: FlotoContentLoader,
  tags: ['!autodocs'],
  parameters: { layout: 'padded', controls: { disable: true } },
}

const TICKETS = [
  ['INC-1042', 'VPN disconnects every hour since client 4.2', 'High', 'In Progress', 'Kenji Tanaka'],
  ['INC-1039', 'Outlook asks for password repeatedly', 'Medium', 'Open', 'Sofia Rossi'],
  ['SR-2210', 'New joiner laptop — Finance', 'Low', 'Pending', 'Daniel Brooks'],
  ['INC-1035', 'Printer on 3rd floor offline', 'Medium', 'Open', 'Fatima Al-Sayed'],
]

/** The full lifecycle of a list: switch the simulated response, then Reload. */
export const Lifecycle = {
  name: 'Lifecycle (interactive)',
  render: () => ({
    components: { FlotoContentLoader, FlotoNoData, FlotoLoadError },
    setup() {
      const scenario = ref('success')
      const loading = ref(true)
      const error = ref(null)
      const rows = ref([])
      const load = () => {
        loading.value = true
        error.value = null
        setTimeout(() => {
          if (scenario.value === 'error') error.value = 'Could not load requests. The server did not respond.'
          rows.value = scenario.value === 'success' ? TICKETS : []
          loading.value = false
        }, 900)
      }
      onMounted(load)
      const pick = (s) => {
        scenario.value = s
        load()
      }
      return { scenario, loading, error, rows, load, pick }
    },
    template: `
      <div>
        <div class="fd-toolbar">
          <span class="fd-caption">Simulated response:</span>
          <MButton v-for="s in ['success','empty','error']" :key="s" size="small" :variant="scenario === s ? 'primary' : 'default'" :data-testid="'scenario-' + s" @click="pick(s)">{{ s }}</MButton>
          <MButton size="small" variant="text" @click="load"><MIcon name="sync" class="me-1" />Reload</MButton>
        </div>
        <div class="fd-card" style="padding:0;min-height:260px;display:flex;flex-direction:column">
          <FlotoContentLoader :loading="loading" skeleton="list" class="flex-1">
            <FlotoLoadError v-if="error" :message="error">
              <MButton class="mt-3" variant="default" data-testid="retry" @click="load"><MIcon name="sync" class="me-1" />Try again</MButton>
            </FlotoLoadError>
            <FlotoNoData v-else-if="!rows.length">
              <template #message>No requests match your filters</template>
              <template #action>
                <div class="flex justify-center gap-2 mt-3">
                  <MButton variant="default" size="small">Clear filters</MButton>
                  <MButton size="small"><MIcon name="plus" class="me-1" />Create Request</MButton>
                </div>
              </template>
            </FlotoNoData>
            <table v-else class="fd-table" data-testid="rows">
              <thead><tr><th>ID</th><th>Subject</th><th>Priority</th><th>Status</th><th>Assignee</th></tr></thead>
              <tbody><tr v-for="r in rows" :key="r[0]"><td class="text-page-link">{{ r[0] }}</td><td>{{ r[1] }}</td><td>{{ r[2] }}</td><td>{{ r[3] }}</td><td>{{ r[4] }}</td></tr></tbody>
            </table>
          </FlotoContentLoader>
        </div>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await waitFor(() => expect(canvas.getByTestId('rows')).toBeVisible(), { timeout: 4000 })
    await userEvent.click(canvas.getByTestId('scenario-error'))
    await waitFor(() => expect(canvas.getByText(/server did not respond/)).toBeVisible(), { timeout: 4000 })
    await userEvent.click(canvas.getByTestId('scenario-empty'))
    await waitFor(() => expect(canvas.getByText('No requests match your filters')).toBeVisible(), { timeout: 4000 })
    await userEvent.click(canvas.getByTestId('scenario-success'))
    await waitFor(() => expect(canvas.getAllByText('INC-1042').length).toBe(1), { timeout: 4000 })
  },
}

/** `FlotoNoData` variants. */
export const EmptyStates = {
  name: 'Empty states',
  tags: ['!dev'],
  render: () => ({
    components: { FlotoNoData },
    template: `
      <div class="fd-grid" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px">
        <div class="fd-card" style="min-height:150px;display:flex;flex-direction:column">
          <div class="fd-caption">Default</div>
          <FlotoNoData />
        </div>
        <div class="fd-card" style="min-height:150px;display:flex;flex-direction:column">
          <div class="fd-caption">Custom message + action</div>
          <FlotoNoData>
            <template #message>No tasks on this request yet</template>
            <template #action><div class="flex justify-center mt-3"><MButton size="small" variant="default"><MIcon name="plus" class="me-1" />Add Task</MButton></div></template>
          </FlotoNoData>
        </div>
        <div class="fd-card" style="min-height:150px;display:flex;flex-direction:column">
          <div class="fd-caption">size="small" — panels, widgets</div>
          <FlotoNoData size="small"><template #message>No linked assets</template></FlotoNoData>
        </div>
        <div class="fd-card" style="min-height:150px;display:flex;flex-direction:column">
          <div class="fd-caption">type="image" — illustration (MNoData)</div>
          <FlotoNoData type="image">No attachments</FlotoNoData>
        </div>
      </div>`,
  }),
}

const SKELETONS = ['table', 'list', 'form', 'card', 'detail']

/** `FlotoContentLoader` skeletons. Pick the one that matches the final layout. */
export const Skeletons = {
  tags: ['!dev'],
  render: () => ({
    components: { FlotoContentLoader },
    setup() {
      const kind = ref('table')
      return { kind, kinds: SKELETONS }
    },
    template: `
      <div>
        <div class="fd-toolbar">
          <span class="fd-caption">skeleton=</span>
          <MButton v-for="k in kinds" :key="k" size="small" :variant="kind === k ? 'primary' : 'default'" @click="kind = k">"{{ k }}"</MButton>
        </div>
        <div class="fd-card" style="padding:0;height:380px;overflow:hidden;display:flex;flex-direction:column">
          <FlotoContentLoader :key="kind" loading :skeleton="kind" />
        </div>
      </div>`,
  }),
}

/** `FlotoLoadError` variants. */
export const ErrorStates = {
  name: 'Error states',
  tags: ['!dev'],
  render: () => ({
    components: { FlotoLoadError },
    template: `
      <div class="fd-grid" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px">
        <div class="fd-card" style="min-height:170px;display:flex;flex-direction:column">
          <div class="fd-caption">Default + retry</div>
          <FlotoLoadError size="small"><MButton class="mt-3" size="small" variant="default"><MIcon name="sync" class="me-1" />Try again</MButton></FlotoLoadError>
        </div>
        <div class="fd-card" style="min-height:170px;display:flex;flex-direction:column">
          <div class="fd-caption">Custom message</div>
          <FlotoLoadError size="small" message="Could not load the CMDB relationships" />
        </div>
        <div class="fd-card" style="min-height:170px;display:flex;flex-direction:column">
          <div class="fd-caption">authorization-error (no retry slot)</div>
          <FlotoLoadError size="small" authorization-error />
        </div>
      </div>`,
  }),
}
