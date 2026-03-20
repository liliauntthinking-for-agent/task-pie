import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { taskApi, Task } from '../api'

function TaskEdit() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEdit = !!id

  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    project_id: '',
    description: '',
    repo_url: '',
    branch: 'main',
    work_dir: '',
    prompt: '',
    agent_type: 'claude_code',
    priority: 0,
    timeout: 3600
  })

  useEffect(() => {
    if (isEdit) {
      loadTask()
    }
  }, [id])

  const loadTask = async () => {
    try {
      setLoading(true)
      const res = await taskApi.get(id!)
      const task = res.data
      setFormData({
        name: task.name,
        project_id: task.project_id,
        description: task.description || '',
        repo_url: task.repo_url || '',
        branch: task.branch || 'main',
        work_dir: task.work_dir || '',
        prompt: task.prompt,
        agent_type: task.agent_type,
        priority: task.priority,
        timeout: task.timeout
      })
    } catch (err) {
      console.error('Failed to load task:', err)
      alert('Failed to load task')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: name === 'priority' || name === 'timeout' ? parseInt(value) || 0 : value
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (isEdit) {
        await taskApi.update(id!, formData)
      } else {
        await taskApi.create(formData)
      }
      navigate('/')
    } catch (err) {
      console.error('Failed to save task:', err)
      alert('Failed to save task')
    }
  }

  if (loading) {
    return <div className="loading">Loading...</div>
  }

  return (
    <div>
      <div className="page-header">
        <h2>{isEdit ? 'Edit Task' : 'New Task'}</h2>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Task Name *</label>
            <input
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              placeholder="e.g., Fix login bug"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Project ID *</label>
              <input
                name="project_id"
                value={formData.project_id}
                onChange={handleChange}
                required
                placeholder="e.g., my-project"
              />
            </div>
            <div className="form-group">
              <label>Agent Type</label>
              <select name="agent_type" value={formData.agent_type} onChange={handleChange}>
                <option value="claude_code">Claude Code</option>
                <option value="opencode">OpenCode</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Task description..."
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Repository URL</label>
              <input
                name="repo_url"
                value={formData.repo_url}
                onChange={handleChange}
                placeholder="https://github.com/user/repo.git"
              />
            </div>
            <div className="form-group">
              <label>Branch</label>
              <input
                name="branch"
                value={formData.branch}
                onChange={handleChange}
                placeholder="main"
              />
            </div>
          </div>

          <div className="form-group">
            <label>Working Directory (optional)</label>
            <input
              name="work_dir"
              value={formData.work_dir}
              onChange={handleChange}
              placeholder="Override default work directory"
            />
          </div>

          <div className="form-group">
            <label>Prompt *</label>
            <textarea
              name="prompt"
              value={formData.prompt}
              onChange={handleChange}
              required
              placeholder="Enter the task prompt for the agent..."
              style={{ minHeight: 150 }}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Priority (higher = more urgent)</label>
              <input
                type="number"
                name="priority"
                value={formData.priority}
                onChange={handleChange}
              />
            </div>
            <div className="form-group">
              <label>Timeout (seconds)</label>
              <input
                type="number"
                name="timeout"
                value={formData.timeout}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="actions" style={{ marginTop: 24 }}>
            <button type="submit" className="btn btn-primary">
              {isEdit ? 'Update' : 'Create'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/')}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default TaskEdit