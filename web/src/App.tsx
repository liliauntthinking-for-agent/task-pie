import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom'
import Tasks from './pages/Tasks'
import Clients from './pages/Clients'
import History from './pages/History'
import TaskEdit from './pages/TaskEdit'

function App() {
  return (
    <BrowserRouter>
      <div className="app">
        <aside className="sidebar">
          <h1>🥧 Task-Pie</h1>
          <nav>
            <NavLink to="/" end className={({ isActive }) => isActive ? 'active' : ''}>
              Tasks
            </NavLink>
            <NavLink to="/clients" className={({ isActive }) => isActive ? 'active' : ''}>
              Clients
            </NavLink>
            <NavLink to="/history" className={({ isActive }) => isActive ? 'active' : ''}>
              History
            </NavLink>
          </nav>
        </aside>
        <main className="main">
          <Routes>
            <Route path="/" element={<Tasks />} />
            <Route path="/tasks/new" element={<TaskEdit />} />
            <Route path="/tasks/:id/edit" element={<TaskEdit />} />
            <Route path="/clients" element={<Clients />} />
            <Route path="/history" element={<History />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}

export default App