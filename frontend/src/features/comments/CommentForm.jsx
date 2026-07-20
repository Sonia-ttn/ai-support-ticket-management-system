import { useState } from 'react';

// ---------------------------------------------------------------------------
// CommentForm — add a comment to a ticket (Requirements R6.5, R6.6)
// ---------------------------------------------------------------------------
// A presentational, props-driven form for posting a new comment. It is
// decoupled from Redux: the parent page passes an `onSubmit(message)` callback
// (which typically dispatches `addComment`). Client-side validation is a UX aid
// only — the submit is disabled while the message is empty/whitespace (R6.5).
//
// When `disabled` is true (e.g. the ticket is Closed, R6.6) the whole form is
// disabled: the textarea and submit button are inert and a short note explains
// why. The backend remains authoritative and rejects comments on closed
// tickets regardless.
//
// The input is cleared after a successful submit.
//
// Props:
//   onSubmit(message: string): void  — called with the trimmed message.
//   disabled?: boolean               — disable the entire form (e.g. Closed).
// ---------------------------------------------------------------------------

/**
 * @param {object} props
 * @param {(message: string) => void} props.onSubmit - Called with the trimmed
 *   message when a valid comment is submitted.
 * @param {boolean} [props.disabled] - When true, the form is disabled entirely.
 */
export default function CommentForm({ onSubmit, disabled = false }) {
  const [message, setMessage] = useState('');
  // Tracks whether a submit is currently in flight so we can disable the
  // control and prevent duplicate submissions (BUG 2).
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEmpty = message.trim().length === 0;
  const canSubmit = !disabled && !isEmpty && !isSubmitting;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!canSubmit) return;
    const trimmed = message.trim();
    setIsSubmitting(true);
    try {
      // onSubmit may return a promise (the parent dispatches an async thunk);
      // await it so the button stays disabled until the request settles.
      await onSubmit(trimmed);
      // Clear the input only after a successful submit.
      setMessage('');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form className="comment-form" onSubmit={handleSubmit} noValidate>
      {disabled ? (
        <p className="comment-form__note" role="note">
          Ticket is closed
        </p>
      ) : null}

      <div className="comment-form__field">
        <label htmlFor="comment-message">Add a comment</label>
        <textarea
          id="comment-message"
          name="message"
          value={message}
          disabled={disabled || isSubmitting}
          onChange={(e) => setMessage(e.target.value)}
        />
      </div>

      <button type="submit" disabled={!canSubmit}>
        {isSubmitting ? 'Posting…' : 'Add comment'}
      </button>
    </form>
  );
}
