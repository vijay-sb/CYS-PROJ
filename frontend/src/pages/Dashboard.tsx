import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../hooks/useAuth';
import { QRCodeCanvas } from 'qrcode.react';
import { Eye, EyeOff, Plus, ShieldCheck, QrCode, UserPlus, History, LogOut } from 'lucide-react';

interface Project {
  id: string;
  name: string;
  ownerId: string;
}

interface Secret {
  id: string;
  keyName: string;
  environment: 'DEV' | 'PROD';
  updatedAt: string;
}

interface AuditLog {
  id: string;
  action: string;
  details: string;
  timestamp: string;
  user: { email: string };
  secret?: { 
    keyName: string;
    project?: { name: string };
  };
}

export const Dashboard = () => {
  const { token, user, logout } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [secrets, setSecrets] = useState<Secret[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [view, setView] = useState<'secrets' | 'audit'>('secrets');
  const [loading, setLoading] = useState(false);

  const [newProjectName, setNewProjectName] = useState('');
  const [newSecret, setNewSecret] = useState({ keyName: '', value: '', environment: 'DEV' });
  const [shareEmail, setShareEmail] = useState('');

  const isAdmin = user?.role === 'ADMIN';
  const isJuniorDev = user?.role === 'JUNIOR_DEV';

  const fetchProjects = useCallback(async () => {
    try {
      const res = await axios.get('http://localhost:3000/api/projects', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProjects(res.data);
      if (res.data.length > 0 && !selectedProjectId) {
        setSelectedProjectId(res.data[0].id);
      }
    } catch {
      console.error('Failed to fetch projects');
    }
  }, [token, selectedProjectId]);

  const fetchSecrets = useCallback(async (projectId: string) => {
    setLoading(true);
    try {
      const res = await axios.get(`http://localhost:3000/api/secrets?projectId=${projectId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSecrets(res.data.secrets);
    } catch {
      setSecrets([]);
    } finally {
      setLoading(false);
    }
  }, [token]);

  const fetchAuditLogs = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const res = await axios.get('http://localhost:3000/api/audit', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAuditLogs(res.data);
    } catch {
      console.error('Failed to fetch logs');
    }
  }, [token, isAdmin]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  useEffect(() => {
    if (selectedProjectId && view === 'secrets') {
      fetchSecrets(selectedProjectId);
    }
  }, [selectedProjectId, view, fetchSecrets]);

  useEffect(() => {
    if (view === 'audit') {
      fetchAuditLogs();
    }
  }, [view, fetchAuditLogs]);

  const createProject = async () => {
    try {
      const res = await axios.post('http://localhost:3000/api/projects', { name: newProjectName }, {
         headers: { Authorization: `Bearer ${token}` }
      });
      setProjects([...projects, res.data]);
      setNewProjectName('');
      setSelectedProjectId(res.data.id);
    } catch {
      alert('Failed to create project');
    }
  };

  const createSecret = async () => {
    if (!selectedProjectId) return;
    try {
      await axios.post('http://localhost:3000/api/secrets', {
        ...newSecret,
        projectId: selectedProjectId
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNewSecret({ keyName: '', value: '', environment: 'DEV' });
      fetchSecrets(selectedProjectId);
    } catch {
      alert('Failed to create secret');
    }
  };

  const shareProject = async () => {
    if (!selectedProjectId || !shareEmail) {
      alert('Please enter an email address');
      return;
    }
    try {
      const response = await axios.post(`http://localhost:3000/api/projects/${selectedProjectId}/members`, { email: shareEmail }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      alert(response.data.message || 'User added to project successfully');
      setShareEmail('');
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        alert(err.response?.data?.error || 'Failed to share project');
      } else {
        alert('An unexpected error occurred');
      }
    }
  };

  const selectedProject = projects.find(p => p.id === selectedProjectId);

  return (
    <div className="dashboard">
      <div className="dashboard-container">
        <header className="dashboard-header">
          <h1 className="dashboard-logo">
            <ShieldCheck size={28} /> KeyFortress
          </h1>
          <div className="dashboard-user">
            <nav className="nav-tabs">
               <button 
                 onClick={() => setView('secrets')}
                 className={`nav-tab ${view === 'secrets' ? 'nav-tab-active' : ''}`}
               >
                 Secrets
               </button>
               {isAdmin && (
                 <button 
                   onClick={() => setView('audit')}
                   className={`nav-tab ${view === 'audit' ? 'nav-tab-active' : ''}`}
                 >
                   <History size={16} /> Audit Logs
                 </button>
               )}
            </nav>
            <span className="dashboard-user-email">{user?.email}</span>
            <span className="dashboard-user-role">{user?.role}</span>
            <button onClick={logout} className="btn-danger-text">
              <LogOut size={18} /> Logout
            </button>
          </div>
        </header>

        {view === 'secrets' ? (
          <>
            <div className="grid-2-cols">
              <div className="section-card">
                <h2 className="section-title">Project Selection</h2>
                <div className="form-group">
                  <label className="form-label">Select Project</label>
                  <select 
                    value={selectedProjectId || ''} 
                    onChange={(e) => setSelectedProjectId(e.target.value)}
                  >
                    {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    {projects.length === 0 && <option>No projects found</option>}
                  </select>
                </div>
                
                {isAdmin && (
                  <div className="form-group" style={{ marginTop: '1rem' }}>
                    <label className="form-label">Create New Project</label>
                    <div className="input-with-button">
                      <input 
                        type="text" 
                        value={newProjectName}
                        onChange={e => setNewProjectName(e.target.value)}
                        placeholder="New project name..."
                      />
                      <button onClick={createProject} className="btn-primary btn-icon">
                        <Plus size={20} />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {isAdmin && (
                <div className="section-card">
                  <h2 className="section-title">Share Project</h2>
                  <p className="helper-text">Add team members to this project</p>
                  <div className="form-group" style={{ marginTop: '1rem' }}>
                    <label className="form-label">User Email</label>
                    <div className="input-with-button">
                      <input 
                        type="email" 
                        value={shareEmail}
                        onChange={e => setShareEmail(e.target.value)}
                        placeholder="colleague@example.com"
                      />
                      <button onClick={shareProject} className="btn-success btn-icon">
                        <UserPlus size={20} />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {selectedProjectId && (
              <>
                {!isJuniorDev && (
                  <div className="section-card">
                    <h2 className="section-title">Add New Secret</h2>
                    <div className="secrets-form-grid">
                      <div className="form-group">
                        <label className="form-label">Key Name</label>
                        <input 
                          type="text" 
                          value={newSecret.keyName}
                          onChange={e => setNewSecret({...newSecret, keyName: e.target.value})}
                          placeholder="AWS_SECRET_KEY"
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Value</label>
                        <input 
                          type="text" 
                          value={newSecret.value}
                          onChange={e => setNewSecret({...newSecret, value: e.target.value})}
                          placeholder="Enter secret value..."
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Environment</label>
                        <select 
                          value={newSecret.environment}
                          onChange={e => setNewSecret({...newSecret, environment: e.target.value as 'DEV' | 'PROD'})}
                        >
                          <option value="DEV">DEV</option>
                          <option value="PROD">PROD</option>
                        </select>
                      </div>
                    </div>
                    <button onClick={createSecret} className="btn-success" style={{ marginTop: '1.25rem' }}>
                      Save Secret
                    </button>
                  </div>
                )}

                <div className="secrets-list-card">
                   <div className="secrets-list-header">
                     <h2>Secrets in {selectedProject?.name}</h2>
                     <button onClick={() => fetchSecrets(selectedProjectId)} className="btn-link">
                       Refresh
                     </button>
                   </div>
                   {loading ? (
                     <div className="loading-state">Loading secrets...</div>
                   ) : (
                     <ul className="secrets-list">
                       {secrets.map(secret => (
                         <SecretItem key={secret.id} secret={secret} token={token!} />
                       ))}
                       {secrets.length === 0 && (
                         <li className="empty-state">No secrets found in this project.</li>
                       )}
                     </ul>
                   )}
                </div>
              </>
            )}
          </>
        ) : (
          <div className="secrets-list-card">
            <div className="secrets-list-header">
              <h2>Audit Logs</h2>
              <button onClick={fetchAuditLogs} className="btn-link">Refresh</button>
            </div>
            <div className="audit-table-container">
              <table className="audit-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>User</th>
                    <th>Action</th>
                    <th>Project</th>
                    <th>Secret</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map(log => (
                    <tr key={log.id}>
                      <td className="audit-timestamp">{new Date(log.timestamp).toLocaleString()}</td>
                      <td className="audit-user">{log.user.email}</td>
                      <td>
                        <span className={`badge ${log.action.includes('REVEAL') ? 'badge-prod' : 'badge-dev'}`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="audit-project">{log.secret?.project?.name || '-'}</td>
                      <td className="audit-secret">{log.secret?.keyName || '-'}</td>
                      <td className="audit-details">{log.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {auditLogs.length === 0 && <div className="empty-state">No audit logs found for your projects.</div>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const SecretItem = ({ secret, token }: { secret: Secret, token: string }) => {
  const [revealedValue, setRevealedValue] = useState<string | null>(null);
  const [showQR, setShowQR] = useState(false);

  const handleReveal = async () => {
    if (revealedValue) {
      setRevealedValue(null);
      setShowQR(false);
      return;
    }

    const mfaCode = window.prompt("Enter your 6-digit MFA Code:");
    if (!mfaCode) return;

    try {
      const res = await axios.post(`http://localhost:3000/api/secrets/${secret.id}/reveal`, {
        mfaToken: mfaCode
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRevealedValue(res.data.value);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        alert(err.response?.data?.error || 'Failed to reveal secret');
      } else {
        alert('An unexpected error occurred');
      }
    }
  };

  return (
    <li className="secret-item">
      <div className="secret-info">
        <div className="secret-header">
          <span className="secret-name">{secret.keyName}</span>
          <span className={`badge ${secret.environment === 'PROD' ? 'badge-prod' : 'badge-dev'}`}>
            {secret.environment}
          </span>
        </div>
        <div className={`secret-value ${revealedValue ? 'secret-value-revealed' : ''}`}>
          {revealedValue || '••••••••••••••••••••'}
        </div>
      </div>
      
      <div className="secret-actions">
        <button 
          onClick={handleReveal}
          className={revealedValue ? 'btn-outline' : 'btn-primary'}
        >
          {revealedValue ? <EyeOff size={16} /> : <Eye size={16} />}
          {revealedValue ? 'Hide' : 'Reveal'}
        </button>

        {revealedValue && (
          <button 
            onClick={() => setShowQR(!showQR)}
            className="btn-outline"
          >
            <QrCode size={16} />
            {showQR ? 'Hide QR' : 'Show QR'}
          </button>
        )}

        {showQR && revealedValue && (
          <div className="secret-qr-popup">
             <QRCodeCanvas value={revealedValue} size={140} />
             <p>Scan to copy secret</p>
          </div>
        )}
      </div>
    </li>
  );
};