import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Users, 
  Plus, 
  Trash2, 
  Edit, 
  Settings, 
  Calendar, 
  UserPlus, 
  ArrowLeft,
  AlertCircle
} from 'lucide-react';

interface Member {
  userId: string;
  role: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}

interface Task {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  dueDate: string | null;
  assigneeId: string | null;
  assignee?: {
    id: string;
    name: string;
    email: string;
  } | null;
}

interface Project {
  id: string;
  name: string;
  description: string | null;
  ownerId: string;
  createdAt: string;
  members: Member[];
  tasks: Task[];
}

const ProjectDetails: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const { apiFetch, user } = useAuth();
  const navigate = useNavigate();

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'tasks' | 'members'>('tasks');

  // Authorization Flags
  const [isProjectAdmin, setIsProjectAdmin] = useState(false);

  // Modals state
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskStatus, setTaskStatus] = useState('TODO');
  const [taskPriority, setTaskPriority] = useState('MEDIUM');
  const [taskAssignee, setTaskAssignee] = useState('');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskError, setTaskError] = useState('');
  const [taskLoading, setTaskLoading] = useState(false);

  // Add Member state
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState('MEMBER');
  const [memberError, setMemberError] = useState('');
  const [memberLoading, setModalMemberLoading] = useState(false);

  // Edit Project state
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [editProjName, setEditProjName] = useState('');
  const [editProjDesc, setEditProjDesc] = useState('');
  const [projError, setProjError] = useState('');
  const [projLoading, setProjLoading] = useState(false);

  const fetchProjectDetails = async () => {
    if (!projectId) return;
    try {
      setLoading(true);
      const response = await apiFetch(`/api/projects/${projectId}`);
      if (response.status === 'success') {
        const proj: Project = response.data.project;
        setProject(proj);
        
        // Compute admin permissions
        const isOwner = proj.ownerId === user?.id;
        const userMembership = proj.members.find((m) => m.userId === user?.id);
        const isAdmin = userMembership?.role === 'ADMIN' || isOwner;
        setIsProjectAdmin(isAdmin);

        // Prep settings input
        setEditProjName(proj.name);
        setEditProjDesc(proj.description || '');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch project details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjectDetails();
  }, [projectId]);

  // Task Handlers
  const handleOpenCreateTask = () => {
    setEditingTask(null);
    setTaskTitle('');
    setTaskDesc('');
    setTaskStatus('TODO');
    setTaskPriority('MEDIUM');
    setTaskAssignee('');
    setTaskDueDate('');
    setTaskError('');
    setShowTaskModal(true);
  };

  const handleOpenEditTask = (task: Task) => {
    setEditingTask(task);
    setTaskTitle(task.title);
    setTaskDesc(task.description || '');
    setTaskStatus(task.status);
    setTaskPriority(task.priority);
    setTaskAssignee(task.assigneeId || '');
    
    // Format date for datetime-local (YYYY-MM-DDTHH:mm) or date picker YYYY-MM-DD
    if (task.dueDate) {
      const date = new Date(task.dueDate);
      setTaskDueDate(date.toISOString().split('T')[0]);
    } else {
      setTaskDueDate('');
    }
    
    setTaskError('');
    setShowTaskModal(true);
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setTaskError('');

    if (!taskTitle.trim()) {
      setTaskError('Task title is required');
      return;
    }

    try {
      setTaskLoading(true);
      const formattedDate = taskDueDate ? new Date(taskDueDate).toISOString() : null;

      const payload = {
        title: taskTitle,
        description: taskDesc,
        status: taskStatus,
        priority: taskPriority,
        dueDate: formattedDate,
        assigneeId: taskAssignee || null,
        projectId,
      };

      let response;
      if (editingTask) {
        // Update task
        response = await apiFetch(`/api/tasks/${editingTask.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        // Create task
        response = await apiFetch('/api/tasks', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }

      if (response.status === 'success') {
        setShowTaskModal(false);
        fetchProjectDetails();
      }
    } catch (err: any) {
      setTaskError(err.message || 'Failed to save task');
    } finally {
      setTaskLoading(false);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      const response = await apiFetch(`/api/tasks/${taskId}`, {
        method: 'DELETE',
      });
      if (response.ok || response.status === 'success') {
        fetchProjectDetails();
      }
    } catch (err: any) {
      alert(err.message || 'Failed to delete task');
    }
  };

  const handleQuickStatusChange = async (task: Task, newStatus: string) => {
    try {
      const response = await apiFetch(`/api/tasks/${task.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          status: newStatus,
        }),
      });
      if (response.status === 'success') {
        fetchProjectDetails();
      }
    } catch (err: any) {
      alert(err.message || 'Failed to update task status');
    }
  };

  // Member Handlers
  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setMemberError('');

    if (!memberEmail.trim()) {
      setMemberError('Email is required');
      return;
    }

    try {
      setModalMemberLoading(true);
      const response = await apiFetch(`/api/projects/${projectId}/members`, {
        method: 'POST',
        body: JSON.stringify({
          email: memberEmail,
          role: memberRole,
        }),
      });

      if (response.status === 'success') {
        setMemberEmail('');
        fetchProjectDetails();
      }
    } catch (err: any) {
      setMemberError(err.message || 'Failed to add member');
    } finally {
      setModalMemberLoading(false);
    }
  };

  const handleUpdateMemberRole = async (userId: string, role: string) => {
    try {
      const response = await apiFetch(`/api/projects/${projectId}/members/${userId}`, {
        method: 'PUT',
        body: JSON.stringify({ role }),
      });
      if (response.status === 'success') {
        fetchProjectDetails();
      }
    } catch (err: any) {
      alert(err.message || 'Failed to update member role');
    }
  };

  const handleRemoveMember = async (userId: string) => {
    if (!window.confirm('Are you sure you want to remove this member? Tasks assigned to them will be unassigned.')) return;
    try {
      const response = await apiFetch(`/api/projects/${projectId}/members/${userId}`, {
        method: 'DELETE',
      });
      if (response.ok || response.status === 'success') {
        fetchProjectDetails();
      }
    } catch (err: any) {
      alert(err.message || 'Failed to remove member');
    }
  };

  // Project Management Handlers
  const handleUpdateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setProjError('');

    if (!editProjName.trim()) {
      setProjError('Project name is required');
      return;
    }

    try {
      setProjLoading(true);
      const response = await apiFetch(`/api/projects/${projectId}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: editProjName,
          description: editProjDesc,
        }),
      });

      if (response.status === 'success') {
        setShowSettingsModal(false);
        fetchProjectDetails();
      }
    } catch (err: any) {
      setProjError(err.message || 'Failed to update project settings');
    } finally {
      setProjLoading(false);
    }
  };

  const handleDeleteProject = async () => {
    if (!window.confirm('CRITICAL WARNING: This will permanently delete this project and all its tasks. This action cannot be undone. Do you wish to continue?')) return;
    try {
      setProjLoading(true);
      const response = await apiFetch(`/api/projects/${projectId}`, {
        method: 'DELETE',
      });
      if (response.ok || response.status === 'success') {
        navigate('/dashboard');
      }
    } catch (err: any) {
      alert(err.message || 'Failed to delete project');
    } finally {
      setProjLoading(false);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    });
  };

  const isOverdue = (task: Task) => {
    if (task.status === 'DONE' || !task.dueDate) return false;
    return new Date(task.dueDate) < new Date();
  };

  if (loading) {
    return (
      <div className="spinner-wrapper">
        <div className="spinner"></div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="empty-state" style={{ minHeight: '300px' }}>
        <AlertCircle size={48} color="#ef4444" />
        <h2>Project Not Found</h2>
        <p>This project may have been deleted, or you don't have access to it.</p>
        <button className="btn-secondary" onClick={() => navigate('/dashboard')}>
          <ArrowLeft size={16} /> Back to Dashboard
        </button>
      </div>
    );
  }

  // Filter Tasks by Columns
  const columns = [
    { id: 'TODO', title: 'To Do', color: 'var(--status-todo)' },
    { id: 'IN_PROGRESS', title: 'In Progress', color: 'var(--status-inprogress)' },
    { id: 'REVIEW', title: 'Under Review', color: 'var(--status-review)' },
    { id: 'DONE', title: 'Completed', color: 'var(--status-done)' },
  ];

  return (
    <div>
      {/* Navigation & Header */}
      <button 
        onClick={() => navigate('/dashboard')} 
        style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px' }}
      >
        <ArrowLeft size={16} />
        <span>Back to Dashboard</span>
      </button>

      <div className="project-header-row">
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: '32px', fontWeight: 800 }}>{project.name}</h1>
          <p className="project-meta">{project.description || 'No description provided.'}</p>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          {isProjectAdmin && (
            <button className="btn-secondary" onClick={() => setShowSettingsModal(true)}>
              <Settings size={18} />
              <span>Project Settings</span>
            </button>
          )}
          <button className="btn-primary" onClick={handleOpenCreateTask}>
            <Plus size={18} />
            <span>Create Task</span>
          </button>
        </div>
      </div>

      {/* Tabs Menu */}
      <div className="tab-container">
        <button 
          className={`tab-btn ${activeTab === 'tasks' ? 'active' : ''}`}
          onClick={() => setActiveTab('tasks')}
        >
          Tasks Board
        </button>
        <button 
          className={`tab-btn ${activeTab === 'members' ? 'active' : ''}`}
          onClick={() => setActiveTab('members')}
        >
          Team Members ({project.members.length})
        </button>
      </div>

      {/* Content Panels */}
      {activeTab === 'tasks' ? (
        <div className="board-container">
          {columns.map((col) => {
            const columnTasks = project.tasks.filter((t) => t.status === col.id);
            return (
              <div key={col.id} className="board-column">
                <div className="column-header">
                  <span className="column-title">
                    <span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', backgroundColor: col.color }}></span>
                    <span>{col.title}</span>
                  </span>
                  <span className="column-count">{columnTasks.length}</span>
                </div>

                <div className="task-cards-list">
                  {columnTasks.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '32px 12px', color: 'var(--text-muted)', fontSize: '13px', border: '1px dashed rgba(255,255,255,0.03)', borderRadius: '8px' }}>
                      No tasks
                    </div>
                  ) : (
                    columnTasks.map((task) => (
                      <div key={task.id} className="task-card glass-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                          <span className={`priority-badge ${task.priority.toLowerCase()}`}>
                            {task.priority}
                          </span>
                          
                          <div style={{ display: 'flex', gap: '4px' }}>
                            <button 
                              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '2px' }}
                              onClick={() => handleOpenEditTask(task)}
                            >
                              <Edit size={13} />
                            </button>
                            {(isProjectAdmin || task.assigneeId === user?.id) && (
                              <button 
                                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '2px' }}
                                onClick={() => handleDeleteTask(task.id)}
                              >
                                <Trash2 size={13} style={{ color: '#ef4444' }} />
                              </button>
                            )}
                          </div>
                        </div>

                        <h3 className="task-title" style={{ marginTop: '8px' }}>{task.title}</h3>
                        {task.description && (
                          <p className="task-description-excerpt">{task.description}</p>
                        )}

                        {/* Quick Action select status change */}
                        <div style={{ marginTop: '12px' }}>
                          <select 
                            className="role-select-compact" 
                            style={{ width: '100%', fontSize: '11px', background: 'rgba(255,255,255,0.03)' }}
                            value={task.status}
                            onChange={(e) => handleQuickStatusChange(task, e.target.value)}
                          >
                            <option value="TODO">To Do</option>
                            <option value="IN_PROGRESS">In Progress</option>
                            <option value="REVIEW">Review</option>
                            <option value="DONE">Completed</option>
                          </select>
                        </div>

                        <div className="task-card-footer">
                          {task.dueDate ? (
                            <span 
                              style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: isOverdue(task) ? '#f87171' : 'var(--text-muted)', fontWeight: isOverdue(task) ? 600 : 'normal' }}
                            >
                              <Calendar size={12} />
                              <span>{formatDate(task.dueDate)}</span>
                            </span>
                          ) : (
                            <span></span>
                          )}

                          {task.assignee ? (
                            <div className="assignee-bubble" title={`Assigned to ${task.assignee.name}`}>
                              {getInitials(task.assignee.name)}
                            </div>
                          ) : (
                            <span className="unassigned-text">Unassigned</span>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Team Members Tab */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          {/* Add Team Member form (Project Admin Only) */}
          {isProjectAdmin && (
            <div className="glass-panel" style={{ maxWidth: '600px' }}>
              <h2 style={{ fontSize: '18px', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
                <UserPlus size={18} color="currentColor" />
                <span>Add Member to Project</span>
              </h2>

              {memberError && (
                <div className="form-error" style={{ marginBottom: '16px', padding: '10px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '6px' }}>
                  {memberError}
                </div>
              )}

              <form onSubmit={handleAddMember} style={{ display: 'flex', gap: '16px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
                <div className="form-group" style={{ flex: 1, minWidth: '200px', marginBottom: 0 }}>
                  <label>User Email Address</label>
                  <input
                    type="email"
                    className="glass-input"
                    placeholder="user@example.com"
                    value={memberEmail}
                    onChange={(e) => setMemberEmail(e.target.value)}
                    disabled={memberLoading}
                    required
                  />
                </div>
                <div className="form-group" style={{ width: '130px', marginBottom: 0 }}>
                  <label>Project Role</label>
                  <select 
                    className="glass-input glass-select"
                    value={memberRole}
                    onChange={(e) => setMemberRole(e.target.value)}
                    disabled={memberLoading}
                  >
                    <option value="MEMBER">Member</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                </div>
                <button 
                  type="submit" 
                  className="btn-primary" 
                  style={{ height: '45px' }}
                  disabled={memberLoading}
                >
                  {memberLoading ? 'Adding...' : 'Add User'}
                </button>
              </form>
            </div>
          )}

          {/* Members List */}
          <div className="glass-panel">
            <h2 style={{ fontSize: '18px', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px' }}>
              <Users size={18} color="currentColor" />
              <span>Project Team members</span>
            </h2>

            <div className="members-list">
              {project.members.map((mem) => {
                const isOwner = project.ownerId === mem.userId;
                return (
                  <div key={mem.userId} className="member-card glass-card">
                    <div className="member-profile">
                      <div className="avatar">
                        {getInitials(mem.user.name)}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600 }}>{mem.user.name}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{mem.user.email}</div>
                      </div>
                    </div>

                    <div className="member-actions">
                      {isOwner ? (
                        <span className="member-role-badge owner">Owner</span>
                      ) : (
                        <>
                          {isProjectAdmin && mem.userId !== user?.id ? (
                            <>
                              <select 
                                className="role-select-compact"
                                value={mem.role}
                                onChange={(e) => handleUpdateMemberRole(mem.userId, e.target.value)}
                              >
                                <option value="MEMBER">Member</option>
                                <option value="ADMIN">Admin</option>
                              </select>
                              <button 
                                style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer', padding: '4px' }}
                                onClick={() => handleRemoveMember(mem.userId)}
                                title="Remove member"
                              >
                                <Trash2 size={16} />
                              </button>
                            </>
                          ) : (
                            <span className="member-role-badge">{mem.role}</span>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Task Creation & Update Modal */}
      {showTaskModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 style={{ fontSize: '20px', fontWeight: 700 }}>
                {editingTask ? 'Edit Task Details' : 'Create Project Task'}
              </h3>
              <button className="modal-close" onClick={() => setShowTaskModal(false)}>×</button>
            </div>

            {taskError && (
              <div className="form-error" style={{ marginBottom: '16px', padding: '10px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '6px' }}>
                {taskError}
              </div>
            )}

            <form onSubmit={handleSaveTask}>
              <div className="form-group">
                <label>Task Title</label>
                <input
                  type="text"
                  className="glass-input"
                  placeholder="Task title"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  disabled={taskLoading}
                  required
                />
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea
                  className="glass-input"
                  rows={3}
                  placeholder="Provide instructions, subtasks, or updates..."
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                  disabled={taskLoading}
                  style={{ resize: 'none' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label>Status</label>
                  <select 
                    className="glass-input glass-select"
                    value={taskStatus}
                    onChange={(e) => setTaskStatus(e.target.value)}
                    disabled={taskLoading}
                  >
                    <option value="TODO">To Do</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="REVIEW">Under Review</option>
                    <option value="DONE">Completed</option>
                  </select>
                </div>
                
                <div className="form-group">
                  <label>Priority</label>
                  <select 
                    className="glass-input glass-select"
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value)}
                    disabled={taskLoading}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label>Assignee</label>
                  <select 
                    className="glass-input glass-select"
                    value={taskAssignee}
                    onChange={(e) => setTaskAssignee(e.target.value)}
                    disabled={taskLoading}
                  >
                    <option value="">Unassigned</option>
                    {project.members.map((mem) => (
                      <option key={mem.userId} value={mem.userId}>{mem.user.name}</option>
                    ))}
                  </select>
                </div>
                
                <div className="form-group">
                  <label>Due Date</label>
                  <input
                    type="date"
                    className="glass-input"
                    value={taskDueDate}
                    onChange={(e) => setTaskDueDate(e.target.value)}
                    disabled={taskLoading}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px' }}>
                <button 
                  type="button" 
                  className="btn-secondary" 
                  onClick={() => setShowTaskModal(false)}
                  disabled={taskLoading}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="btn-primary"
                  disabled={taskLoading}
                >
                  {taskLoading ? 'Saving...' : 'Save Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Project Settings Modal */}
      {showSettingsModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 style={{ fontSize: '20px', fontWeight: 700 }}>Project Settings</h3>
              <button className="modal-close" onClick={() => setShowSettingsModal(false)}>×</button>
            </div>

            {projError && (
              <div className="form-error" style={{ marginBottom: '16px', padding: '10px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '6px' }}>
                {projError}
              </div>
            )}

            <form onSubmit={handleUpdateProject}>
              <div className="form-group">
                <label>Project Name</label>
                <input
                  type="text"
                  className="glass-input"
                  value={editProjName}
                  onChange={(e) => setEditProjName(e.target.value)}
                  disabled={projLoading}
                  required
                />
              </div>

              <div className="form-group" style={{ marginBottom: '24px' }}>
                <label>Project Description</label>
                <textarea
                  className="glass-input"
                  rows={3}
                  value={editProjDesc}
                  onChange={(e) => setEditProjDesc(e.target.value)}
                  disabled={projLoading}
                  style={{ resize: 'none' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button 
                  type="button" 
                  className="btn-danger"
                  onClick={handleDeleteProject}
                  disabled={projLoading}
                >
                  <Trash2 size={16} /> Delete Project
                </button>
                
                <div style={{ display: 'flex', gap: '12px' }}>
                  <button 
                    type="button" 
                    className="btn-secondary" 
                    onClick={() => setShowSettingsModal(false)}
                    disabled={projLoading}
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="btn-primary"
                    disabled={projLoading}
                  >
                    {projLoading ? 'Saving...' : 'Save Settings'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectDetails;
