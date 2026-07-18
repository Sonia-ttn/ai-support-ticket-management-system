import { useEffect, useMemo, useState } from 'react';

// ---------------------------------------------------------------------------
// TicketForm — shared create/edit form (React 18, function component + hooks)
// ---------------------------------------------------------------------------
// A presentational, props-driven form used for BOTH creating and editing a
// ticket. It performs client-side validation for UX only (disable submit +
// inline messages when title/description are empty or priority is unset); the
// backend re-validates authoritatively and remains the source of truth.
//
// The component is intentionally decoupled from Redux: the parent page passes
// an `onSubmit(values)` callback (which typically dispatches a thunk) and may
// pass a `serverError` (the standard `{ error: { code, message } }` body) to
// display. Assignee handling is optional and delegated to the parent via
// render prop / props so this form does not couple to AssigneeSelect.
//
// Requirements:
//   R1.6 — reject/flag missing title
//   R1.7 — reject/flag missing description
//   R1.8 — priority must be one of {Low, Medium, High, Critical}
//   R5.2 — reject/flag empty title on edit
//   R5.3 — reject/flag invalid priority on edit
// ---------------------------------------------------------------------------

/**
 * The exact, fixed set of priority values (R1.8, R5.3). Order matters for the
 * select's option ordering.
 * @type {string[]}
 */
export const PRIORITY_OPTIONS = ['Low', 'Medium', 'High', 'Critical'];

const EMPTY_INITIAL_VALUES = Object.freeze({
  title: '',
  description: '',
  priority: '',
  assignedTo: null,
});

/**
 * Compute validation errors for the current field values. UX aid only.
 *
 * @param {{ title: string, description: string, priority: string }} values
 * @returns {{ title?: string, description?: string, priority?: string }}
 */
function computeErrors({ title, description, priority }) {
  const errors = {};
  if (!title || title.trim().length === 0) {
    errors.title = 'Title is required.';
  }
  if (!description || description.trim().length === 0) {
    errors.description = 'Description is required.';
  }
  if (!priority || !PRIORITY_OPTIONS.includes(priority)) {
    errors.priority = 'Priority is required.';
  }
  return errors;
}

/**
 * Shared create/edit ticket form.
 *
 * @param {object} props
 * @param {{ title?: string, description?: string, priority?: string, assignedTo?: number|null }} [props.initialValues]
 *        Seed values; used for the edit case. Missing fields default to empty.
 * @param {(values: { title: string, description: string, priority: string, assignedTo: number|null }) => void} props.onSubmit
 *        Called with the trimmed field values when a valid form is submitted.
 * @param {string} [props.submitLabel] Text for the submit button.
 * @param {{ error?: { code?: string, message?: string } }} [props.serverError]
 *        Standard API error body to surface (backend is authoritative).
 * @param {boolean} [props.disabled] Disable the whole form (e.g. while submitting).
 * @param {React.ReactNode} [props.assigneeControl]
 *        Optional slot for an assignee control (e.g. <AssigneeSelect/>). The
 *        parent wires assignee handling and passes the rendered control here,
 *        keeping this form decoupled from AssigneeSelect.
 */
export default function TicketForm({
  initialValues,
  onSubmit,
  submitLabel = 'Save',
  serverError,
  disabled = false,
  assigneeControl = null,
}) {
  const seed = { ...EMPTY_INITIAL_VALUES, ...(initialValues ?? {}) };

  const [title, setTitle] = useState(seed.title);
  const [description, setDescription] = useState(seed.description);
  const [priority, setPriority] = useState(seed.priority);
  // Track which fields have been touched so we don't show errors before the
  // user has interacted with a field (submitting marks everything touched).
  const [touched, setTouched] = useState({
    title: false,
    description: false,
    priority: false,
  });

  const errors = useMemo(
    () => computeErrors({ title, description, priority }),
    [title, description, priority],
  );
  const isValid = Object.keys(errors).length === 0;

  const markTouched = (field) =>
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));

  const handleSubmit = (event) => {
    event.preventDefault();
    setTouched({ title: true, description: true, priority: true });
    if (!isValid) return;
    onSubmit({
      title: title.trim(),
      description: description.trim(),
      priority,
      assignedTo: seed.assignedTo ?? null,
    });
  };

  const showError = (field) => touched[field] && errors[field];
  const serverMessage = serverError?.error?.message;

  // Show the server-error toast, then auto-dismiss it after 2.5s. The timer
  // resets whenever a new message arrives so each error shows for its full
  // duration. This affects only the message's visibility, not form behavior.
  const [serverErrorVisible, setServerErrorVisible] = useState(false);
  useEffect(() => {
    if (!serverMessage) {
      setServerErrorVisible(false);
      return undefined;
    }
    setServerErrorVisible(true);
    const timer = setTimeout(() => setServerErrorVisible(false), 2500);
    return () => clearTimeout(timer);
  }, [serverMessage]);

  return (
    <form onSubmit={handleSubmit} noValidate>
      {serverMessage && serverErrorVisible ? (
        <p role="alert" className="ticket-form__server-error">
          {serverMessage}
        </p>
      ) : null}

      <div className="ticket-form__field">
        <label htmlFor="ticket-title">Title</label>
        <input
          id="ticket-title"
          name="title"
          type="text"
          value={title}
          disabled={disabled}
          aria-invalid={Boolean(showError('title'))}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() => markTouched('title')}
        />
        {showError('title') ? (
          <p className="ticket-form__error">{errors.title}</p>
        ) : null}
      </div>

      <div className="ticket-form__field">
        <label htmlFor="ticket-description">Description</label>
        <textarea
          id="ticket-description"
          name="description"
          value={description}
          disabled={disabled}
          aria-invalid={Boolean(showError('description'))}
          onChange={(e) => setDescription(e.target.value)}
          onBlur={() => markTouched('description')}
        />
        {showError('description') ? (
          <p className="ticket-form__error">{errors.description}</p>
        ) : null}
      </div>

      <div className="ticket-form__field">
        <label htmlFor="ticket-priority">Priority</label>
        <select
          id="ticket-priority"
          name="priority"
          value={priority}
          disabled={disabled}
          aria-invalid={Boolean(showError('priority'))}
          onChange={(e) => setPriority(e.target.value)}
          onBlur={() => markTouched('priority')}
        >
          <option value="">Select priority…</option>
          {PRIORITY_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        {showError('priority') ? (
          <p className="ticket-form__error">{errors.priority}</p>
        ) : null}
      </div>

      {assigneeControl ? (
        <div className="ticket-form__field">{assigneeControl}</div>
      ) : null}

      <button type="submit" disabled={disabled || !isValid}>
        {submitLabel}
      </button>
    </form>
  );
}
