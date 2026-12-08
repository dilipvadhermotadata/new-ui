import { expect, within, waitFor } from 'storybook/test'
import FlotoLicenseChecker from '@components/_base-license-checker.vue'
import { withLicense, ACTIVE_LICENSE, licenseCodeResponse, ensureBaseComponentMessages } from '@sb/fixtures/base-components.js'
import { autoVariants } from '../../_shared/AutoVariants'

ensureBaseComponentMessages()

const licenseRoute = (opts) => ({ method: 'get', url: /\/tenant\/licenseCode/, response: licenseCodeResponse(opts) })

/**
 * Gate around the whole app layout (technician and support portal). On mount it
 * fetches the tenant license (`GET /tenant/licenseCode`); while the license or
 * trial is valid it renders its slot, otherwise it replaces the app with a
 * "license expired — contact sales" message. It keeps watching the license store
 * every 60 s.
 *
 * Layout-level only: never wrap individual pages with it.
 */
const meta = {
  title: 'App Components/Feedback & Loading/License Checker',
  component: FlotoLicenseChecker,
  // restores the shared license store after each story
  decorators: [withLicense(ACTIVE_LICENSE)],
  argTypes: {
    default: { control: false, description: 'App content shown while the license is valid.', table: { category: 'Slots' } },
    'support-portal-layout-class': { control: 'text', description: 'Attr: class added to the content wrapper (support portal).' },
  },
  render: () => ({
    components: { FlotoLicenseChecker },
    template: `
      <div class="sb-frame flex flex-col" style="width:720px; min-height:240px">
        <FlotoLicenseChecker>
          <div class="p-4" data-testid="app-content">
            <h4>Service Desk Overview</h4>
            <p class="text-neutral-light">14 open incidents · 3 breaching SLA · 2 pending approvals</p>
          </div>
        </FlotoLicenseChecker>
      </div>`,
  }),
}
export default meta

/** Active subscription: the app content renders. */
export const ValidLicense = {
  parameters: { mockApi: [licenseRoute({ expiresInDays: 200 })] },
  play: async ({ canvasElement }) => {
    await waitFor(async () => expect(await within(canvasElement).findByTestId('app-content')).toBeVisible())
  },
}

/** Subscription expiry date passed: the app is replaced by the contact-sales notice. */
export const LicenseExpired = {
  parameters: { mockApi: [licenseRoute({ expiresInDays: -3 })] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(await canvas.findByText('sales@motadata.com')).toBeInTheDocument()
    await expect(canvas.queryByTestId('app-content')).toBeNull()
  },
}

/** Trial ended: same notice, worded for the trial. */
export const TrialExpired = {
  parameters: { mockApi: [licenseRoute({ trial: true, expiresInDays: -1 })] },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoLicenseChecker', {
  // A layout wrapper with no visual props: one sample, with a valid license.
  auto: false,
  parameters: { mockApi: [licenseRoute()] },
})
