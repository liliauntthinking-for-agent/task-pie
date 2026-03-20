import { useState, useEffect } from 'react'
import { clientApi, Client } from '../api'

function Clients() {
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [newClientName, setNewClientName] = useState('')

  useEffect(() => {
    loadClients()
  }, [])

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
    try {
      await clientApi.create(newClientName)
      setNewClientName('')
      setShowCreate(false)
      loadClients()
    } catch (err) {
      console.error('Failed to create client:', err)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this client?')) return
    try {
      await clientApi.delete(id)
      loadClients()
    } catch (err) {
      console.error('Failed to delete client:', err)
    }
  }

  const formatDate = (date: string | null) => {
    if (!date) return '-'
    return new Date(date).toLocaleString()
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    alert('Copied!')
  }

  return (
    <div>
      <div className="page-header">
        <h2>Clients</h2>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
          + New Client
        </button>
      </div>

      {showCreate && (
        <div className="card">
          <h3>Create New Client</h3>
          <div className="form-group">
            <label>Client Name</label>
            <input
              type="text"
              value={newClientName}
              onChange={e => setNewClientName(e.target.value)}
              placeholder="e.g., dev-server-1"
            />
          </div>
          <div className="actions">
            <button className="btn btn-primary" onClick={handleCreate}>Create</button>
            <button className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
          </div>
        </div>
      )}

      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : clients.length === 0 ? (
          <div className="empty-state">No clients registered</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Status</th>
                <th>ID</th>
                <th>Token</th>
                <th>Current Task</th>
                <th>Last Heartbeat</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {clients.map(client => (
                <tr key={client.id}>
                  <td>{client.name}</td>
                  <td>
                    <span className={`status-badge status-${client.status}`}>
                      {client.status}
                    </span>
                  </td>
                  <td>
                    <code style={{ fontSize: 12 }}>{client.id}</code>
                    <button className="btn btn-secondary" style={{ marginLeft: 4, padding: '2px 6px', fontSize: 12 }} onClick={() => copyToClipboard(client.id)}>Copy</button>
                  </td>
                  <td>
                    <code style={{ fontSize: 12 }}>{client.token}</code>
                    <button className="btn btn-secondary" style={{ marginLeft: 4, padding: '2px 6px', fontSize: 12 }} onClick={() => copyToClipboard(client.token)}>Copy</button>
                  </td>
                  <td>{client.current_task_id || '-'}</td>
                  <td>{formatDate(client.last_heartbeat)}</td>
                  <td>{formatDate(client.created_at)}</td>
                  <td>
                    <button className="btn btn-danger" onClick={() => handleDelete(client.id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

export default Clients