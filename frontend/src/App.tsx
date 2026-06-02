import { useState, useEffect, type FormEvent } from 'react';
import './App.css';

interface DiagnosticStats {
  memoryUsageMB: number;
  cpuCount: number;
  threadCount: number;
}

interface ApiStatus {
  status: string;
  uptime: string;
  runtime: string;
  os: string;
  environment: string;
  containerized: boolean;
  diagnostics: DiagnosticStats;
}

interface DeploymentTask {
  id?: string;
  Id?: string;
  title?: string;
  Title?: string;
  status?: string;
  Status?: string;
  description?: string;
  Description?: string;
}

interface LogEntry {
  timestamp: string;
  message: string;
  type: 'info' | 'success' | 'error' | 'warning';
}

function App() {
  const [apiConnected, setApiConnected] = useState<boolean | null>(null);
  const [statusData, setStatusData] = useState<ApiStatus | null>(null);
  const [tasks, setTasks] = useState<DeploymentTask[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');

  // Use relative path so that Vite dev proxy or Nginx proxies requests to the backend API container
  const API_BASE = '';

  const addLog = (message: string, type: 'info' | 'success' | 'error' | 'warning' = 'info') => {
    const newLog: LogEntry = {
      timestamp: new Date().toLocaleTimeString(),
      message,
      type
    };
    setLogs(prev => [newLog, ...prev].slice(0, 30));
  };

  const fetchStatus = async () => {
    try {
      addLog(`Polling API status from ${API_BASE}/api/status...`, 'info');
      const response = await fetch(`${API_BASE}/api/status`);
      if (!response.ok) throw new Error('API status response not OK');
      const data: ApiStatus = await response.json();
      setStatusData(data);
      setApiConnected(true);
      addLog('Successfully connected to ASP.NET Core API', 'success');
    } catch (err: unknown) {
      setApiConnected(false);
      addLog('Failed to connect to backend Web API. Hosting mock server...', 'error');
      // Set mock fallback data
      setStatusData({
        status: "Offline",
        uptime: "0d 0h 0m 0s",
        runtime: "Local Browser Sandbox (.NET unavailable)",
        os: navigator.userAgent.split(')')[0].split('(')[1] || "Unknown OS",
        environment: "Local Mock",
        containerized: false,
        diagnostics: {
          memoryUsageMB: 42,
          cpuCount: navigator.hardwareConcurrency || 4,
          threadCount: 12
        }
      });
    }
  };

  const fetchTasks = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/tasks`);
      if (!response.ok) throw new Error('API tasks response not OK');
      const data: DeploymentTask[] = await response.json();
      setTasks(data);
      addLog(`Loaded ${data.length} tasks from active backend container`, 'success');
    } catch (err: unknown) {
      // Fallback local storage
      const fallbackTasks = localStorage.getItem('mock_tasks');
      if (fallbackTasks) {
        setTasks(JSON.parse(fallbackTasks));
      } else {
        const initialMock: DeploymentTask[] = [
          { id: "mock1", title: "Build & Deploy Container Orchestrator", status: "Active", description: "Spin up the stack via docker-compose" },
          { id: "mock2", title: "Verify Network Bridging", status: "Pending", description: "Ensure Nginx proxies requests to backend API" }
        ];
        setTasks(initialMock);
        localStorage.setItem('mock_tasks', JSON.stringify(initialMock));
      }
    }
  };

  useEffect(() => {
    addLog('Developer Portal Dashboard Initialized.', 'info');
    fetchStatus();
    fetchTasks();

    const interval = setInterval(fetchStatus, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleAddTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const reqData = { title: newTitle, description: newDesc };

    if (apiConnected) {
      try {
        addLog(`Creating task "${newTitle}" in backend...`, 'info');
        const response = await fetch(`${API_BASE}/api/tasks`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(reqData)
        });
        if (!response.ok) throw new Error('Failed to create task');
        const newTask: DeploymentTask = await response.json();
        setTasks(prev => [...prev, newTask]);
        addLog(`Successfully created task #${newTask.id}`, 'success');
      } catch (err) {
        addLog('Failed to save task to backend API.', 'error');
      }
    } else {
      // Offline mock storage
      const newTask: DeploymentTask = {
        id: Math.random().toString(36).substr(2, 8),
        title: newTitle,
        status: "Active",
        description: newDesc || "No description provided"
      };
      const updated = [...tasks, newTask];
      setTasks(updated);
      localStorage.setItem('mock_tasks', JSON.stringify(updated));
      addLog(`Created mock task #${newTask.id} (Saved to localStorage)`, 'warning');
    }

    setNewTitle('');
    setNewDesc('');
  };

  const handleDeleteTask = async (id: string) => {
    if (apiConnected) {
      try {
        addLog(`Deleting task #${id} in backend...`, 'info');
        const response = await fetch(`${API_BASE}/api/tasks/${id}`, {
          method: 'DELETE'
        });
        if (!response.ok) throw new Error('Failed to delete task');
        setTasks(prev => prev.filter(t => t.Id !== id && t.id !== id));
        addLog(`Successfully deleted task #${id}`, 'success');
      } catch (err) {
        addLog(`Failed to delete task #${id} from backend API.`, 'error');
      }
    } else {
      const updated = tasks.filter(t => t.id !== id);
      setTasks(updated);
      localStorage.setItem('mock_tasks', JSON.stringify(updated));
      addLog(`Deleted mock task #${id} (Saved to localStorage)`, 'warning');
    }
  };

  return (
    <div className="dashboard-container animate-fade-in">
      {/* Header */}
      <header className="dashboard-header">
        <div className="brand-section">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="hsl(var(--primary))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M2 17L12 22L22 17" stroke="hsl(var(--primary))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M2 12L12 17L22 12" stroke="hsl(var(--primary))" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <span className="brand-logo">OrchestratorX</span>
          <span className="status-badge">
            <span className={`status-indicator ${apiConnected ? 'active' : 'error'}`}></span>
            API Connect: {apiConnected === null ? 'Checking...' : apiConnected ? 'Connected' : 'Offline'}
          </span>
        </div>
        <div className="header-meta" style={{ fontSize: '0.85rem', color: 'hsl(var(--text-secondary))' }}>
          Docker stack Orchestration v1.0
        </div>
      </header>

      {/* Grid Layout */}
      <div className="dashboard-grid">
        {/* Left Column: Diagnostics & Microservices */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Metrics Row */}
          <div className="metrics-row">
            <div className="glass-card metric-card">
              <span className="metric-label">Stack Environment</span>
              <span className="metric-value" style={{ fontSize: '1.5rem', color: 'hsl(var(--info))' }}>
                {statusData?.environment || 'Checking...'}
              </span>
              <span className="metric-footer" style={{ color: 'hsl(var(--text-secondary))' }}>
                {statusData?.containerized ? '🐳 Running in Docker' : '💻 Host Run Mode'}
              </span>
            </div>

            <div className="glass-card metric-card">
              <span className="metric-label">Uptime</span>
              <span className="metric-value" style={{ fontSize: '1.3rem' }}>
                {statusData?.uptime || '0d 0h 0m 0s'}
              </span>
              <span className="metric-footer">API Server Online</span>
            </div>

            <div className="glass-card metric-card">
              <span className="metric-label">CPU / RAM Allocation</span>
              <span className="metric-value">
                {statusData?.diagnostics.memoryUsageMB ?? 0} MB
              </span>
              <span className="metric-footer" style={{ color: 'hsl(var(--text-secondary))' }}>
                Cores: {statusData?.diagnostics.cpuCount ?? 0} | Threads: {statusData?.diagnostics.threadCount ?? 0}
              </span>
            </div>
          </div>

          {/* Microservices Status Visualizer */}
          <div className="glass-card card-content">
            <h2 className="section-title">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="2" width="20" height="8" rx="2" ry="2" />
                <rect x="2" y="14" width="20" height="8" rx="2" ry="2" />
                <line x1="6" y1="6" x2="6.01" y2="6" />
                <line x1="6" y1="18" x2="6.01" y2="18" />
              </svg>
              Microservices Cluster
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'hsl(var(--text-secondary))', marginBottom: '1rem' }}>
              Current containers configured in docker-compose stack and their access ports.
            </p>

            <div className="services-status-grid">
              <div className="service-status-card">
                <div className="service-info">
                  <span className="service-name">frontend-react</span>
                  <span className="service-port">nginx | port 8080</span>
                </div>
                <span className="status-indicator active"></span>
              </div>

              <div className="service-status-card">
                <div className="service-info">
                  <span className="service-name">backend-dotnet</span>
                  <span className="service-port">Kestrel | port 5000</span>
                </div>
                <span className={`status-indicator ${apiConnected ? 'active' : 'error'}`}></span>
              </div>

              <div className="service-status-card">
                <div className="service-info">
                  <span className="service-name">nginx-proxy</span>
                  <span className="service-port">proxy | port 80</span>
                </div>
                <span className={`status-indicator ${apiConnected ? 'active' : 'error'}`}></span>
              </div>
            </div>

            <div style={{ marginTop: '1.5rem', fontSize: '0.85rem' }}>
              <strong>Host Runtime:</strong> <span style={{ fontFamily: 'var(--font-mono)', color: 'hsl(var(--text-secondary))' }}>{statusData?.runtime}</span>
              <br />
              <strong>Host OS:</strong> <span style={{ fontFamily: 'var(--font-mono)', color: 'hsl(var(--text-secondary))' }}>{statusData?.os}</span>
            </div>
          </div>

          {/* Console Log Terminal */}
          <div className="glass-card card-content">
            <h2 className="section-title">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="4 17 10 11 4 5" />
                <line x1="12" y1="19" x2="20" y2="19" />
              </svg>
              Stack Orchestration Logs
            </h2>
            <div className="console-log">
              {logs.length === 0 ? (
                <div className="log-entry">
                  <span className="log-message">Waiting for events...</span>
                </div>
              ) : (
                logs.map((log, index) => (
                  <div key={index} className="log-entry" style={{
                    color: log.type === 'success' ? '#10b981' : log.type === 'error' ? '#ef4444' : log.type === 'warning' ? '#f59e0b' : '#9ca3af'
                  }}>
                    <span className="log-time">[{log.timestamp}]</span>
                    <span className="log-message">{log.message}</span>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

        {/* Right Column: Configurations / Tasks Manager */}
        <div>
          <div className="glass-card card-content" style={{ height: 'calc(100% - 3rem)' }}>
            <h2 className="section-title">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <polyline points="10 9 9 9 8 9" />
              </svg>
              Deployment Notes
            </h2>
            <p style={{ fontSize: '0.85rem', color: 'hsl(var(--text-secondary))', marginBottom: '1.25rem' }}>
              Add and monitor active container deployment configuration tasks.
            </p>

            <div className="task-list">
              {tasks.map((task) => (
                <div className="task-item" key={task.id || task.Id}>
                  <div className="task-info">
                    <span className="task-title">{task.title || task.Title}</span>
                    <span className="task-desc">{task.description || task.Description}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className={`task-status ${task.status === 'Active' || task.Status === 'Active' ? 'status-active' : 'status-pending'}`}>
                      {task.status || task.Status}
                    </span>
                    <button className="btn-delete" onClick={() => handleDeleteTask(task.id || task.Id || '')} title="Remove task">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        <line x1="10" y1="11" x2="10" y2="17" />
                        <line x1="14" y1="11" x2="14" y2="17" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
              {tasks.length === 0 && (
                <div style={{ textAlign: 'center', color: 'hsl(var(--text-secondary))', padding: '2rem 0' }}>
                  No tasks tracked. Create one below!
                </div>
              )}
            </div>

            <form onSubmit={handleAddTask} className="task-form">
              <div className="form-group">
                <label htmlFor="task-title">Task Title</label>
                <input
                  id="task-title"
                  type="text"
                  placeholder="e.g. Verify PostgreSQL link"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="form-input"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="task-desc">Details</label>
                <input
                  id="task-desc"
                  type="text"
                  placeholder="e.g. Verify database migrations run in compose"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="form-input"
                />
              </div>

              <button type="submit" className="btn-primary">Add Task Configuration</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
