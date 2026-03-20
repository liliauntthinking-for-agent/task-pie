import { BrowserRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom'
import { House, Users, Clock, PlusCircle, Folder } from '@phosphor-icons/react'
import Tasks from './pages/Tasks'
import Projects from './pages/Projects'
import Clients from './pages/Clients'
import History from './pages/History'
import TaskEdit from './pages/TaskEdit'

function Sidebar() {
  const location = useLocation()

  const navItems = [
    { to: '/', icon: House, label: '任务管理' },
    { to: '/projects', icon: Folder, label: '项目' },
    { to: '/clients', icon: Users, label: '客户端' },
    { to: '/history', icon: Clock, label: '执行历史' },
  ]

  return (
    <aside className="w-64 bg-white border-r border-slate-200/60 flex flex-col h-screen sticky top-0">
      <div className="p-6 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-brand-600 flex items-center justify-center shadow-lg shadow-brand-500/25">
            <span className="text-white font-bold text-lg">T</span>
          </div>
          <div>
            <h1 className="font-semibold text-slate-900">Task-Pie</h1>
            <p className="text-xs text-slate-500">Agent 任务调度系统</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`
            }
          >
            <Icon size={20} weight={location.pathname === to ? 'fill' : 'regular'} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-slate-100">
        <NavLink
          to="/tasks/new"
          className="flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-brand-600 text-white rounded-lg text-sm font-medium hover:bg-brand-700 transition-colors duration-200"
        >
          <PlusCircle size={18} weight="fill" />
          新建任务
        </NavLink>
      </div>
    </aside>
  )
}

function App() {
  return (
    <BrowserRouter>
      <div className="flex min-h-screen bg-slate-50">
        <Sidebar />
        <main className="flex-1 min-w-0">
          <Routes>
            <Route path="/" element={<Tasks />} />
            <Route path="/tasks/new" element={<TaskEdit />} />
            <Route path="/tasks/:id/edit" element={<TaskEdit />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/clients" element={<Clients />} />
            <Route path="/history" element={<History />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}

export default App