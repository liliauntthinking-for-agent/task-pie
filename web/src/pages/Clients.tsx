import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Trash, Copy, Spinner, Desktop, Empty, CheckCircle } from '@phosphor-icons/react'
import { clientApi, Client } from '../api'
import clsx from 'clsx'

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

  const handleCreate = async () => {
    if (!newClientName.trim()) return
    setCreating(true)
    try {
      await clientApi.create(newClientName)
      setNewClientName('')
      setShowCreate(false)
      loadClients()
    } catch (err) {
      console.error('Failed to create client:', err)
    } finally {
      setCreating(false)
    }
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

  const formatDate = (date: string | null) => {
    if (!date) return '-'
    return new Date(date).toLocaleString('zh-CN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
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
              className="card mb-6 border-brand-200 bg-brand-50/50"
            >
              <h3 className="font-medium text-slate-900 mb-4">注册新客户端</h3>
              <div className="flex gap-3">
                <input
                  type="text"
                  value={newClientName}
                  onChange={e => setNewClientName(e.target.value)}
                  placeholder="客户端名称，如：dev-server-1"
                  className="input flex-1"
                  onKeyDown={e => e.key === 'Enter' && handleCreate()}
                />
                <button
                  onClick={handleCreate}
                  disabled={creating || !newClientName.trim()}
                  className="btn btn-primary"
                >
                  {creating ? <Spinner size={18} className="animate-spin" /> : '创建'}
                </button>
                <button
                  onClick={() => { setShowCreate(false); setNewClientName('') }}
                  className="btn btn-secondary"
                >
                  取消
                </button>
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
                  <th className="text-left py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">ID</th>
                  <th className="text-left py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">Token</th>
                  <th className="text-left py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">当前任务</th>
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
                    clients.map((client, index) => (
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
                        <td className="py-4 px-6">
                          {client.current_task_id ? (
                            <code className="text-xs bg-blue-50 text-blue-600 px-2 py-1 rounded">
                              {client.current_task_id.slice(0, 8)}...
                            </code>
                          ) : (
                            <span className="text-slate-400 text-sm">-</span>
                          )}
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

export default Clients