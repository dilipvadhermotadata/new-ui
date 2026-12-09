/**
 * "How to see it": steps traced through the product code for one component on one screen, so a reviewer
 * can make the message appear in the running product. Key: `${component}|${route path}|${v-if condition}`.
 *
 *   status   'shows' (can be seen by following the steps) | 'never' (the code never makes it appear)
 *   setup    one-time settings needed first (optional); {base} is replaced by the product address
 *   steps    what to do, in order
 *   message  the text the user sees (real product string, or where it comes from)
 *   source   file:line in motadata-itsm-frontend-vue3/src, so a developer can check it
 *
 * Only add a guide after reading the code path end to end. Screens without one show their full link only.
 */
const MFA_SETUP =
  'As an admin, open {base}/admin/organization/security → tab "User Security" → turn on "Enable two-factor authentication" → Authentication type: "Authenticator App" → apply it to the user you test with → Save. Have an authenticator app (Google or Microsoft Authenticator) on a phone.'
const MFA_LOGIN =
  'Sign out. Open {base}/login and sign in with that user. The first time you are sent to the enroll page: scan the QR code with the app and enter its code. From then on, signing in takes you to {base}/login/multi-factor-authentication.'

export const GUIDES = {
  'MAlert|/login/multi-factor-authentication|authError': {
    status: 'shows',
    setup: MFA_SETUP,
    steps: [MFA_LOGIN, 'On that page, type a wrong 6-digit code and click "Verify".'],
    message: 'Invalid Credentials, Please try again.',
    source: 'modules/auth/views/two-factor-auth-login/system-multi-factor-auth-login.vue:19 (set at :183 and :226); sign-in sends you here at views/login/system-login.vue:442',
  },
  'MAlert|/login/multi-factor-authentication-recovery|authError': {
    status: 'shows',
    setup: MFA_SETUP,
    steps: [MFA_LOGIN, 'Under "Having problem?" click "Use a Recovery Code".', 'Type a wrong recovery code and click "Verify".'],
    message: 'Invalid Credentials, Please try again.',
    source: 'modules/auth/views/multi-factor-auth-recovery.vue:20 (set at :148 and :184)',
  },
  'MAlert|/login/multi-factor-authentication-reset|(!enabledResendOtp && route.query.message) || resendMessage': {
    status: 'shows',
    setup: MFA_SETUP,
    steps: [MFA_LOGIN, 'Under "Having problem?" click "Reset Two-factor Authentication". The server emails a code and opens the reset page with its message (green).', 'Optional: click "Resend" on the reset page to see the message again.'],
    message: 'Text sent by the server (response.userMessage), for example that a code was emailed.',
    source: 'modules/auth/views/multi-factor-auth-reset.vue:35 (message from system-multi-factor-auth-login.vue:257; resend at multi-factor-auth-reset.vue:192)',
  },
  'MAlert|/login/multi-factor-authentication-reset|authError': {
    status: 'never',
    steps: ['This red alert cannot appear: the line that sets authError is commented out.'],
    message: '—',
    source: 'modules/auth/views/multi-factor-auth-reset.vue:25 (setter commented out at :175)',
  },
  'MAlert|/login/multi-factor-authentication-enroll|authError': {
    status: 'never',
    steps: ['This red alert cannot appear: authError is created but nothing ever sets it, so a wrong code on the enroll page shows no alert.'],
    message: 'Invalid Credentials, Please try again. (never shown)',
    source: 'modules/auth/views/multi-factor-auth-enroll.vue:18 (declared at :263, never set)',
  },
  'MAlert|/login/multi-factor-authentication-enroll|route.query.message || resendMessage': {
    status: 'never',
    steps: ['This green alert cannot appear: no page sends a message to the enroll page, and resendMessage is never set.'],
    message: '—',
    source: 'modules/auth/views/multi-factor-auth-enroll.vue:21 (resendMessage declared at :265, never set; sign-in opens it without a message at views/login/system-login.vue:451)',
  },
  'MAlert|/register-tenant|registerError': {
    status: 'shows',
    steps: ['Open {base}/register-tenant directly (no link in the product leads here).', 'Fill in the form and click the register button.', 'The alert shows when the server rejects the registration (for example an email or company that is already registered).'],
    message: 'Failed to register; please try again.',
    source: 'modules/auth/views/register-tenant.vue:8 (set at :171)',
  },
  'MAlert|/admin/knowledge|bulkUpdateErrors?.length': {
    status: 'shows',
    steps: ['Open {base}/admin/knowledge.', 'Select one or more folders or collections with their checkboxes; the bulk action bar appears.', 'Run a bulk action (for example delete). The alert shows only if the server reports that some items failed; when all succeed, nothing appears.'],
    message: '{count} {resource} bulk operation failed because of error.',
    source: 'modules/ai-management/views/knowledge/knowledge.vue:68 (filled by components/bulk-actions.vue:111)',
  },
}

export const guideFor = (comp, path, when) => GUIDES[`${comp}|${path}|${when || ''}`]
