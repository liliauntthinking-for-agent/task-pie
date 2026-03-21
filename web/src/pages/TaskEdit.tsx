import { useState, useEffect, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, Spinner } from '@phosphor-icons/react'
import { taskApi, projectApi, Project, clientApi, Client } from '../api'

const ALL_AGENT_OPTIONS = [
  { value: 'claude_code', label: 'Claude Code' },
  { value: 'opencode', label: 'OpenCode' },
]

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
  const [projects, setProjects] = useState<Project[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [formData, setFormData] = useState({
    name: '',
    project_id: '',
    prompt: '',
    agent_type: '',
    model: '',
    priority: 0,
    timeout: 60,
    auto_commit: true,
    auto_push: false
  })

  useEffect(() => {
    loadData()
    if (isEdit) {
      loadTask()
    }
  }, [id])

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
        prompt: task.prompt,
        agent_type: task.agent_type,
        model: task.model || '',
        priority: task.priority,
        timeout: Math.round(task.timeout / 60),
        auto_commit: task.auto_commit,
        auto_push: task.auto_push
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
    return ALL_AGENT_OPTIONS.filter(opt => supportedAgents.includes(opt.value))
  }, [supportedAgents])

  const clientModels = useMemo(() => {
    if (!boundClient?.supported_agents || !formData.agent_type) return []
    const parsed = parseSupportedAgents(boundClient.supported_agents)
    return parsed[formData.agent_type] || []
  }, [boundClient, formData.agent_type])

  const handleProjectChange = (project_id: string) => {
    if (!project_id) {
      setFormData(prev => ({
        ...prev,
        project_id: '',
        agent_type: '',
        model: ''
      }))
      return
    }

    const project = projects.find(p => p.id === project_id)
    const client = project?.client_id ? clients.find(c => c.id === project.client_id) : null
    
    if (client?.supported_agents) {
      const parsed = parseSupportedAgents(client.supported_agents)
      const agents = Object.keys(parsed)
      const firstAgent = agents[0] || ''
      const firstModel = parsed[firstAgent]?.[0] || ''
      
      setFormData(prev => ({
        ...prev,
        project_id,
        agent_type: firstAgent,
        model: firstModel
      }))
    } else {
      setFormData(prev => ({
        ...prev,
        project_id,
        agent_type: '',
        model: ''
      }))
    }
  }

  const handleAgentChange = (agent_type: string) => {
    const models = agent_type && boundClient?.supported_agents
      ? parseSupportedAgents(boundClient.supported_agents)[agent_type] || []
      : []
    const firstModel = models[0] || ''
    
    setFormData(prev => ({
      ...prev,
      agent_type,
      model: firstModel
    }))
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' 
        ? (e.target as HTMLInputElement).checked 
        : name === 'priority' || name === 'timeout' 
          ? parseInt(value) || 0 
          : value
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const submitData = {
        ...formData,
        timeout: formData.timeout * 60
      }
      if (isEdit) {
        const updateData: Record<string, unknown> = { ...submitData }
        if (originalStatus === 'completed' || originalStatus === 'failed') {
          updateData.status = 'pending'
        }
        await taskApi.update(id!, updateData)
      } else {
        await taskApi.create(submitData)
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
                  onChange={e => handleAgentChange(e.target.value)}
                  required
                  disabled={!formData.project_id || supportedAgents.length === 0}
                  className="input disabled:bg-slate-50 disabled:text-slate-400"
                >
                  <option value="">选择 Agent</option>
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
                <select
                  id="model"
                  name="model"
                  value={formData.model}
                  onChange={handleChange}
                  required
                  disabled={!formData.agent_type || clientModels.length === 0}
                  className="input disabled:bg-slate-50 disabled:text-slate-400"
                >
                  <option value="">选择模型</option>
                  {clientModels.map(model => (
                    <option key={model} value={model}>{model}</option>
                  ))}
                </select>
                {formData.agent_type && clientModels.length === 0 && (
                  <p className="text-xs text-amber-600 mt-1">该 Agent 未配置支持的模型</p>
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
              <label className="label" htmlFor="timeout">超时时间（分钟）</label>
              <input
                type="number"
                id="timeout"
                name="timeout"
                value={formData.timeout}
                onChange={handleChange}
                min={1}
                className="input font-mono"
              />
              <p className="text-xs text-slate-400 mt-1">建议 30-60 分钟</p>
            </div>

            <div className="space-y-4">
              <label className="label">Git 自动操作</label>
              <div className="flex items-center gap-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    name="auto_commit"
                    checked={formData.auto_commit}
                    onChange={handleChange}
                    className="w-4 h-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span className="text-sm text-slate-700">自动 Commit</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    name="auto_push"
                    checked={formData.auto_push}
                    onChange={handleChange}
                    className="w-4 h-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span className="text-sm text-slate-700">自动 Push</span>
                </label>
              </div>
              <p className="text-xs text-slate-400">启用后，Agent 将在完成任务后自动执行 Git 操作</p>
            </div>

            <div className="flex items-center gap-3 pt-4">
              <button
                type="submit"
                disabled={saving || !formData.agent_type || !formData.model}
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