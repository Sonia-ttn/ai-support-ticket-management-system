import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchUsers,
  selectUsers,
} from '../../features/users/userSlice.js';

// ---------------------------------------------------------------------------
// AssigneeSelect — dropdown of seeded users for assignment/reassignment.
// ---------------------------------------------------------------------------
// Requirements: R3.1 (assign a ticket to one of the seeded users) and R3.4
// (reassign / unassign a ticket). Renders a native <select> whose options are
// the seeded users (labelled by `displayName`, valued by `id`) plus a leading
// "Unassigned" option that maps to `null`.
//
// The seeded users live in the `users` slice. This component is self-sufficient
// about loading them: if the list is empty on mount it dispatches `fetchUsers()`
// so the options populate without the parent having to orchestrate the fetch.
//
// Props:
//   - value    : number | null
//       The current `assignedTo` user id, or `null` when unassigned.
//   - onChange : (newAssignedToOrNull: number | null) => void
//       Called with the selected user's id, or `null` for "Unassigned".
// ---------------------------------------------------------------------------

const UNASSIGNED_VALUE = '';

function AssigneeSelect({ value, onChange }) {
  const dispatch = useDispatch();
  const users = useSelector(selectUsers);

  // Populate the options on mount if they haven't been loaded yet. Users are
  // read-only/seeded, so we only need to fetch when the list is empty.
  useEffect(() => {
    if (users.length === 0) {
      dispatch(fetchUsers());
    }
  }, [dispatch, users.length]);

  const handleChange = (event) => {
    const raw = event.target.value;
    // The "Unassigned" option carries an empty string; everything else is a
    // numeric user id serialised as a string by the DOM.
    onChange(raw === UNASSIGNED_VALUE ? null : Number(raw));
  };

  // A `null`/`undefined` value selects the "Unassigned" option.
  const selectValue = value == null ? UNASSIGNED_VALUE : String(value);

  return (
    <select value={selectValue} onChange={handleChange}>
      <option value={UNASSIGNED_VALUE}>Unassigned</option>
      {users.map((user) => (
        <option key={user.id} value={String(user.id)}>
          {user.displayName}
        </option>
      ))}
    </select>
  );
}

export default AssigneeSelect;
