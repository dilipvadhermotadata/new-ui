# Expression Builder — Test Plan

The advanced-workflow expression builder: the CodeMirror editor, the checks that run in the
browser, the server validate call, and the Save / Test gates around them.

Source lives in `src/components/workflow/nodes/expression-builder/`. The server side of the
same feature (`ExpressionValidator`, `SpELFunctionRegistry`, `WorkflowSupportController`) is
tested in `motadata-itsm-server`; see the bottom of this file.

## Test files

| Test file                               | Type             | Tests   | Source                                                                                  |
| --------------------------------------- | ---------------- | ------- | --------------------------------------------------------------------------------------- |
| `ExpressionTokenInput.test.js`          | Unit + Component | 49      | `expression-language.js`, `expression-editor-extensions.js`, `ExpressionTokenInput.vue` |
| `expression-language.test.js`           | Unit             | 27      | `expression-language.js` (tokens, slots, SpEL syntax, function and reference checks)    |
| `expression-editor-extensions.test.js`  | Unit             | 9       | `expression-editor-extensions.js` (Enter, Tab, chips, inserts)                          |
| `expression-problem-text.test.js`       | Unit             | 13      | `expression-problem-text.js`                                                            |
| `ExpressionProvider.test.js`            | Component        | 76      | `ExpressionProvider.vue`                                                                |
| `ExpressionProvider.validation.test.js` | Component        | 18      | `ExpressionProvider.vue` (validate + test flow)                                         |
| `expressionBuilder.test.js`             | Component        | 30      | `expressionBuilder.vue`                                                                 |
| `ExpressionInputArea.test.js`           | Component        | 13      | `ExpressionInputArea.vue`                                                               |
| `FunctionsAndOperatorsPanel.test.js`    | Component        | 20      | `FunctionsAndOperatorsPanel.vue`                                                        |
| **Total**                               |                  | **255** |                                                                                         |

`validateExpressionApi` is covered in `src/modules/advanced-workflow/__tests__/advanced-workflow-api.test.js`.

## What the tests hold in place

**The language and the editor** (`ExpressionTokenInput.test.js`) — references render as chips
while the document keeps the saved syntax; function names show without the backend `#` and
delete as one unit, but never inside a quoted string; a half-typed `#name` stays plain text
until a known call is opened; parameters are empty slots with placeholders, walked with
Tab / Shift-Tab; the caret opens at the end; a function or reference inserted with the caret
in a filled argument replaces it, an operator does not; removing a chip leaves the caret in
its slot; copy yields the saved syntax and paste clears every reference; one line only; undo.

**The checks** — syntax is judged by a SpEL parser (`@agentix-e/spel-ts`): single-quoted
strings, doubled-quote escapes and `and` / `or` / `not` are accepted; unclosed and extra
brackets, unclosed quote and other parse errors are reported at the parser's position, which
stays on the editor text when references stand before it. On top: unknown function with a
suggestion, wrong parameter count (optional parameters respected), dangling reference. In the
editor a problem shows only as the red border and `aria-invalid` — no underline, tooltip or
message under it.

**The wording** (`expression-problem-text.test.js`) — every problem code maps to its locale
key, the suggestion variant is chosen only when there is a near match, the parameter count
pluralises, type names are translated, and an unknown code gets the generic sentence rather
than leaking the code to the user.

**The gates** — Save checks once and is refused when the expression is blank or has a
problem, and nothing reaches the workflow payload in that case; a check that cannot run lets
Save through; a Cancel while waiting wins; the reason is shown in a toast
(`expressionBuilder.test.js`). Test validates first, does not run an invalid expression, and
puts the reason in the test result (`ExpressionProvider.validation.test.js`); Run is disabled
while a problem exists
(`ExpressionInputArea.test.js`).

**The server call** — sent only when asked, with the output type; when the text changed while
it was out, the new text is checked instead; a rejection blocks even when its `params` are
missing or its code is unknown; the spinner stays on until every check has answered.

## Coverage

Measured before the 2026-10-07 spel-ts change; re-run the coverage command below to refresh.

| File                              | % Stmts   | % Branch  | % Funcs   | % Lines   |
| --------------------------------- | --------- | --------- | --------- | --------- |
| `expression-language.js`          | 96.59     | 89.71     | 90.47     | 96.87     |
| `expression-editor-extensions.js` | 96.55     | 88.15     | 90.56     | 96.18     |
| `ExpressionTokenInput.vue`        | 91.17     | 72.54     | 87.50     | 94.82     |
| `ExpressionProvider.vue`          | 83.96     | 78.03     | 75.72     | 84.07     |
| `FunctionsAndOperatorsPanel.vue`  | 83.67     | 59.34     | 78.37     | 86.36     |
| `expressionBuilder.vue`           | 69.56     | 49.25     | 41.17     | 70.09     |
| `ExpressionInputArea.vue`         | 50.98     | 28.57     | 20.00     | 48.97     |
| **All files**                     | **84.47** | **73.25** | **73.01** | **84.75** |

## Commands

```bash
# every test in this folder
npx vitest run src/components/workflow/nodes/expression-builder

# one file
npx vitest run src/components/workflow/nodes/expression-builder/__tests__/ExpressionTokenInput.test.js

# coverage for this folder only
npx vitest run src/components/workflow/nodes/expression-builder --coverage.enabled \
  --coverage.reporter=text \
  --coverage.include='src/components/workflow/nodes/expression-builder/**'

# html report
npx vitest run src/components/workflow/nodes/expression-builder --coverage.enabled \
  --coverage.include='src/components/workflow/nodes/expression-builder/**' \
  && xdg-open coverage/index.html
```

## Known gaps

- `ExpressionInputArea.vue` (49% lines) — the older tests here assert only that the component
  mounts. The Run button behaviour is covered properly; the test-value rows, the result box
  and the reference picker are not.
- `expressionBuilder.vue` (70%) — the popup's Reset, Cancel and output-type paths are thinner
  than the Save path.
- Anything needing real layout is untestable here: caret placement and pill rings are
  measured in the browser, since jsdom has no layout. Those were verified by hand.
- Requiring sample values before Test, and publish-time validation, are not implemented, so
  they have no tests.

## Server side

`motadata-itsm-server`:

- `main_service_boot/src/test/java/com/flotomate/boot/expression/ExpressionValidatorTest.java`
  — 11 unit tests: valid expressions, parse error with position, unknown function, wrong
  parameter count, nested problems, `T()` / `new` / `@bean`, those words inside quotes,
  empty input, the return-type check, and positions pointing into the original text.
- `…/expression/integration/WorkflowExpressionValidateIntegrationTest.java` — 8 tests over
  `POST /workflow/expression/validate`.

```bash
# unit
mvn -q -pl main_service/main_service_boot -am -Dtest=ExpressionValidatorTest \
  -Dsurefire.failIfNoSpecifiedTests=false test

# integration (needs the harness database)
dev-env/run-integration-tests.sh -Dtest=WorkflowExpressionValidateIntegrationTest
```
