import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Trash, PencilSimple, Spinner, Folder, X } from '@phosphor-icons/react'
import { projectApi, Project, clientApi, Client } from '../api'
import { formatDate } from '../utils'
import clsx from 'clsx'

function ProjectSkeleton() {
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

function Projects() {
  const [projects, setProjects] = useState<Project[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [saving, setSaving] = useState(false)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    repo_url: '',
    branch: 'main',
    work_dir: '',
    client_id: ''
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [projectsRes, clientsRes] = await Promise.all([
        projectApi.list(),
        clientApi.list()
      ])
      setProjects(projectsRes.data)
      setClients(clientsRes.data)
    } catch (err) {
      console.error('Failed to load data:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async () => {
    if (!formData.name.trim()) return
    setSaving(true)
    try {
      await projectApi.create(formData)
      resetForm()
      setShowForm(false)
      loadData()
    } catch (err) {
      console.error('Failed to create project:', err)
    } finally {
      setSaving(false)
    }
  }

  const handleUpdate = async () => {
    if (!editingProject || !formData.name.trim()) return
    setSaving(true)
    try {
      await projectApi.update(editingProject.id, formData)
      resetForm()
      setEditingProject(null)
      loadData()
    } catch (err) {
      console.error('Failed to update project:', err)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除此项目吗？')) return
    setDeleteId(id)
    try {
      await projectApi.delete(id)
      loadData()
    } catch (err) {
      console.error('Failed to delete project:', err)
    } finally {
      setDeleteId(null)
    }
  }

  const openEdit = (project: Project) => {
    setEditingProject(project)
    setFormData({
      name: project.name,
      repo_url: project.repo_url || '',
      branch: project.branch || 'main',
      work_dir: project.work_dir || '',
      client_id: project.client_id || ''
    })
  }

  const resetForm = () => {
    setFormData({ name: '', repo_url: '', branch: 'main', work_dir: '', client_id: '' })
  }

  const closeForm = () => {
    setShowForm(false)
    setEditingProject(null)
    resetForm()
  }

  const getClientName = (clientId: string | null) => {
    if (!clientId) return '-'
    return clients.find(c => c.id === clientId)?.name || clientId
  }

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900">项目管理</h1>
            <p className="text-slate-500 mt-1">管理代码仓库和执行环境</p>
          </div>
          <button
            onClick={() => setShowForm(true)}
            className="btn btn-primary gap-2"
          >
            <Plus size={18} weight="bold" />
            新建项目
          </button>
        </div>

        <AnimatePresence>
          {(showForm || editingProject) && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="card mb-6"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-medium text-slate-900">
                  {editingProject ? '编辑项目' : '新建项目'}
                </h3>
                <button onClick={closeForm} className="p-1 text-slate-400 hover:text-slate-600">
                  <X size={20} />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="label">项目名称</label>
                  <input
                    value={formData.name}
                    onChange={e => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="如：my-project"
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">绑定客户端</label>
                  <select
                    value={formData.client_id}
                    onChange={e => setFormData(prev => ({ ...prev, client_id: e.target.value }))}
                    className="input"
                  >
                    <option value="">选择客户端</option>
                    {clients.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">仓库地址</label>
                  <input
                    value={formData.repo_url}
                    onChange={e => setFormData(prev => ({ ...prev, repo_url: e.target.value }))}
                    placeholder="https://github.com/user/repo.git"
                    className="input font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="label">分支</label>
                  <input
                    value={formData.branch}
                    onChange={e => setFormData(prev => ({ ...prev, branch: e.target.value }))}
                    placeholder="main"
                    className="input"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="label">工作目录</label>
                  <input
                    value={formData.work_dir}
                    onChange={e => setFormData(prev => ({ ...prev, work_dir: e.target.value }))}
                    placeholder="留空使用默认"
                    className="input font-mono text-sm"
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-4">
                <button
                  onClick={editingProject ? handleUpdate : handleCreate}
                  disabled={saving || !formData.name.trim()}
                  className="btn btn-primary"
                >
                  {saving ? <Spinner size={18} className="animate-spin" /> : '保存'}
                </button>
                <button onClick={closeForm} className="btn btn-secondary">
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
                  <th className="text-left py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">项目名称</th>
                  <th className="text-left py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">绑定客户端</th>
                  <th className="text-left py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">仓库地址</th>
                  <th className="text-left py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">分支</th>
                  <th className="text-left py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">创建时间</th>
                  <th className="text-right py-3 px-6 text-xs font-medium text-slate-500 uppercase tracking-wider">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <AnimatePresence mode="wait">
                  {loading ? (
                    <>
                      <ProjectSkeleton />
                      <ProjectSkeleton />
                    </>
                  ) : projects.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-16">
                        <div className="flex flex-col items-center justify-center text-slate-400">
                          <Folder size={48} weight="thin" />
                          <p className="mt-3 text-sm">暂无项目</p>
                          <button
                            onClick={() => setShowForm(true)}
                            className="mt-4 text-sm text-brand-600 hover:text-brand-700 font-medium"
                          >
                            创建第一个项目
                          </button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    projects.map((project, index) => (
                      <motion.tr
                        key={project.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ delay: index * 0.05 }}
                        className="hover:bg-slate-50/50 transition-colors"
                      >
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-lg bg-brand-100 flex items-center justify-center">
                              <Folder size={18} weight="fill" className="text-brand-600" />
                            </div>
                            <span className="font-medium text-slate-900">{project.name}</span>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <span className="text-sm text-slate-900">
                            {getClientName(project.client_id)}
                          </span>
                        </td>
                        <td className="py-4 px-6">
                          {project.repo_url ? (
                            <code className="text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded font-mono">
                              {project.repo_url}
                            </code>
                          ) : (
                            <span className="text-slate-400 text-sm">-</span>
                          )}
                        </td>
                        <td className="py-4 px-6 text-sm text-slate-600">
                          {project.branch || '-'}
                        </td>
                        <td className="py-4 px-6 text-sm text-slate-500">
                          {formatDate(project.created_at)}
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => openEdit(project)}
                              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                            >
                              <PencilSimple size={16} />
                            </button>
                            <button
                              onClick={() => handleDelete(project.id)}
                              disabled={deleteId === project.id}
                              className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                            >
                              {deleteId === project.id ? (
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

export default Projects