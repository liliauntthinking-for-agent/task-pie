import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, Spinner, Info } from '@phosphor-icons/react'
import { taskApi, Task } from '../api'

const agentOptions = [
  { value: 'claude_code', label: 'Claude Code' },
  { value: 'opencode', label: 'OpenCode' },
]

const modelOptions: Record<string, { value: string; label: string }[]> = {
  opencode: [
    { value: '', label: '默认模型' },
    { value: 'anthropic/claude-sonnet-4', label: 'Claude Sonnet 4' },
    { value: 'anthropic/claude-3-5-sonnet', label: 'Claude 3.5 Sonnet' },
    { value: 'openai/gpt-4o', label: 'GPT-4o' },
    { value: 'openai/gpt-4.1', label: 'GPT-4.1' },
    { value: 'openai/o3', label: 'o3' },
    { value: 'openai/o4-mini', label: 'o4-mini' },
  ],
  claude_code: [
    { value: '', label: '默认模型' },
    { value: 'claude-sonnet-4-20250514', label: 'Claude Sonnet 4' },
    { value: 'claude-3-5-sonnet-20241022', label: 'Claude 3.5 Sonnet' },
    { value: 'claude-3-5-haiku-20241022', label: 'Claude 3.5 Haiku' },
    { value: 'claude-3-opus-20240229', label: 'Claude 3 Opus' },
  ],
}

function TaskEdit() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEdit = !!id

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [originalStatus, setOriginalStatus] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    project_id: '',
    description: '',
    repo_url: '',
    branch: 'main',
    work_dir: '',
    prompt: '',
    agent_type: 'opencode',
    model: '',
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
      setOriginalStatus(task.status)
      setFormData({
        name: task.name,
        project_id: task.project_id,
        description: task.description || '',
        repo_url: task.repo_url || '',
        branch: task.branch || 'main',
        work_dir: task.work_dir || '',
        prompt: task.prompt,
        agent_type: task.agent_type,
        model: task.model || '',
        priority: task.priority,
        timeout: task.timeout
      })
    } catch (err) {
      console.error('Failed to load task:', err)
      alert('加载任务失败')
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
    setSaving(true)
    try {
      if (isEdit) {
        const updateData = { ...formData }
        if (originalStatus === 'completed' || originalStatus === 'failed') {
          updateData.status = 'pending'
        }
        await taskApi.update(id!, updateData)
      } else {
        await taskApi.create(formData)
      }
      navigate('/')
    } catch (err) {
      console.error('Failed to save task:', err)
      alert('保存失败')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="p-8">
        <div className="max-w-3xl mx-auto">
          <div className="card animate-pulse">
            <div className="h-8 bg-slate-200 rounded w-1/4 mb-6" />
            <div className="space-y-4">
              <div className="h-10 bg-slate-200 rounded" />
              <div className="h-10 bg-slate-200 rounded" />
              <div className="h-32 bg-slate-200 rounded" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-8">
      <div className="max-w-3xl mx-auto">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-slate-500 hover:text-slate-700 mb-6 transition-colors"
        >
          <ArrowLeft size={18} />
          返回任务列表
        </button>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="card"
        >
          <h1 className="text-2xl font-semibold text-slate-900 mb-6">
            {isEdit ? '编辑任务' : '新建任务'}
          </h1>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="label" htmlFor="name">任务名称</label>
              <input
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                placeholder="如：修复登录页面问题"
                className="input"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="label" htmlFor="project_id">项目 ID</label>
                <input
                  id="project_id"
                  name="project_id"
                  value={formData.project_id}
                  onChange={handleChange}
                  required
                  placeholder="如：my-project"
                  className="input font-mono"
                />
              </div>
              <div>
                <label className="label" htmlFor="agent_type">Agent 类型</label>
                <select
                  id="agent_type"
                  name="agent_type"
                  value={formData.agent_type}
                  onChange={handleChange}
                  className="input"
                >
                  {agentOptions.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="label" htmlFor="model">模型</label>
                <select
                  id="model"
                  name="model"
                  value={formData.model}
                  onChange={handleChange}
                  className="input"
                >
                  {modelOptions[formData.agent_type]?.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                <p className="text-xs text-slate-400 mt-1">留空使用 Agent CLI 默认配置</p>
              </div>
              <div>
                <label className="label" htmlFor="priority">优先级</label>
                <input
                  type="number"
                  id="priority"
                  name="priority"
                  value={formData.priority}
                  onChange={handleChange}
                  min={0}
                  className="input"
                />
                <p className="text-xs text-slate-400 mt-1">数值越大优先级越高</p>
              </div>
            </div>

            <div>
              <label className="label" htmlFor="description">任务描述</label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="详细描述任务目标和背景..."
                rows={2}
                className="input"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="label" htmlFor="repo_url">仓库地址</label>
                <input
                  id="repo_url"
                  name="repo_url"
                  value={formData.repo_url}
                  onChange={handleChange}
                  placeholder="https://github.com/user/repo.git"
                  className="input font-mono text-sm"
                />
              </div>
              <div>
                <label className="label" htmlFor="branch">分支</label>
                <input
                  id="branch"
                  name="branch"
                  value={formData.branch}
                  onChange={handleChange}
                  placeholder="main"
                  className="input"
                />
              </div>
            </div>

            <div>
              <label className="label" htmlFor="work_dir">工作目录</label>
              <input
                id="work_dir"
                name="work_dir"
                value={formData.work_dir}
                onChange={handleChange}
                placeholder="留空则使用默认目录"
                className="input font-mono text-sm"
              />
              <p className="text-xs text-slate-400 mt-1">可选，覆盖默认的工作目录路径</p>
            </div>

            <div>
              <label className="label" htmlFor="prompt">任务指令</label>
              <textarea
                id="prompt"
                name="prompt"
                value={formData.prompt}
                onChange={handleChange}
                required
                placeholder="输入需要 Agent 执行的具体任务指令..."
                rows={6}
                className="input"
              />
            </div>

            <div>
              <label className="label" htmlFor="timeout">超时时间（秒）</label>
              <input
                type="number"
                id="timeout"
                name="timeout"
                value={formData.timeout}
                onChange={handleChange}
                min={60}
                className="input font-mono"
              />
              <p className="text-xs text-slate-400 mt-1">建议 1800-3600 秒</p>
            </div>

            <div className="flex items-center gap-3 pt-4">
              <button
                type="submit"
                disabled={saving}
                className="btn btn-primary min-w-[120px]"
              >
                {saving ? (
                  <>
                    <Spinner size={18} className="animate-spin" />
                    保存中...
                  </>
                ) : (
                  isEdit ? '更新任务' : '创建任务'
                )}
              </button>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="btn btn-secondary"
              >
                取消
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </div>
  )
}

export default TaskEdit