import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Folder, 
  CheckCircle, 
  Clock, 
  AlertTriangle, 
  Plus, 
  Briefcase, 
  ExternalLink,
  Users,
  ChevronRight
} from 'lucide-react';

interface Project {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  _count: {
    tasks: number;
    members: number;
  };
}

interface Task {
  id: string;
  title: string;
  dueDate: string | null;
  status: string;
  priority: string;
  project: {
    id: string;
    name: string;
  };
  assignee?: {
    id: string;
    name: string;
  } | null;
}

interface DashboardStats {
  projectsCount: number;
  totalTasks: number;
  statusCounts: {
    TODO: number;
    IN_PROGRESS: number;
    REVIEW: number;
    DONE: number;
  };
  priorityCounts: {
    LOW: number;
    MEDIUM: number;
    HIGH: number;
  };
  overdueTasks: Task[];
  recentTeamTasks: Task[];
}

const Dashboard: React.FC = () => {
  const { apiFetch, user } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [projectName, setProjectName] = useState('');
  const [projectDesc, setProjectDesc] = useState('');
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState('');

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [statsRes, projectsRes] = await Promise.all([
        apiFetch('/api/dashboard'),
        apiFetch('/api/projects')
      ]);

      if (statsRes.status === 'success') {
        setStats(statsRes.data);
      }
      if (projectsRes.status === 'success') {
        setProjects(projectsRes.data.projects);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError('');
    
    if (!projectName.trim()) {
      setModalError('Project name is required');
      return;
    }

    try {
      setModalLoading(true);
      const response = await apiFetch('/api/projects', {
        method: 'POST',
        body: JSON.stringify({
          name: projectName,
          description: projectDesc,
        }),
      });

      if (response.status === 'success') {
        setProjectName('');
        setProjectDesc('');
        setShowModal(false);
        // Refresh dashboard data
        fetchDashboardData();
      }
    } catch (err: any) {
      setModalError(err.message || 'Failed to create project');
    } finally {
      setModalLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="spinner-wrapper">
        <div className="spinner"></div>
      </div>
    );
  }

  const activeTasks = stats ? (stats.totalTasks - stats.statusCounts.DONE) : 0;

  return (
    <div className="dashboard-container-page">
      {/* Page Header */}
      <div className="project-header-row">
        <div>
          <h1 style={{ fontSize: '32px', fontWeight: 800 }}>Welcome, {user?.name}</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '4px' }}>
            Here is a breakdown of your team's tasks and projects.
          </p>
        </div>
        <button className="btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={18} />
          <span>New Project</span>
        </button>
      </div>

      {error && (
        <div className="form-error" style={{ marginBottom: '24px', padding: '16px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '8px' }}>
          {error}
        </div>
      )}

      {/* Metrics Row */}
      {stats && (
        <div className="dashboard-grid">
          <div className="metric-card glass-card">
            <div className="metric-header">
              <span>My Projects</span>
              <div className="metric-icon-wrapper">
                <Briefcase size={20} />
              </div>
            </div>
            <div className="metric-value">{stats.projectsCount}</div>
          </div>

          <div className="metric-card glass-card">
            <div className="metric-header">
              <span>Assigned Tasks</span>
              <div className="metric-icon-wrapper">
                <Folder size={20} />
              </div>
            </div>
            <div className="metric-value">{stats.totalTasks}</div>
          </div>

          <div className="metric-card glass-card">
            <div className="metric-header">
              <span>Active Tasks</span>
              <div className="metric-icon-wrapper">
                <Clock size={20} />
              </div>
            </div>
            <div className="metric-value">{activeTasks}</div>
          </div>

          <div className="metric-card glass-card">
            <div className="metric-header">
              <span>Overdue Tasks</span>
              <div className="metric-icon-wrapper">
                <AlertTriangle size={20} />
              </div>
            </div>
            <div className="metric-value">
              {stats.overdueTasks.length}
            </div>
          </div>
        </div>
      )}

      {/* Dashboard Content Blocks */}
      <div className="dashboard-sections">
        {/* Main Section: Projects and Recent Activity */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          {/* Projects Card */}
          <div className="section-card glass-panel">
            <h2 className="section-title">
              <Briefcase size={20} color="currentColor" />
              <span>Projects ({projects.length})</span>
            </h2>
            
            {projects.length === 0 ? (
              <div className="empty-state">
                <Briefcase className="empty-state-icon" />
                <p>No projects found. Create a project to start managing tasks.</p>
                <button className="btn-secondary" onClick={() => setShowModal(true)}>
                  <Plus size={16} /> Create Project
                </button>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
                {projects.map((proj) => (
                  <div 
                    key={proj.id} 
                    className="glass-card" 
                    style={{ padding: '20px', cursor: 'pointer', display: 'flex', flexDirection: 'column', height: '100%' }}
                    onClick={() => navigate(`/projects/${proj.id}`)}
                  >
                    <h3 style={{ fontSize: '18px', marginBottom: '8px' }}>{proj.name}</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: '20px', flex: 1 }}>
                      {proj.description || 'No description provided.'}
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: '12px', fontSize: '12px', color: 'var(--text-muted)' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Users size={14} /> {proj._count.members} members
                      </span>
                      <span>{proj._count.tasks} tasks</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Activity */}
          <div className="section-card glass-panel">
            <h2 className="section-title">
              <CheckCircle size={20} color="currentColor" />
              <span>Recent Team Tasks</span>
            </h2>
            
            {stats && stats.recentTeamTasks.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '24px 0' }}>No recent task updates.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {stats?.recentTeamTasks.map((task) => (
                  <div 
                    key={task.id} 
                    className="task-item-compact"
                    style={{ cursor: 'pointer' }}
                    onClick={() => navigate(`/projects/${task.project.id}`)}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '14px' }}>{task.title}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        Project: {task.project.name}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span className={`priority-badge ${task.priority.toLowerCase()}`}>
                        {task.priority}
                      </span>
                      <span style={{ 
                        fontSize: '11px', 
                        padding: '4px 8px', 
                        borderRadius: '4px',
                        fontWeight: 600,
                        backgroundColor: `var(--status-${task.status.toLowerCase()}-bg)`, 
                        color: `var(--status-${task.status.toLowerCase()})` 
                      }}>
                        {task.status.replace('_', ' ')}
                      </span>
                      <ChevronRight size={16} color="var(--text-muted)" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar Section: Overdue Tasks */}
        <div>
          <div className="section-card glass-panel">
            <h2 className="section-title" style={{ color: 'var(--priority-high)' }}>
              <AlertTriangle size={20} color="var(--priority-high)" />
              <span>Overdue Tasks ({stats?.overdueTasks.length || 0})</span>
            </h2>

            {stats && stats.overdueTasks.length === 0 ? (
              <div style={{ padding: '24px 0', textAlign: 'center', color: 'var(--text-muted)' }}>
                🎉 No overdue tasks! All caught up.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {stats?.overdueTasks.map((task) => (
                  <div 
                    key={task.id} 
                    className="glass-card" 
                    style={{ padding: '14px', cursor: 'pointer', borderColor: 'rgba(239, 68, 68, 0.2)' }}
                    onClick={() => navigate(`/projects/${task.project.id}`)}
                  >
                    <div style={{ fontWeight: 600, fontSize: '13px' }}>{task.title}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                      Project: {task.project.name}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px' }}>
                      <span className="overdue-badge">
                        Due {task.dueDate ? formatDate(task.dueDate) : ''}
                      </span>
                      <ExternalLink size={14} color="var(--text-muted)" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Create Project Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 style={{ fontSize: '20px', fontWeight: 700 }}>Create New Project</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>

            {modalError && (
              <div className="form-error" style={{ marginBottom: '16px', padding: '10px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '6px' }}>
                {modalError}
              </div>
            )}

            <form onSubmit={handleCreateProject}>
              <div className="form-group">
                <label>Project Name</label>
                <input
                  type="text"
                  className="glass-input"
                  placeholder="e.g. Website Redesign"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  disabled={modalLoading}
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: '24px' }}>
                <label>Description</label>
                <textarea
                  className="glass-input"
                  rows={4}
                  placeholder="Describe your project, objectives, etc..."
                  value={projectDesc}
                  onChange={(e) => setProjectDesc(e.target.value)}
                  disabled={modalLoading}
                  style={{ resize: 'none' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <button 
                  type="button" 
                  className="btn-secondary" 
                  onClick={() => setShowModal(false)}
                  disabled={modalLoading}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn-primary"
                  disabled={modalLoading}
                >
                  {modalLoading ? 'Creating...' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
