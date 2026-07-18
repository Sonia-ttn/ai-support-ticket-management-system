import { Link, Route, Routes } from 'react-router-dom';

import TicketListPage from './features/tickets/TicketListPage.jsx';
import CreateTicketPage from './features/tickets/CreateTicketPage.jsx';
import TicketDetailPage from './features/tickets/TicketDetailPage.jsx';

// ---------------------------------------------------------------------------
// App — routing shell (task 12.1)
// ---------------------------------------------------------------------------
// main.jsx already wraps <App/> in <Provider store> and a single <BrowserRouter>,
// so this component only declares the route table plus a small navigation
// header. Do NOT add a second router here.
//
// Routes (R2.1, R2.2):
//   /            -> TicketListPage
//   /tickets     -> TicketListPage
//   /tickets/new -> CreateTicketPage
//   /tickets/:id -> TicketDetailPage
// ---------------------------------------------------------------------------

export default function App() {
  return (
    <div className="app">
      <header className="app__header">
        <Link className="app__brand" to="/tickets">
          Support Ticket Management
        </Link>
      </header>

      <main className="app__main">
        <Routes>
          <Route path="/" element={<TicketListPage />} />
          <Route path="/tickets" element={<TicketListPage />} />
          <Route path="/tickets/new" element={<CreateTicketPage />} />
          <Route path="/tickets/:id" element={<TicketDetailPage />} />
        </Routes>
      </main>
    </div>
  );
}
