import { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Clock, Eye, X, CheckCircle, Warning, Empty, ArrowsOut, ArrowsIn, Copy, Check, Funnel } from '@phosphor-icons/react'
import { historyApi, ExecutionHistory, taskApi, Task, projectApi, Project, clientApi, Client } from '../api'
import { formatDateTime, formatDuration } from '../utils'
import clsx from 'clsx'

function HistorySkeleton() {
  return (
    <tr className="animate-pulse">
      {[1, 2, 3, 4, 5, 6].map(i => (
        <td key={i} className="py-4">
          <div className="h-4 bg-slate-200 rounded w-3/4" />
        </td>
      ))}
    </tr>
  )
}

function formatOutput(output: string | null): { type: 'json' | 'text'; content: string; parsed?: unknown } {
  if (!output) return { type: 'text', content: '' }
  
  try {
    const parsed = JSON.parse(output)
    return { type: 'json', content: JSON.stringify(parsed, null, 2), parsed }
  } catch {
    return { type: 'text', content: output }
  }
}

function OutputViewer({ output, error }: { output: string | null; error: string | null }) {
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [copied, setCopied] = useState(false)
  
  const formattedOutput = useMemo(() => formatOutput(output), [output])
  const formattedError = useMemo(() => formatOutput(error), [error])
  
  const handleCopy = async (text: string) => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  
  const content = (
    <div className="space-y-4">
      {formattedOutput.content && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="text-xs text-slate-500 uppercase tracking-wider">输出日志</div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleCopy(formattedOutput.content)}
                className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-700 rounded transition-colors"
                title="复制"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
              </button>
              {!isFullscreen && (
                <button
                  onClick={() => setIsFullscreen(true)}
                  className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-700 rounded transition-colors"
                  title="全屏查看"
                >
                  <ArrowsOut size={14} />
                </button>
              )}
            </div>
          </div>
          <pre className="bg-slate-900 text-slate-100 p-4 rounded-xl text-sm overflow-x-auto font-mono whitespace-pre-wrap max-h-96 overflow-y-auto scrollbar-thin">
            {formattedOutput.content}
          </pre>
        </div>
      )}
      
      {formattedError.content && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="text-xs text-red-500 uppercase tracking-wider font-medium">错误信息</div>
            <button
              onClick={() => handleCopy(formattedError.content)}
              className="p-1.5 text-red-400 hover:text-red-300 hover:bg-red-900/50 rounded transition-colors"
              title="复制"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </div>
          <pre className="bg-red-50 text-red-800 p-4 rounded-xl text-sm overflow-x-auto font-mono whitespace-pre-wrap border border-red-100 max-h-64 overflow-y-auto scrollbar-thin">
            {formattedError.content}
          </pre>
        </div>
      )}
      
      {!formattedOutput.content && !formattedError.content && (
        <div className="text-center py-8 text-slate-400">
          <Empty size={32} weight="thin" />
          <p className="mt-2 text-sm">无输出内容</p>
        </div>
      )}
    </div>
  )
  
  return (
    <>
      {content}
      
      <AnimatePresence>
        {isFullscreen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950 z-50 flex flex-col"
            onClick={() => setIsFullscreen(false)}
          >
            <div className="flex items-center justify-between p-4 border-b border-slate-800">
              <div className="text-slate-200 font-medium">输出日志 - 全屏模式</div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleCopy(formattedOutput.content || formattedError.content || '')}
                  className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
                  title="复制"
                >
                  {copied ? <Check size={18} /> : <Copy size={18} />}
                </button>
                <button
                  onClick={() => setIsFullscreen(false)}
                  className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors"
                  title="退出全屏"
                >
                  <ArrowsIn size={18} />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-6" onClick={e => e.stopPropagation()}>
              <pre className="text-slate-100 text-sm font-mono whitespace-pre-wrap">
                {formattedOutput.content || formattedError.content}
              </pre>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

function History() {
  const [history, setHistory] = useState<ExecutionHistory[]>([])
  const [tasks, setTasks] = useState<Record<string, Task>>({})
  const [projects, setProjects] = useState<Record<string, Project>>({})
  const [clients, setClients] = useState<Record<string, Client>>({})
  const [projectList, setProjectList] = useState<Project[]>([])
  const [clientList, setClientList] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedHistory, setSelectedHistory] = useState<ExecutionHistory | null>(null)
  const [statusFilter, setStatusFilter] = useState('')
  const [projectFilter, setProjectFilter] = useState('')
  const [clientFilter, setClientFilter] = useState('')

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [historyRes, tasksRes, projectsRes, clientsRes] = await Promise.all([
        historyApi.list(),
        taskApi.list(),
        projectApi.list(),
        clientApi.list()
      ])
      setHistory(historyRes.data)
      const taskMap: Record<string, Task> = {}
      tasksRes.data.forEach(t => { taskMap[t.id] = t })
      setTasks(taskMap)
      const projectMap: Record<string, Project> = {}
      projectsRes.data.forEach(p => { projectMap[p.id] = p })
      setProjects(projectMap)
      setProjectList(projectsRes.data)
      const clientMap: Record<string, Client> = {}
      clientsRes.data.forEach(c => { clientMap[c.id] = c })
      setClients(clientMap)
      setClientList(clientsRes.data)
    } catch (err) {
      console.error('Failed to load history:', err)
    } finally {
      setLoading(false)
    }
  }

  const filteredHistory = useMemo(() => {
    return history.filter(h => {
      if (statusFilter && h.status !== statusFilter) return false
      if (clientFilter && h.client_id !== clientFilter) return false
      if (projectFilter) {
        const task = tasks[h.task_id]
        if (!task || task.project_id !== projectFilter) return false
      }
      return true
    })
  }, [history, statusFilter, clientFilter, projectFilter, tasks])

  const getTaskName = (taskId: string) => {
    return tasks[taskId]?.name || taskId
  }

  const getTask = (taskId: string) => tasks[taskId]
  const getProject = (projectId: string) => projects[projectId]
  const getClient = (clientId: string) => clients[clientId]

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
            <h1 className="text-2xl font-semibold text-slate-900">执行历史</h1>
            <p className="text-slate-500 mt-1">查看任务执行记录和日志</p>
          </div>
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
                <option value="">全部状态</option>
                <option value="success">成功</option>
                <option value="failed">失败</option>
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
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-400">客户端:</span>
              <select
                value={clientFilter}
                onChange={e => setClientFilter(e.target.value)}
                className="text-sm bg-transparent border-none focus:outline-none text-slate-600 cursor-pointer"
              >
                <option value="">全部客户端</option>
                {clientList.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>
          
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="text-left py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">任务</th>
                  <th className="text-left py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">项目</th>
                  <th className="text-left py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">状态</th>
                  <th className="text-left py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">客户端</th>
                  <th className="text-left py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">开始时间</th>
                  <th className="text-left py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">耗时</th>
                  <th className="text-right py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <AnimatePresence mode="wait">
                  {loading ? (
                    <>
                      <HistorySkeleton />
                      <HistorySkeleton />
                      <HistorySkeleton />
                    </>
                  ) : filteredHistory.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-16">
                        <div className="flex flex-col items-center justify-center text-slate-400">
                          <Clock size={48} weight="thin" />
                          <p className="mt-3 text-sm">暂无执行记录</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredHistory.map((h, index) => (
                      <motion.tr
                        key={h.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ delay: index * 0.05 }}
                        className="hover:bg-slate-50/50 transition-colors"
                      >
                        <td className="py-4 px-6">
                          <div className="font-medium text-slate-900">{getTaskName(h.task_id)}</div>
                          <div className="text-xs text-slate-400 mt-0.5 font-mono">{h.task_id.slice(0, 8)}...</div>
                        </td>
                        <td className="py-4 px-6">
                          <span className="text-sm text-slate-700">
                            {(() => {
                              const task = getTask(h.task_id)
                              const project = task ? getProject(task.project_id) : null
                              return project?.name || '-'
                            })()}
                          </span>
                        </td>
                        <td className="py-4 px-6">
                          <span className={clsx(
                            'status-badge',
                            h.status === 'success' ? 'status-completed' : 'status-failed'
                          )}>
                            {h.status === 'success' ? (
                              <CheckCircle size={12} weight="fill" className="mr-1" />
                            ) : (
                              <Warning size={12} weight="fill" className="mr-1" />
                            )}
                            {h.status === 'success' ? '成功' : '失败'}
                          </span>
                        </td>
                        <td className="py-4 px-6">
                          <span className="text-sm text-slate-700">
                            {clients[h.client_id]?.name || h.client_id.slice(0, 8)}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-sm text-slate-500">
                          {formatDateTime(h.started_at)}
                        </td>
                        <td className="py-4 px-6">
                          <span className="text-sm text-slate-600 font-mono">
                            {formatDuration(h.started_at, h.finished_at)}
                          </span>
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center justify-end">
                            <button
                              onClick={() => setSelectedHistory(h)}
                              className="btn btn-ghost text-slate-600"
                            >
                              <Eye size={16} />
                              查看详情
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

        <AnimatePresence>
          {selectedHistory && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
              onClick={() => setSelectedHistory(null)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden"
                onClick={e => e.stopPropagation()}
              >
                <div className="flex items-center justify-between p-6 border-b border-slate-100">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">执行详情</h2>
                    <p className="text-sm text-slate-500 mt-0.5">{getTaskName(selectedHistory.task_id)}</p>
                  </div>
                  <button
                    onClick={() => setSelectedHistory(null)}
                    className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)] scrollbar-thin">
                  {(() => {
                    const task = getTask(selectedHistory.task_id)
                    const project = task ? getProject(task.project_id) : null
                    const client = getClient(selectedHistory.client_id)
                    
                    return (
                      <>
                        <div className="mb-6">
                          <div className="text-xs text-slate-500 uppercase tracking-wider mb-3">任务信息</div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            <div className="bg-slate-50 rounded-xl p-3">
                              <div className="text-xs text-slate-500 mb-1">状态</div>
                              <span className={clsx(
                                'status-badge',
                                selectedHistory.status === 'success' ? 'status-completed' : 'status-failed'
                              )}>
                                {selectedHistory.status === 'success' ? '成功' : '失败'}
                              </span>
                            </div>
                            <div className="bg-slate-50 rounded-xl p-3">
                              <div className="text-xs text-slate-500 mb-1">耗时</div>
                              <div className="text-sm font-medium text-slate-900 font-mono">
                                {formatDuration(selectedHistory.started_at, selectedHistory.finished_at)}
                              </div>
                            </div>
                            <div className="bg-slate-50 rounded-xl p-3">
                              <div className="text-xs text-slate-500 mb-1">开始时间</div>
                              <div className="text-sm text-slate-900">{formatDateTime(selectedHistory.started_at)}</div>
                            </div>
                            <div className="bg-slate-50 rounded-xl p-3">
                              <div className="text-xs text-slate-500 mb-1">结束时间</div>
                              <div className="text-sm text-slate-900">
                                {selectedHistory.finished_at ? formatDateTime(selectedHistory.finished_at) : '-'}
                              </div>
                            </div>
                          </div>
                        </div>

                        {task && (
                          <div className="mb-6">
                            <div className="text-xs text-slate-500 uppercase tracking-wider mb-3">任务配置</div>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                              <div className="bg-slate-50 rounded-xl p-3">
                                <div className="text-xs text-slate-500 mb-1">Agent</div>
                                <div className="text-sm text-slate-900">{getAgentLabel(task.agent_type)}</div>
                              </div>
                              <div className="bg-slate-50 rounded-xl p-3">
                                <div className="text-xs text-slate-500 mb-1">模型</div>
                                <div className="text-sm text-slate-900 font-mono">{task.model || '默认'}</div>
                              </div>
                              <div className="bg-slate-50 rounded-xl p-3">
                                <div className="text-xs text-slate-500 mb-1">超时时间</div>
                                <div className="text-sm text-slate-900">{Math.round(task.timeout / 60)}分钟</div>
                              </div>
                              <div className="bg-slate-50 rounded-xl p-3">
                                <div className="text-xs text-slate-500 mb-1">优先级</div>
                                <div className="text-sm text-slate-900">{task.priority}</div>
                              </div>
                            </div>
                          </div>
                        )}

                        {task && (
                          <div className="mb-6">
                            <div className="text-xs text-slate-500 uppercase tracking-wider mb-3">任务 Prompt</div>
                            <div className="bg-slate-50 rounded-xl p-4">
                              <pre className="text-sm text-slate-700 whitespace-pre-wrap font-mono">{task.prompt}</pre>
                            </div>
                          </div>
                        )}

                        {project && (
                          <div className="mb-6">
                            <div className="text-xs text-slate-500 uppercase tracking-wider mb-3">项目信息</div>
                            <div className="bg-slate-50 rounded-xl p-4 space-y-2">
                              <div className="flex items-center gap-2">
                                <span className="text-xs text-slate-500 w-16">名称:</span>
                                <span className="text-sm text-slate-900">{project.name}</span>
                              </div>
                              {project.repo_url && (
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-slate-500 w-16">仓库:</span>
                                  <code className="text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded">{project.repo_url}</code>
                                </div>
                              )}
                              {project.branch && (
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-slate-500 w-16">分支:</span>
                                  <span className="text-sm text-slate-900 font-mono">{project.branch}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {client && (
                          <div className="mb-6">
                            <div className="text-xs text-slate-500 uppercase tracking-wider mb-3">执行客户端</div>
                            <div className="bg-slate-50 rounded-xl p-4 space-y-2">
                              <div className="flex items-center gap-2">
                                <span className="text-xs text-slate-500 w-16">名称:</span>
                                <span className="text-sm text-slate-900">{client.name}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs text-slate-500 w-16">ID:</span>
                                <code className="text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded font-mono">{client.id}</code>
                              </div>
                            </div>
                          </div>
                        )}

                        <div>
                          <div className="text-xs text-slate-500 uppercase tracking-wider mb-3">执行输出</div>
                          <OutputViewer output={selectedHistory.output} error={selectedHistory.error} />
                        </div>
                      </>
                    )
                  })()}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

export default History