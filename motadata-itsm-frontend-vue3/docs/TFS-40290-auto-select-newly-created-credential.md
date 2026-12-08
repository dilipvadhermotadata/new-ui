# TFS-40290 — Auto-Select Newly Created Credential

## Summary

Improves Discovery workflows by **auto-selecting newly created credentials** across all scan types and flows. After a user creates a credential via the **Create Credentials** drawer, the credential is immediately selected in the credential dropdown of the underlying Discovery form — no manual search or selection is required.

## Existing Behavior

- Newly created credentials are not auto-selected.
- Users must manually open the dropdown, search, and select the newly created credential.
- Affects multiple Discovery scan flows in both **Create** and **Edit** modes.

## Enhancement

When a credential is created via the **Create Credentials** drawer:

- It is **automatically selected** in the credential dropdown of the parent scan form.
- The selection is applied **immediately** after the drawer closes.
- The dropdown options are **refreshed** to include the new credential.
- For **single-select** pickers, the new credential **replaces** any previously selected credential.
- For **multi-select** pickers, the new credential is **appended** to the existing selection so prior choices are preserved.

## Scope

Applicable across all Discovery scan flows (Create & Edit):

| Flow                      | Form                          | Picker Mode  | Bound Field      |
| ------------------------- | ----------------------------- | ------------ | ---------------- |
| Network Scan              | `network-scan-form.vue`       | Multi-select | `credentialIds`  |
| Public Cloud Network      | `cloud-network-form.vue`      | Multi-select | `credentialIds`  |
| Private Cloud Network     | `cloud-network-form.vue`      | Multi-select | `credentialIds`  |
| ChromeOS Scan             | `chrome-os-scan-form.vue`     | Single-select| `credentialId`   |
| Agent-based Network Scan  | `agent-network-scan-form.vue` | Multi-select | `credentialIds`  |

> Public Cloud and Private Cloud share the same form component (`cloud-network-form.vue`) driven by the `type` prop.

## Implementation

### 1. `src/components/item-creation-forms/credential-drawer.vue`

The shared **Create Credentials** drawer now forwards the newly created credential as the payload of its existing `refresh` event. The drawer-side change is non-breaking — consumers that ignored the payload continue to work.

```js
// Before
return createCredentialsApi(formData.value).then(() => {
  isDrawerOpen.value = false
  emit('refresh')
})

// After
return createCredentialsApi(formData.value).then((createdCredential) => {
  isDrawerOpen.value = false
  emit('refresh', createdCredential)
})
```

### 2. Discovery scan forms

Each scan form replaces the inline `@refresh` increment with a named handler that:

1. Bumps `credentialRenderCount` to force the picker to refetch options (existing behavior, preserved).
2. Reads the new credential id from the payload and updates the bound model.

#### Multi-select forms (`network-scan-form.vue`, `cloud-network-form.vue`, `agent-network-scan-form.vue`)

```js
const handleCredentialCreated = (newCredential) => {
  credentialRenderCount.value = credentialRenderCount.value + 1
  if (!newCredential || !newCredential.id) return
  const existing = Array.isArray(props.formData.credentialIds)
    ? props.formData.credentialIds
    : []
  if (!existing.includes(newCredential.id)) {
    props.formData.credentialIds = [...existing, newCredential.id]
  }
}
```

#### Single-select form (`chrome-os-scan-form.vue`)

```js
const handleCredentialCreated = (newCredential) => {
  credentialRenderCount.value = credentialRenderCount.value + 1
  if (!newCredential || !newCredential.id) return
  props.formData.credentialId = newCredential.id
}
```

#### Template change (all four forms)

```vue
<!-- Before -->
<CredentialDrawer @refresh="credentialRenderCount = credentialRenderCount + 1" />

<!-- After -->
<CredentialDrawer @refresh="handleCredentialCreated" />
```

## Files Modified

- `src/components/item-creation-forms/credential-drawer.vue`
- `src/modules/asset-management/components/discovery-component/network-scan-form.vue`
- `src/modules/asset-management/components/discovery-component/cloud-network-form.vue`
- `src/modules/asset-management/components/discovery-component/chrome-os-scan-form.vue`
- `src/modules/asset-management/components/discovery-component/agent-network-scan-form.vue`

## Behavior Matrix

| Picker Mode  | Pre-existing Selection | After Create               |
| ------------ | ---------------------- | -------------------------- |
| Single       | empty                  | new credential selected    |
| Single       | `credA`                | replaced with new credential |
| Multi        | `[]`                   | `[newId]`                  |
| Multi        | `[credA, credB]`       | `[credA, credB, newId]`    |
| Multi        | `[credA, newId]` (dup) | `[credA, newId]` (no-op)   |
| Any          | dialog cancelled       | selection unchanged        |

## Edge Cases Handled

- **Cancelled drawer**: handler is only fired on successful create; selection unchanged.
- **API failure**: `createCredentialsApi` rejects → drawer stays open, handler never fires.
- **Missing id in response**: handler guards on `newCredential?.id` and no-ops safely.
- **Duplicate id in multi-select**: handler skips the append (idempotent).
- **Undefined `credentialIds`**: defaulted to `[]` before append to avoid `undefined` spread.

## QA — Test Cases

For each of: Network Scan, Public Cloud Network, Private Cloud Network, ChromeOS Scan, Agent Network Scan — in both **Create** and **Edit** modes:

1. Open the scan form.
2. Click **Create Credentials**.
3. Fill the credential form and Save.
4. **Expected**: drawer closes; the dropdown now contains the new credential AND it is auto-selected (highlighted/checked).
5. For multi-select forms: previously selected credentials are still selected.
6. For ChromeOS: any previously selected credential is replaced by the new one.
7. Cancel-the-drawer path: open and close the drawer without saving → selection unchanged.

## Impact

- Reduces manual steps (open dropdown → search → select) to zero after credential creation.
- Consistent UX across every Discovery flow that allows in-context credential creation.
- Non-breaking for any other consumer of `CredentialDrawer`'s `refresh` event (the new payload is additive).
