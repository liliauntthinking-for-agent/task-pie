import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Funnel, Trash, PencilSimple, Spinner, Empty, ArrowClockwise } from '@phosphor-icons/react'
import { taskApi, Task, projectApi, Project } from '../api'
import { formatDate } from '../utils'
import clsx from 'clsx'

const statusOptions = [
  { value: '', label: '全部状态' },
  { value: 'pending', label: '待执行' },
  { value: 'running', label: '执行中' },
  { value: 'failed', label: '失败' },
]

function formatDuration(seconds: number): string {
  if (seconds < 60) {
    return `${seconds}秒`
  } else if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60)
    const secs = seconds % 60
    return secs > 0 ? `${minutes}分${secs}秒` : `${minutes}分钟`
  } else {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    return minutes > 0 ? `${hours}小时${minutes}分` : `${hours}小时`
  }
}

function TaskDuration({ task }: { task: Task }) {
  const [, setTick] = useState(0)
  
  useEffect(() => {
    if (task.status === 'running' && task.started_at) {
      const interval = setInterval(() => setTick(t => t + 1), 1000)
      return () => clearInterval(interval)
    }
  }, [task.status, task.started_at])
  
  const duration = useMemo(() => {
    if (!task.started_at) return null
    
    const startTime = new Date(task.started_at).getTime()
    
    if (task.status === 'running') {
      const now = Date.now()
      const seconds = Math.floor((now - startTime) / 1000)
      return formatDuration(seconds)
    }
    
    if ((task.status === 'completed' || task.status === 'failed') && task.finished_at) {
      const endTime = new Date(task.finished_at).getTime()
      const seconds = Math.floor((endTime - startTime) / 1000)
      return formatDuration(seconds)
    }
    
    return null
  }, [task.status, task.started_at, task.finished_at])
  
  if (!duration) return null
  
  return (
    <span className="text-xs text-slate-500 ml-2">
      ({duration})
    </span>
  )
}

function TaskSkeleton() {
  return (
    <tr className="animate-pulse">
      {[1, 2, 3, 4, 5, 6, 7].map(i => (
        <td key={i} className="py-4">
          <div className="h-4 bg-slate-200 rounded w-3/4" />
        </td>
      ))}
    </tr>
  )
}

function Tasks() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [projects, setProjects] = useState<Record<string, Project>>({})
  const [projectList, setProjectList] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [projectFilter, setProjectFilter] = useState('')
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [retryId, setRetryId] = useState<string | null>(null)

  useEffect(() => {
    loadData()
    const interval = setInterval(loadData, 5000)
    return () => clearInterval(interval)
  }, [statusFilter, projectFilter])

  const loadData = async () => {
    try {
      setLoading(true)
      const params: { status?: string; project_id?: string } = {}
      if (statusFilter) params.status = statusFilter
      if (projectFilter) params.project_id = projectFilter
      
      const [tasksRes, projectsRes] = await Promise.all([
        taskApi.list(Object.keys(params).length > 0 ? params : undefined),
        projectApi.list()
      ])
      const sortedTasks = tasksRes.data
        .filter(t => t.status !== 'completed')
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      setTasks(sortedTasks)
      const projectMap: Record<string, Project> = {}
      projectsRes.data.forEach(p => { projectMap[p.id] = p })
      setProjects(projectMap)
      setProjectList(projectsRes.data)
    } catch (err) {
      console.error('Failed to load tasks:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除此任务吗？')) return
    setDeleteId(id)
    try {
      await taskApi.delete(id)
      loadData()
    } catch (err) {
      console.error('Failed to delete task:', err)
    } finally {
      setDeleteId(null)
    }
  }

  const handleRetry = async (id: string) => {
    setRetryId(id)
    try {
      await taskApi.update(id, { status: 'pending' })
      loadData()
    } catch (err) {
      console.error('Failed to retry task:', err)
    } finally {
      setRetryId(null)
    }
  }

  const getStatusLabel = (status: string) => {
    const map: Record<string, string> = {
      pending: '待执行',
      running: '执行中',
      completed: '已完成',
      failed: '失败',
    }
    return map[status] || status
  }

  const getAgentLabel = (agent: string) => {
    const map: Record<string, string> = {
      claude_code: 'Claude Code',
      opencode: 'OpenCode',
    }
    return map[agent] || agent
  }

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">任务管理</h1>
            <p className="text-slate-500 mt-1">管理和调度 Agent 执行任务</p>
          </div>
          <Link
            to="/tasks/new"
            className="btn btn-primary gap-2"
          >
            <Plus size={18} weight="bold" />
            新建任务
          </Link>
        </div>

        <div className="card p-0 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-6">
            <div className="flex items-center gap-2">
              <Funnel size={18} className="text-slate-400" />
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="text-sm bg-transparent border-none focus:outline-none text-slate-600 cursor-pointer"
              >
                {statusOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-400">项目:</span>
              <select
                value={projectFilter}
                onChange={e => setProjectFilter(e.target.value)}
                className="text-sm bg-transparent border-none focus:outline-none text-slate-600 cursor-pointer"
              >
                <option value="">全部项目</option>
                {projectList.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="text-left py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">任务名称</th>
                  <th className="text-left py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">项目</th>
                  <th className="text-left py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">优先级</th>
                  <th className="text-left py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">状态</th>
                  <th className="text-left py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">Agent</th>
                  <th className="text-left py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">创建时间</th>
                  <th className="text-right py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <AnimatePresence mode="wait">
                  {loading ? (
                    <>
                      <TaskSkeleton />
                      <TaskSkeleton />
                      <TaskSkeleton />
                    </>
                  ) : tasks.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-16">
                        <div className="flex flex-col items-center justify-center text-slate-400">
                          <Empty size={48} weight="thin" />
                          <p className="mt-3 text-sm">暂无任务</p>
                          <Link
                            to="/tasks/new"
                            className="mt-4 text-sm text-brand-600 hover:text-brand-700 font-medium"
                          >
                            创建第一个任务
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    tasks.map((task, index) => (
                      <motion.tr
                        key={task.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ delay: index * 0.05 }}
                        className="hover:bg-slate-50/50 transition-colors"
                      >
                        <td className="py-4 px-6">
                          <div className="font-medium text-slate-900">{task.name}</div>
                        </td>
                        <td className="py-4 px-6">
                          <span className="text-sm text-slate-900">
                            {projects[task.project_id]?.name || task.project_id}
                          </span>
                        </td>
                        <td className="py-4 px-6">
                          <span className={clsx(
                            'inline-flex items-center justify-center w-8 h-8 rounded-lg text-sm font-medium',
                            task.priority >= 10 ? 'bg-red-100 text-red-700' :
                            task.priority >= 5 ? 'bg-amber-100 text-amber-700' :
                            'bg-slate-100 text-slate-600'
                          )}>
                            {task.priority}
                          </span>
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center">
                            <span className={clsx('status-badge', `status-${task.status}`)}>
                              {task.status === 'running' && <Spinner size={12} className="animate-spin mr-1" />}
                              {getStatusLabel(task.status)}
                            </span>
                            <TaskDuration task={task} />
                          </div>
                        </td>
                        <td className="py-4 px-6 text-sm text-slate-600">
                          {getAgentLabel(task.agent_type)}
                        </td>
                        <td className="py-4 px-6 text-sm text-slate-500">
                          {formatDate(task.created_at)}
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center justify-end gap-2">
                            {task.status === 'failed' && (
                              <button
                                onClick={() => handleRetry(task.id)}
                                disabled={retryId === task.id}
                                className="p-2 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-colors disabled:opacity-50"
                                title="重试任务"
                              >
                                {retryId === task.id ? (
                                  <Spinner size={16} className="animate-spin" />
                                ) : (
                                  <ArrowClockwise size={16} />
                                )}
                              </button>
                            )}
                            <Link
                              to={`/tasks/${task.id}/edit`}
                              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                            >
                              <PencilSimple size={16} />
                            </Link>
                            <button
                              onClick={() => handleDelete(task.id)}
                              disabled={deleteId === task.id}
                              className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                            >
                              {deleteId === task.id ? (
                                <Spinner size={16} className="animate-spin" />
                              ) : (
                                <Trash size={16} />
                              )}
                            </button>
                          </div>
                        </td>
                      </motion.tr>
                    ))
                  )}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Tasks