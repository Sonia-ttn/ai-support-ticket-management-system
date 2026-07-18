import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';

import TicketForm from './TicketForm.jsx';
import AssigneeSelect from './AssigneeSelect.jsx';
import { createTicket, selectTicketsError } from './ticketSlice.js';

// ---------------------------------------------------------------------------
// CreateTicketPage — form to create a new ticket (R1.1, R5.1)
// ---------------------------------------------------------------------------
// Composes <TicketForm/> (submitLabel "Create") plus an <AssigneeSelect/> in
// the form's `assigneeControl` slot so the creator can optionally assign the
// ticket. Assignee is kept in local state (null = unassigned). On submit it
// dispatches `createTicket` and, on success, navigates to the new ticket's
// detail page. Backend validation errors surface via `serverError`.
// ---------------------------------------------------------------------------

export default function CreateTicketPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const serverError = useSelector(selectTicketsError);

  // Assignee is optional at creation time; null means "Unassigned".
  const [assignedTo, setAssignedTo] = useState(null);

  const handleSubmit = async (values) => {
    try {
      const created = await dispatch(
        createTicket({ ...values, assignedTo }),
      ).unwrap();
      // On success, go to the new ticket's detail page.
      navigate(`/tickets/${created.id}`);
    } catch {
      // The rejected thunk stores the error in the slice; selectTicketsError
      // surfaces it via `serverError`. Nothing else to do here.
    }
  };

  return (
    <section className="create-ticket-page">
      <h1>Create ticket</h1>
      <TicketForm
        onSubmit={handleSubmit}
        submitLabel="Create"
        serverError={serverError}
        assigneeControl={
          <>
            <label htmlFor="ticket-assignee">Assignee</label>
            <AssigneeSelect value={assignedTo} onChange={setAssignedTo} />
          </>
        }
      />
    </section>
  );
}
