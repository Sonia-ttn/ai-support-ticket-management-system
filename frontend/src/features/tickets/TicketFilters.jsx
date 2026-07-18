import React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
  setStatusFilter,
  setPriorityFilter,
  setSearchTerm,
  clearFilters,
  selectStatusFilter,
  selectPriorityFilter,
  selectSearchTerm,
} from '../ui/uiSlice';

// ---------------------------------------------------------------------------
// TicketFilters — status/priority dropdowns + keyword search (R2.3, R2.4)
// ---------------------------------------------------------------------------
// Reads the current filter/search values from `uiSlice` via selectors and
// writes changes back through the corresponding `uiSlice` actions. The list
// page watches these values (via selectFilters) and re-dispatches fetchTickets.
//
// An empty value ('') represents "no filter" and is what clearFilters resets
// each control to.
// ---------------------------------------------------------------------------

// Ticket status enum (design.md: Open, In_Progress, Resolved, Closed, Cancelled).
const STATUS_OPTIONS = [
  { value: 'Open', label: 'Open' },
  { value: 'In_Progress', label: 'In Progress' },
  { value: 'Resolved', label: 'Resolved' },
  { value: 'Closed', label: 'Closed' },
  { value: 'Cancelled', label: 'Cancelled' },
];

// Ticket priority enum (design.md: Low, Medium, High, Critical).
const PRIORITY_OPTIONS = [
  { value: 'Low', label: 'Low' },
  { value: 'Medium', label: 'Medium' },
  { value: 'High', label: 'High' },
  { value: 'Critical', label: 'Critical' },
];

export default function TicketFilters() {
  const dispatch = useDispatch();
  const statusFilter = useSelector(selectStatusFilter);
  const priorityFilter = useSelector(selectPriorityFilter);
  const searchTerm = useSelector(selectSearchTerm);

  return (
    <div className="ticket-filters">
      <label className="ticket-filters__field">
        <span>Status</span>
        <select
          value={statusFilter}
          onChange={(e) => dispatch(setStatusFilter(e.target.value))}
        >
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>

      <label className="ticket-filters__field">
        <span>Priority</span>
        <select
          value={priorityFilter}
          onChange={(e) => dispatch(setPriorityFilter(e.target.value))}
        >
          <option value="">All priorities</option>
          {PRIORITY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>

      <label className="ticket-filters__field">
        <span>Search</span>
        <input
          type="text"
          value={searchTerm}
          placeholder="Search title or description"
          onChange={(e) => dispatch(setSearchTerm(e.target.value))}
        />
      </label>

      <button
        type="button"
        className="ticket-filters__clear"
        onClick={() => dispatch(clearFilters())}
      >
        Clear
      </button>
    </div>
  );
}
