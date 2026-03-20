import { useState, useEffect } from 'react'
import { historyApi, ExecutionHistory, taskApi, Task } from '../api'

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
    return new Date(date).toLocaleString()
  }

  const getTaskName = (taskId: string) => {
    return tasks[taskId]?.name || taskId
  }

  return (
    <div>
      <div className="page-header">
        <h2>Execution History</h2>
      </div>

      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : history.length === 0 ? (
          <div className="empty-state">No execution history</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Task</th>
                <th>Status</th>
                <th>Client</th>
                <th>Started</th>
                <th>Finished</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {history.map(h => (
                <tr key={h.id}>
                  <td>{getTaskName(h.task_id)}</td>
                  <td>
                    <span className={`status-badge status-${h.status === 'success' ? 'completed' : 'failed'}`}>
                      {h.status}
                    </span>
                  </td>
                  <td>{h.client_id.slice(0, 8)}...</td>
                  <td>{formatDate(h.started_at)}</td>
                  <td>{h.finished_at ? formatDate(h.finished_at) : '-'}</td>
                  <td>
                    <button className="btn btn-secondary" onClick={() => setSelectedHistory(h)}>
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selectedHistory && (
        <div className="card">
          <h3>Execution Details</h3>
          <p><strong>Task:</strong> {getTaskName(selectedHistory.task_id)}</p>
          <p><strong>Status:</strong> {selectedHistory.status}</p>
          <p><strong>Started:</strong> {formatDate(selectedHistory.started_at)}</p>
          <p><strong>Finished:</strong> {selectedHistory.finished_at ? formatDate(selectedHistory.finished_at) : '-'}</p>

          {selectedHistory.output && (
            <div style={{ marginTop: 16 }}>
              <strong>Output:</strong>
              <pre>{selectedHistory.output}</pre>
            </div>
          )}

          {selectedHistory.error && (
            <div style={{ marginTop: 16 }}>
              <strong>Error:</strong>
              <pre style={{ background: '#fde8e8' }}>{selectedHistory.error}</pre>
            </div>
          )}

          <button className="btn btn-secondary" style={{ marginTop: 16 }} onClick={() => setSelectedHistory(null)}>
            Close
          </button>
        </div>
      )}
    </div>
  )
}

export default History