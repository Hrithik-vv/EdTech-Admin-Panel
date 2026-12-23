# Component guide

Shared UI lives in shared/ui.jsx. The apps share controls and logic, with separate entry points and navigation.

| Component | Inputs | Behaviour |
|---|---|---|
| App | staff, Page | Loads the session for the current interface and exposes state, notifications, file URLs and API actions. |
| Btn | icon, kind, onClick, disabled, children | Defaults to a non-submit button. Use type="submit" for form actions. |
| Field | label, name, options, area, required | Uses labelled inputs, a text area or a select. Options may be strings or ID and label pairs. |
| Form | on, children | Passes submitted values to an async handler and suppresses repeated submissions. |
| Modal | title, close, children | Native modal dialog with Escape support. |
| Table | cols, rows, clear | Displays filtered records, a scrollable table and an optional empty-state action. |
| UploadField | kind, value, set | Uploads a cover, photo or PDF and returns an ID to the owning form. |
| Art | index, cover | Uses an uploaded cover or one of four original geometric illustrations. |
| Theme | shared app context | Changes shared tokens without losing form values. |
| ModuleEditor | m, i, patch, move | Uses stable IDs, moves positions and accepts text, a video link or a PDF. |
| FAQList | scope, cid, mid | Filters authorised questions for Help, course or lesson views. |
| Tickets | current account and route | Shows a student conversation or the staff inbox. Staff notes never enter student payloads. |

Example form

```jsx
<Form on={values => act('forgot', values)}>
  <Field label="Email address" type="email" name="email" />
  <Btn type="submit">Send reset link</Btn>
</Form>
```

## Colour tokens

In shared/style.css the light theme uses #C45318 for the primary action, #F3B781 for the accent, #F7F4EF and #FAF8F5 for canvas and cards, and #24211E for ink. The dark theme reverses the neutral surfaces and uses apricot for link emphasis. The interface uses SVG line icons, original geometric artwork, DM Sans and Newsreader. No external font server is required.
