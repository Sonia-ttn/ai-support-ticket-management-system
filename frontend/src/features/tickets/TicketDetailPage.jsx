import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useParams } from 'react-router-dom';

import TicketDetail from './TicketDetail.jsx';
import TicketForm from './TicketForm.jsx';
import AssigneeSelect from './AssigneeSelect.jsx';
import StatusTransitionControl from './StatusTransitionControl.jsx';
import CommentList from '../comments/CommentList.jsx';
import CommentForm from '../comments/CommentForm.jsx';
import {
  fetchTicketById,
  updateTicket,
  assignTicket,
  transitionStatus,
  selectCurrentTicket,
  selectTicketsLoading,
  selectTicketsError,
} from './ticketSlice.js';
import {
  fetchComments,
  addComment,
  selectCommentsByTicket,
  selectCommentsError,
} from '../comments/commentSlice.js';

// ---------------------------------------------------------------------------
// TicketDetailPage — view + manage a single ticket (R2.2, R3.1, R4.1, R5.1,
// R6.1, R7.1)
// ---------------------------------------------------------------------------
// Reads the :id route param, loads the ticket and its comments on mount, and
// composes the detail view, an edit form, the assignee control, the status
// transition control, and the comment thread + form.
//
// Route ids are strings; the API and comment selectors key by numeric ticket
// id, so we convert with Number(id) consistently for dispatches and reads.
//
// After a successful mutation (edit/assign/transition) we re-dispatch
// `fetchTicketById` to keep the detail in sync; after adding a comment we
// re-dispatch `fetchComments`.
// ---------------------------------------------------------------------------

export default function TicketDetailPage() {
  const dispatch = useDispatch();
  const { id } = useParams();
  const ticketId = Number(id);

  const ticket = useSelector(selectCurrentTicket);
  const loading = useSelector(selectTicketsLoading);
  const ticketError = useSelector(selectTicketsError);
  const comments = useSelector((state) => selectCommentsByTicket(state, ticketId));
  const commentsError = useSelector(selectCommentsError);

  // Presentation-only UI state for the edit flow (no business logic changes).
  //   isEditing   — whether the edit form is open
  //   isSaving    — whether an update request is currently in flight
  //   saveError   — the error from a failed save (kept local so it only shows
  //                 inside the edit form, and does not leak to other sections)
  //   editSuccess — shows the transient "Ticket updated successfully" message
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [editSuccess, setEditSuccess] = useState(false);

  // Load the ticket and its comments on mount / when the id changes.
  useEffect(() => {
    dispatch(fetchTicketById(ticketId));
    dispatch(fetchComments(ticketId));
  }, [dispatch, ticketId]);

  const isClosed = ticket?.status === 'Closed';

  const openEdit = () => {
    setSaveError(null);
    setEditSuccess(false);
    setIsEditing(true);
  };

  const cancelEdit = () => {
    setSaveError(null);
    setIsEditing(false);
  };

  const handleEdit = async (values) => {
    const { title, description, priority } = values;
    setIsSaving(true);
    setSaveError(null);
    try {
      await dispatch(
        updateTicket({ id: ticketId, changes: { title, description, priority } }),
      ).unwrap();
      // Success: refresh details, exit edit mode, and show a confirmation.
      await dispatch(fetchTicketById(ticketId));
      setIsEditing(false);
      setEditSuccess(true);
    } catch (err) {
      // Failure: keep the form open and surface a clear error inline. The
      // rejected thunk value is the standard { error: { code, message } } body.
      setSaveError(err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAssign = async (assignedTo) => {
    try {
      await dispatch(assignTicket({ id: ticketId, assignedTo })).unwrap();
      dispatch(fetchTicketById(ticketId));
    } catch {
      // Error surfaced via selectTicketsError.
    }
  };

  const handleTransition = async (status) => {
    try {
      await dispatch(transitionStatus({ id: ticketId, status })).unwrap();
      dispatch(fetchTicketById(ticketId));
    } catch {
      // Error surfaced via selectTicketsError.
    }
  };

  const handleAddComment = async (message) => {
    try {
      await dispatch(addComment({ ticketId, message })).unwrap();
      dispatch(fetchComments(ticketId));
    } catch {
      // Error surfaced via selectCommentsError.
    }
  };

  if (!ticket && loading) {
    return <p className="ticket-detail-page__loading">Loading ticket…</p>;
  }

  if (!ticket) {
    return (
      <section className="ticket-detail-page">
        {ticketError ? (
          <p role="alert" className="ticket-detail-page__error">
            {ticketError.error?.message ?? ticketError.message ?? 'Failed to load ticket.'}
          </p>
        ) : (
          <p>Ticket not found.</p>
        )}
      </section>
    );
  }

  return (
    <section className="ticket-detail-page">
      {ticketError ? (
        <p role="alert" className="ticket-detail-page__error">
          {ticketError.error?.message ?? ticketError.message}
        </p>
      ) : null}

      <TicketDetail ticket={ticket} />

      <StatusTransitionControl
        currentStatus={ticket.status}
        onTransition={handleTransition}
      />

      <div className="ticket-detail-page__assignee">
        <label htmlFor="ticket-assignee">Assignee</label>
        <AssigneeSelect
          value={ticket.assignedTo ?? null}
          onChange={handleAssign}
        />
      </div>

      {editSuccess ? (
        <p role="status" className="ticket-detail-page__success">
          Ticket updated successfully
        </p>
      ) : null}

      {!isClosed ? (
        <div className="ticket-detail-page__edit">
          <div className="ticket-detail-page__edit-header">
            <h2>Edit ticket</h2>
            {isEditing ? (
              <button
                type="button"
                className="ticket-detail-page__edit-cancel"
                onClick={cancelEdit}
                disabled={isSaving}
              >
                Cancel
              </button>
            ) : (
              <button
                type="button"
                className="ticket-detail-page__edit-toggle"
                onClick={openEdit}
              >
                Edit ticket
              </button>
            )}
          </div>

          {isEditing ? (
            <TicketForm
              initialValues={{
                title: ticket.title,
                description: ticket.description,
                priority: ticket.priority,
                assignedTo: ticket.assignedTo ?? null,
              }}
              onSubmit={handleEdit}
              submitLabel={isSaving ? 'Saving…' : 'Save'}
              disabled={isSaving}
              serverError={saveError}
            />
          ) : null}
        </div>
      ) : null}

      <div className="ticket-detail-page__comments">
        <h2>Comments</h2>
        {commentsError ? (
          <p role="alert" className="ticket-detail-page__comments-error">
            {commentsError.error?.message ?? commentsError.message}
          </p>
        ) : null}
        <CommentList comments={comments} />
        <CommentForm onSubmit={handleAddComment} disabled={isClosed} />
      </div>
    </section>
  );
}
