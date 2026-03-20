import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Trash, Copy, Spinner, Desktop, CheckCircle, X } from '@phosphor-icons/react'
import { clientApi, Client } from '../api'
import { formatDate } from '../utils'
import clsx from 'clsx'

const AGENT_OPTIONS = [
  { value: 'claude_code', label: 'Claude Code' },
  { value: 'opencode', label: 'OpenCode' },
]

type AgentModels = Record<string, string[]>

function ClientSkeleton() {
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

function Clients() {
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [newClientName, setNewClientName] = useState('')
  const [selectedAgents, setSelectedAgents] = useState<string[]>([])
  const [agentModels, setAgentModels] = useState<AgentModels>({})
  const [currentModelInput, setCurrentModelInput] = useState<Record<string, string>>({})
  const [creating, setCreating] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  useEffect(() => {
    loadClients()
  }, [])

  useEffect(() => {
    if (copiedId) {
      const timer = setTimeout(() => setCopiedId(null), 2000)
      return () => clearTimeout(timer)
    }
  }, [copiedId])

  const loadClients = async () => {
    try {
      setLoading(true)
      const res = await clientApi.list()
      setClients(res.data)
    } catch (err) {
      console.error('Failed to load clients:', err)
    } finally {
      setLoading(false)
    }
  }

  const toggleAgent = (agent: string) => {
    setSelectedAgents(prev => 
      prev.includes(agent) 
        ? prev.filter(a => a !== agent)
        : [...prev, agent]
    )
  }

  const addModel = (agent: string) => {
    const model = currentModelInput[agent]?.trim()
    if (!model) return
    setAgentModels(prev => ({
      ...prev,
      [agent]: [...(prev[agent] || []), model]
    }))
    setCurrentModelInput(prev => ({ ...prev, [agent]: '' }))
  }

  const removeModel = (agent: string, model: string) => {
    setAgentModels(prev => ({
      ...prev,
      [agent]: (prev[agent] || []).filter(m => m !== model)
    }))
  }

  const handleCreate = async () => {
    if (!newClientName.trim()) return
    setCreating(true)
    try {
      const supportedAgents = JSON.stringify(agentModels)
      await clientApi.create(newClientName, supportedAgents)
      resetForm()
      setShowCreate(false)
      loadClients()
    } catch (err) {
      console.error('Failed to create client:', err)
    } finally {
      setCreating(false)
    }
  }

  const resetForm = () => {
    setNewClientName('')
    setSelectedAgents([])
    setAgentModels({})
    setCurrentModelInput({})
  }

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除此客户端吗？')) return
    setDeleteId(id)
    try {
      await clientApi.delete(id)
      loadClients()
    } catch (err) {
      console.error('Failed to delete client:', err)
    } finally {
      setDeleteId(null)
    }
  }

  const copyToClipboard = async (text: string, id: string) => {
    await navigator.clipboard.writeText(text)
    setCopiedId(id)
  }

  const getStatusLabel = (status: string) => {
    const map: Record<string, string> = {
      online: '在线',
      offline: '离线',
      busy: '忙碌',
    }
    return map[status] || status
  }

  const parseSupportedAgents = (supportedAgents: string | null): AgentModels => {
    if (!supportedAgents) return {}
    try {
      return JSON.parse(supportedAgents)
    } catch {
      return {}
    }
  }

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">客户端管理</h1>
            <p className="text-slate-500 mt-1">管理执行任务的客户端节点</p>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="btn btn-primary gap-2"
          >
            <Plus size={18} weight="bold" />
            注册客户端
          </button>
        </div>

        <AnimatePresence>
          {showCreate && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="card mb-6"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-medium text-slate-900">注册新客户端</h3>
                <button 
                  onClick={() => { setShowCreate(false); resetForm() }}
                  className="p-1 text-slate-400 hover:text-slate-600"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="label">客户端名称</label>
                  <input
                    type="text"
                    value={newClientName}
                    onChange={e => setNewClientName(e.target.value)}
                    placeholder="如：dev-server-1"
                    className="input"
                  />
                </div>

                <div>
                  <label className="label">支持的 Agent CLI</label>
                  <div className="flex gap-3">
                    {AGENT_OPTIONS.map(agent => (
                      <label
                        key={agent.value}
                        className={clsx(
                          'flex items-center gap-2 px-4 py-2 rounded-lg border cursor-pointer transition-colors',
                          selectedAgents.includes(agent.value)
                            ? 'border-brand-500 bg-brand-50 text-brand-700'
                            : 'border-slate-200 hover:border-slate-300'
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={selectedAgents.includes(agent.value)}
                          onChange={() => toggleAgent(agent.value)}
                          className="hidden"
                        />
                        <span className="text-sm font-medium">{agent.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {selectedAgents.map(agent => (
                  <div key={agent}>
                    <label className="label">
                      {AGENT_OPTIONS.find(a => a.value === agent)?.label} 支持的模型
                    </label>
                    <div className="flex gap-2 mb-2">
                      <input
                        type="text"
                        value={currentModelInput[agent] || ''}
                        onChange={e => setCurrentModelInput(prev => ({ ...prev, [agent]: e.target.value }))}
                        placeholder="输入模型名称"
                        className="input flex-1"
                        onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addModel(agent))}
                      />
                      <button
                        type="button"
                        onClick={() => addModel(agent)}
                        className="btn btn-secondary"
                      >
                        添加
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(agentModels[agent] || []).map(model => (
                        <span
                          key={model}
                          className="inline-flex items-center gap-1 px-2 py-1 bg-slate-100 text-slate-700 rounded text-sm"
                        >
                          <code className="font-mono">{model}</code>
                          <button
                            onClick={() => removeModel(agent, model)}
                            className="text-slate-400 hover:text-slate-600"
                          >
                            <X size={14} />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                ))}

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={handleCreate}
                    disabled={creating || !newClientName.trim()}
                    className="btn btn-primary"
                  >
                    {creating ? <Spinner size={18} className="animate-spin" /> : '创建'}
                  </button>
                  <button
                    onClick={() => { setShowCreate(false); resetForm() }}
                    className="btn btn-secondary"
                  >
                    取消
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="card p-0 overflow-hidden">
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="text-left py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">客户端</th>
                  <th className="text-left py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">状态</th>
                  <th className="text-left py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">支持的 Agent</th>
                  <th className="text-left py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">ID</th>
                  <th className="text-left py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">Token</th>
                  <th className="text-left py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">心跳</th>
                  <th className="text-right py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <AnimatePresence mode="wait">
                  {loading ? (
                    <>
                      <ClientSkeleton />
                      <ClientSkeleton />
                    </>
                  ) : clients.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-16">
                        <div className="flex flex-col items-center justify-center text-slate-400">
                          <Desktop size={48} weight="thin" />
                          <p className="mt-3 text-sm">暂无注册客户端</p>
                          <button
                            onClick={() => setShowCreate(true)}
                            className="mt-4 text-sm text-brand-600 hover:text-brand-700 font-medium"
                          >
                            注册第一个客户端
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    clients.map((client, index) => {
                      const supported = parseSupportedAgents(client.supported_agents)
                      return (
                        <motion.tr
                          key={client.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          transition={{ delay: index * 0.05 }}
                          className="hover:bg-slate-50/50 transition-colors"
                        >
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-3">
                              <div className={clsx(
                                'w-9 h-9 rounded-lg flex items-center justify-center',
                                client.status === 'online' ? 'bg-emerald-100' :
                                client.status === 'busy' ? 'bg-amber-100' : 'bg-slate-100'
                              )}>
                                <Desktop size={18} weight="fill" className={clsx(
                                  client.status === 'online' ? 'text-emerald-600' :
                                  client.status === 'busy' ? 'text-amber-600' : 'text-slate-400'
                                )} />
                              </div>
                              <span className="font-medium text-slate-900">{client.name}</span>
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <span className={clsx('status-badge', `status-${client.status}`)}>
                              {client.status === 'online' && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse" />}
                              {getStatusLabel(client.status)}
                            </span>
                          </td>
                          <td className="py-4 px-6">
                            {Object.keys(supported).length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {Object.entries(supported).map(([agent, models]) => (
                                  <span
                                    key={agent}
                                    className="inline-flex items-center px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-xs"
                                    title={models.join(', ')}
                                  >
                                    {AGENT_OPTIONS.find(a => a.value === agent)?.label || agent}
                                    {models.length > 0 && ` (${models.length})`}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-slate-400 text-sm">-</span>
                            )}
                          </td>
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-2">
                              <code className="text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded font-mono">
                                {client.id.slice(0, 8)}...
                              </code>
                              <button
                                onClick={() => copyToClipboard(client.id, `id-${client.id}`)}
                                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded transition-colors"
                                title="复制 ID"
                              >
                                {copiedId === `id-${client.id}` ? (
                                  <CheckCircle size={14} weight="fill" className="text-emerald-500" />
                                ) : (
                                  <Copy size={14} />
                                )}
                              </button>
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-2">
                              <code className="text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded font-mono">
                                {client.token.slice(0, 12)}...
                              </code>
                              <button
                                onClick={() => copyToClipboard(client.token, `token-${client.id}`)}
                                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded transition-colors"
                                title="复制 Token"
                              >
                                {copiedId === `token-${client.id}` ? (
                                  <CheckCircle size={14} weight="fill" className="text-emerald-500" />
                                ) : (
                                  <Copy size={14} />
                                )}
                              </button>
                            </div>
                          </td>
                          <td className="py-4 px-6 text-sm text-slate-500">
                            {formatDate(client.last_heartbeat)}
                          </td>
                          <td className="py-4 px-6">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => handleDelete(client.id)}
                                disabled={deleteId === client.id}
                                className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                              >
                                {deleteId === client.id ? (
                                  <Spinner size={16} className="animate-spin" />
                                ) : (
                                  <Trash size={16} />
                                )}
                              </button>
                            </div>
                          </td>
                        </motion.tr>
                      )
                    })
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

export default Clients