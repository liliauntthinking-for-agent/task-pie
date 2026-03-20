import { useState, useEffect, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, Spinner } from '@phosphor-icons/react'
import { taskApi, Task, projectApi, Project, clientApi, Client } from '../api'

const ALL_AGENT_OPTIONS = [
  { value: 'claude_code', label: 'Claude Code' },
  { value: 'opencode', label: 'OpenCode' },
]

const RECENT_MODELS_KEY = 'taskpie_recent_models'
const MAX_RECENT_MODELS = 5

function getRecentModels(agentType: string): string[] {
  try {
    const data = localStorage.getItem(RECENT_MODELS_KEY)
    if (data) {
      const parsed = JSON.parse(data)
      return parsed[agentType] || []
    }
  } catch {}
  return []
}

function saveRecentModel(agentType: string, model: string) {
  if (!model.trim()) return
  try {
    const data = localStorage.getItem(RECENT_MODELS_KEY)
    const parsed = data ? JSON.parse(data) : {}
    const models = parsed[agentType] || []
    const filtered = models.filter((m: string) => m !== model)
    parsed[agentType] = [model, ...filtered].slice(0, MAX_RECENT_MODELS)
    localStorage.setItem(RECENT_MODELS_KEY, JSON.stringify(parsed))
  } catch {}
}

type AgentModels = Record<string, string[]>

function parseSupportedAgents(supportedAgents: string | null): AgentModels {
  if (!supportedAgents) return {}
  try {
    return JSON.parse(supportedAgents)
  } catch {
    return {}
  }
}

function TaskEdit() {
  const navigate = useNavigate()
  const { id } = useParams()
  const isEdit = !!id

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [originalStatus, setOriginalStatus] = useState<string | null>(null)
  const [recentModels, setRecentModels] = useState<string[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [formData, setFormData] = useState({
    name: '',
    project_id: '',
    description: '',
    prompt: '',
    agent_type: '',
    model: '',
    priority: 0,
    timeout: 3600
  })

  useEffect(() => {
    loadData()
    if (isEdit) {
      loadTask()
    }
  }, [id])

  useEffect(() => {
    setRecentModels(getRecentModels(formData.agent_type))
  }, [formData.agent_type])

  const loadData = async () => {
    try {
      const [projectsRes, clientsRes] = await Promise.all([
        projectApi.list(),
        clientApi.list()
      ])
      setProjects(projectsRes.data)
      setClients(clientsRes.data)
    } catch (err) {
      console.error('Failed to load data:', err)
    }
  }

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

  const selectedProject = useMemo(() => {
    return projects.find(p => p.id === formData.project_id)
  }, [projects, formData.project_id])

  const boundClient = useMemo(() => {
    if (!selectedProject?.client_id) return null
    return clients.find(c => c.id === selectedProject.client_id)
  }, [selectedProject, clients])

  const supportedAgents = useMemo(() => {
    if (!boundClient?.supported_agents) return []
    const parsed = parseSupportedAgents(boundClient.supported_agents)
    return Object.keys(parsed)
  }, [boundClient])

  const agentOptions = useMemo(() => {
    if (supportedAgents.length === 0) {
      return [{ value: '', label: '请先选择绑定了客户端的项目' }]
    }
    return ALL_AGENT_OPTIONS.filter(opt => supportedAgents.includes(opt.value))
  }, [supportedAgents])

  const clientModels = useMemo(() => {
    if (!boundClient?.supported_agents) return []
    const parsed = parseSupportedAgents(boundClient.supported_agents)
    return parsed[formData.agent_type] || []
  }, [boundClient, formData.agent_type])

  const handleProjectChange = (project_id: string) => {
    setFormData(prev => ({
      ...prev,
      project_id,
      agent_type: '',
      model: ''
    }))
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
      if (formData.model.trim()) {
        saveRecentModel(formData.agent_type, formData.model.trim())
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
                <label className="label" htmlFor="project_id">项目</label>
                <select
                  id="project_id"
                  name="project_id"
                  value={formData.project_id}
                  onChange={e => handleProjectChange(e.target.value)}
                  required
                  className="input"
                >
                  <option value="">选择项目</option>
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
                {selectedProject && (
                  <p className="text-xs text-slate-400 mt-1">
                    {selectedProject.repo_url || '无仓库配置'}
                    {boundClient && ` | 客户端: ${boundClient.name}`}
                  </p>
                )}
              </div>
              <div>
                <label className="label" htmlFor="agent_type">Agent 类型</label>
                <select
                  id="agent_type"
                  name="agent_type"
                  value={formData.agent_type}
                  onChange={handleChange}
                  required
                  disabled={!formData.project_id || supportedAgents.length === 0}
                  className="input disabled:bg-slate-50 disabled:text-slate-400"
                >
                  <option value="">{agentOptions[0]?.label || '选择 Agent'}</option>
                  {agentOptions.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                {!formData.project_id && (
                  <p className="text-xs text-slate-400 mt-1">请先选择项目</p>
                )}
                {formData.project_id && supportedAgents.length === 0 && (
                  <p className="text-xs text-amber-600 mt-1">该项目绑定的客户端未配置支持的 Agent</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="label" htmlFor="model">模型</label>
                <input
                  id="model"
                  name="model"
                  value={formData.model}
                  onChange={handleChange}
                  placeholder={clientModels.length > 0 ? "选择或输入模型名称" : "输入模型名称"}
                  list="model-list"
                  className="input font-mono text-sm"
                  disabled={!formData.agent_type}
                />
                <datalist id="model-list">
                  {clientModels.map(model => (
                    <option key={model} value={model} />
                  ))}
                  {recentModels.map(model => (
                    <option key={`recent-${model}`} value={model} />
                  ))}
                </datalist>
                {formData.agent_type && (
                  <p className="text-xs text-slate-400 mt-1">
                    {clientModels.length > 0 
                      ? `客户端支持 ${clientModels.length} 个模型`
                      : '留空使用默认配置'}
                  </p>
                )}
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
                disabled={saving || !formData.agent_type}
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