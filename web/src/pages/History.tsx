import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Clock, Eye, X, CheckCircle, Warning, Spinner, Empty } from '@phosphor-icons/react'
import { historyApi, ExecutionHistory, taskApi, Task } from '../api'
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

function History() {
  const [history, setHistory] = useState<ExecutionHistory[]>([])
  const [tasks, setTasks] = useState<Record<string, Task>>({})
  const [loading, setLoading] = useState(true)
  const [selectedHistory, setSelectedHistory] = useState<ExecutionHistory | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [historyRes, tasksRes] = await Promise.all([
        historyApi.list(),
        taskApi.list()
      ])
      setHistory(historyRes.data)
      const taskMap: Record<string, Task> = {}
      tasksRes.data.forEach(t => { taskMap[t.id] = t })
      setTasks(taskMap)
    } catch (err) {
      console.error('Failed to load history:', err)
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString('zh-CN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  }

  const formatDuration = (start: string, end: string | null) => {
    if (!end) return '-'
    const duration = new Date(end).getTime() - new Date(start).getTime()
    if (duration < 1000) return `${duration}ms`
    if (duration < 60000) return `${Math.round(duration / 1000)}s`
    return `${Math.round(duration / 60000)}m`
  }

  const getTaskName = (taskId: string) => {
    return tasks[taskId]?.name || taskId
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
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="text-left py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">任务</th>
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
                  ) : history.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-16">
                        <div className="flex flex-col items-center justify-center text-slate-400">
                          <Clock size={48} weight="thin" />
                          <p className="mt-3 text-sm">暂无执行记录</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    history.map((h, index) => (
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
                          <code className="text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded">
                            {h.client_id.slice(0, 8)}...
                          </code>
                        </td>
                        <td className="py-4 px-6 text-sm text-slate-500">
                          {formatDate(h.started_at)}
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
                className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[80vh] overflow-hidden"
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

                <div className="p-6 overflow-y-auto max-h-[calc(80vh-80px)] scrollbar-thin">
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="bg-slate-50 rounded-xl p-4">
                      <div className="text-xs text-slate-500 mb-1">状态</div>
                      <span className={clsx(
                        'status-badge',
                        selectedHistory.status === 'success' ? 'status-completed' : 'status-failed'
                      )}>
                        {selectedHistory.status === 'success' ? '成功' : '失败'}
                      </span>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-4">
                      <div className="text-xs text-slate-500 mb-1">耗时</div>
                      <div className="text-sm font-medium text-slate-900 font-mono">
                        {formatDuration(selectedHistory.started_at, selectedHistory.finished_at)}
                      </div>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-4">
                      <div className="text-xs text-slate-500 mb-1">开始时间</div>
                      <div className="text-sm text-slate-900">{formatDate(selectedHistory.started_at)}</div>
                    </div>
                    <div className="bg-slate-50 rounded-xl p-4">
                      <div className="text-xs text-slate-500 mb-1">结束时间</div>
                      <div className="text-sm text-slate-900">
                        {selectedHistory.finished_at ? formatDate(selectedHistory.finished_at) : '-'}
                      </div>
                    </div>
                  </div>

                  {selectedHistory.output && (
                    <div className="mb-6">
                      <div className="text-xs text-slate-500 mb-2 uppercase tracking-wider">输出日志</div>
                      <pre className="bg-slate-900 text-slate-100 p-4 rounded-xl text-sm overflow-x-auto font-mono whitespace-pre-wrap">
                        {selectedHistory.output}
                      </pre>
                    </div>
                  )}

                  {selectedHistory.error && (
                    <div>
                      <div className="text-xs text-red-500 mb-2 uppercase tracking-wider font-medium">错误信息</div>
                      <pre className="bg-red-50 text-red-800 p-4 rounded-xl text-sm overflow-x-auto font-mono whitespace-pre-wrap border border-red-100">
                        {selectedHistory.error}
                      </pre>
                    </div>
                  )}

                  {!selectedHistory.output && !selectedHistory.error && (
                    <div className="text-center py-8 text-slate-400">
                      <Empty size={32} weight="thin" />
                      <p className="mt-2 text-sm">无输出内容</p>
                    </div>
                  )}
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