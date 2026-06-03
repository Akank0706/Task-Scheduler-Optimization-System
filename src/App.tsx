import React, { useState, useEffect, useMemo } from 'react';
import { 
  LayoutDashboard, 
  ListTodo, 
  Calendar, 
  Zap, 
  BarChart3, 
  Settings as SettingsIcon, 
  Play, 
  Bell, 
  Plus, 
  Search, 
  Filter, 
  Trash2, 
  Edit3, 
  CheckCircle, 
  AlertTriangle, 
  Clock, 
  HelpCircle, 
  ChevronRight, 
  Download,
  Github,
  Award,
  Cpu,
  RefreshCw,
  Users,
  Briefcase,
  Layers,
  ArrowRightLeft,
  Settings,
  Info
} from 'lucide-react';
import { Task, Resource, ScheduleAssignment, RunHistoryItem } from './types';
import { 
  DEFAULT_TASKS, 
  DEFAULT_RESOURCES, 
  CPSAT_PLAN, 
  runGreedySchedule, 
  runOptimization, 
  computeScheduleKpis 
} from './scheduler';

export default function App() {
  // Navigation / SPA routing
  const [activePage, setActivePage] = useState<'dashboard' | 'tasks' | 'schedule' | 'optimizer' | 'analytics' | 'settings'>('dashboard');
  
  // App Core State
  const [tasks, setTasks] = useState<Task[]>(DEFAULT_TASKS);
  const [resources, setResources] = useState<Resource[]>(DEFAULT_RESOURCES);
  
  // Configured Solver State
  const [solverConfig, setSolverConfig] = useState({
    algorithm: 'cpsat' as 'greedy' | 'cpsat' | 'hybrid',
    objective: 'lateness' as string,
    respectDeps: true,
    enforceSkills: true,
    enforceShifts: true,
    respectMaxHrs: true,
    allowOvertime: false,
    multiSkill: false,
    timeLimit: 10,
    priorityWeight: 1.0,
    latenessPenalty: 100
  });

  // Calculate live assignments and metrics in real time whenever state changes!
  const currentPlan = useMemo(() => {
    return runOptimization(
      tasks, 
      resources, 
      solverConfig.algorithm, 
      solverConfig.objective, 
      solverConfig.priorityWeight, 
      solverConfig.latenessPenalty,
      solverConfig.enforceShifts,
      solverConfig.enforceSkills,
      solverConfig.respectDeps
    );
  }, [
    tasks, 
    resources, 
    solverConfig.algorithm, 
    solverConfig.objective, 
    solverConfig.priorityWeight, 
    solverConfig.latenessPenalty,
    solverConfig.enforceShifts,
    solverConfig.enforceSkills,
    solverConfig.respectDeps
  ]);

  const kpis = useMemo(() => {
    return computeScheduleKpis(currentPlan, tasks);
  }, [currentPlan, tasks]);

  // UI state variables
  const [searchQuery, setSearchQuery] = useState('');
  const [skillFilter, setSkillFilter] = useState('all');
  const [prioritySort, setPrioritySort] = useState('desc');
  const [ganttUnit, setGanttUnit] = useState<'hours' | 'days'>('hours');
  const [ganttZoom, setGanttZoom] = useState<number>(1.2);
  const [hoveredTask, setHoveredTask] = useState<{
    task: Task;
    assignment: ScheduleAssignment;
    clientX: number;
    clientY: number;
  } | null>(null);

  // Notification Bell tracker
  const [notifBell, setNotifBell] = useState(true);
  const [notifications, setNotifications] = useState([
    { id: 1, text: "Welcome to TaskOpt Controller v2.1.0", type: "info", time: "Just now" },
    { id: 2, text: "R2 Sarah Chen assigned to T7 Mobile Responsive (At Risk)", type: "warning", time: "10m ago" },
    { id: 3, text: "CP-SAT optimization solver completed execution successfully.", type: "success", time: "1h ago" }
  ]);

  // Solver Simulation State Page 4
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [optimizationComplete, setOptimizationComplete] = useState(true);
  const [optimizeSteps, setOptimizeSteps] = useState<string[]>([]);
  
  // Dynamic Inline adding state
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [newTaskForm, setNewTaskForm] = useState({
    name: '',
    priority: 3,
    skill: 'backend',
    deadline: 24,
    duration: 4,
    profit: 30,
    depsStr: ''
  });

  // Activity Log
  const [activityFeed, setActivityFeed] = useState([
    { id: 1, type: "success", text: "T3 completed on time", time: "2m ago" },
    { id: 2, type: "info", text: "Optimizer ran — 94% on-time", time: "15m ago" },
    { id: 3, type: "warning", text: "T7 deadline approaching - At Risk", time: "45m ago" },
    { id: 4, type: "danger", text: "T12 accessibility audit missed deadline", time: "2h ago" },
    { id: 5, type: "info", text: "R2 assigned to frontend pipeline UI", time: "3h ago" },
    { id: 6, type: "success", text: "Schedule re-optimized with solver engine", time: "5h ago" }
  ]);

  // Animated numbers variables
  const [animatedOnTime, setAnimatedOnTime] = useState(0);
  const [animatedLateness, setAnimatedLateness] = useState(0);
  const [animatedUtilization, setAnimatedUtilization] = useState(0);

  useEffect(() => {
    // Basic counter increment simulations
    let start = 0;
    const targetOnTime = kpis.onTimePct;
    const targetLateness = kpis.totalLateness;
    const targetUtil = Math.round(
      ((Object.values(kpis.resourceUtil) as number[]).reduce((a: number, b: number) => a + b, 0) / 
      (resources.length * 24)) * 100
    ) || 78;

    const interval = setInterval(() => {
      start += 2;
      if (start >= 100) {
        setAnimatedOnTime(targetOnTime);
        setAnimatedLateness(targetLateness);
        setAnimatedUtilization(targetUtil);
        clearInterval(interval);
      } else {
        setAnimatedOnTime(Math.round(start * (targetOnTime / 100) * 10) / 10);
        setAnimatedLateness(Math.round(start * (targetLateness / 100)));
        setAnimatedUtilization(Math.round(start * (targetUtil / 100)));
      }
    }, 12);
    return () => clearInterval(interval);
  }, [kpis, resources.length]);

  // Stagger navigation animate indicators
  const [staggerNav, setStaggerNav] = useState(false);
  useEffect(() => {
    setStaggerNav(true);
  }, []);

  const runOptimizerSimulator = () => {
    setIsOptimizing(true);
    setOptimizationComplete(false);
    setOptimizeSteps([]);

    const logMessages = [
      "Initializing search-space node tree...",
      "Loaded 12 interval decision variables...",
      "Binding strict skill-matching matrices...",
      "Enforcing topological precedence order logic...",
      "Executing Branch-and-Bound recursive pruning...",
      "Evaluating constraints boundary criteria...",
      "Feasible objective bounds detected (weighted penalty)...",
      "Found Optimal schedule assignment matrix!"
    ];

    logMessages.forEach((msg, idx) => {
      setTimeout(() => {
        setOptimizeSteps(prev => [...prev, `${idx + 1} // ${msg}`]);
      }, (idx + 1) * 150);
    });

    setTimeout(() => {
      setIsOptimizing(false);
      setOptimizationComplete(true);
      // Put a nice success activity item
      setActivityFeed(prev => [
        { id: Date.now(), type: "success", text: `Active schedule optimized using ${solverConfig.algorithm.toUpperCase()}`, time: "Just now" },
        ...prev
      ]);
    }, 1500);
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskForm.name.trim()) return;

    const nextIdNum = Math.max(...tasks.map(t => parseInt(t.id.replace('T', ''), 10) || 0)) + 1;
    const nextId = `T${nextIdNum}`;

    const parsedDeps = newTaskForm.depsStr
      ? newTaskForm.depsStr.split(',').map(d => d.trim().toUpperCase()).filter(d => tasks.some(t => t.id === d))
      : [];

    const item: Task = {
      id: nextId,
      name: newTaskForm.name,
      priority: Number(newTaskForm.priority),
      skill: newTaskForm.skill,
      deadline: Number(newTaskForm.deadline),
      duration: Number(newTaskForm.duration),
      profit: Number(newTaskForm.profit),
      deps: parsedDeps
    };

    setTasks(prev => [...prev, item]);
    setActivityFeed(prev => [
      { id: Date.now(), type: "info", text: `Created task ${nextId}: ${item.name}`, time: "Just now" },
      ...prev
    ]);

    // reset
    setNewTaskForm({
      name: '',
      priority: 3,
      skill: 'backend',
      deadline: 24,
      duration: 4,
      profit: 30,
      depsStr: ''
    });
    setShowAddForm(false);
  };

  const handleDeleteTask = (id: string) => {
    setTasks(prev => prev.filter(t => t.id !== id));
    setActivityFeed(prev => [
      { id: Date.now(), type: "danger", text: `Removed task ${id} from database`, time: "Just now" },
      ...prev
    ]);
  };

  // Helper selectors
  const filteredTasks = useMemo(() => {
    let result = [...tasks];
    if (searchQuery.trim()) {
      result = result.filter(t => 
        t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.id.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    if (skillFilter !== 'all') {
      result = result.filter(t => t.skill === skillFilter);
    }
    result.sort((a, b) => {
      if (prioritySort === 'desc') {
        if (b.priority !== a.priority) {
          return b.priority - a.priority;
        }
        return a.deadline - b.deadline; // tiebreaker: earlier deadline first
      } else {
        if (a.priority !== b.priority) {
          return a.priority - b.priority;
        }
        return a.deadline - b.deadline; // tiebreaker: earlier deadline first
      }
    });
    return result;
  }, [tasks, searchQuery, skillFilter, prioritySort]);

  const priorityQueueTasks = useMemo(() => {
    return [...tasks].sort((a, b) => {
      if (b.priority !== a.priority) {
        return b.priority - a.priority; // higher priority first
      }
      return a.deadline - b.deadline;   // earlier deadline first
    });
  }, [tasks]);

  // Page Routing triggers
  const executeRouting = (id: 'dashboard' | 'tasks' | 'schedule' | 'optimizer' | 'analytics' | 'settings') => {
    setActivePage(id);
  };

  return (
    <div className="min-h-screen flex text-[#e2e8f0] selection:bg-[#3b82f6]/30 font-sans">
      
      {/* SIDEBAR NAVIGATION PANEL */}
      <aside className="w-[245px] shrink-0 border-r border-blue-900/30 bg-[#05080f] flex flex-col justify-between z-10 sticky top-0 h-screen">
        <div>
          {/* Logo Brand Header */}
          <div className="p-6 mb-4">
            <h1 className="text-2xl font-black tracking-widest text-[#3b82f6] font-display" style={{ textShadow: '0 0 15px rgba(59,130,246,0.4)' }}>
              ⬡ TASKOPT
            </h1>
          </div>

          {/* Navigation Items List */}
          <nav className="p-4 space-y-1">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
              { id: 'tasks', label: 'Tasks', icon: ListTodo, badge: tasks.length.toString() },
              { id: 'schedule', label: 'Schedule', icon: Calendar },
              { id: 'optimizer', label: 'Optimizer', icon: Zap, highlight: true },
              { id: 'analytics', label: 'Analytics', icon: BarChart3 },
              { id: 'settings', label: 'Settings', icon: SettingsIcon }
            ].map((item, idx) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  id={`nav-${item.id}`}
                  onClick={() => executeRouting(item.id as any)}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-lg text-xs transition-all duration-300 transform outline-none border border-transparent uppercase font-medium tracking-wider font-display ${
                    staggerNav ? 'translate-x-0 opacity-100' : '-translate-x-4 opacity-0'
                  } ${
                    isActive 
                      ? 'sidebar-active' 
                      : 'text-[#64748b] hover:text-[#e2e8f0] hover:bg-[#0d1424]/40'
                  }`}
                  style={{ transitionDelay: `${idx * 40}ms` }}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-[#3b82f6]' : 'text-[#64748b]'}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="text-[10px] font-mono font-bold bg-[#3b82f6]/10 text-[#3b82f6] border border-[#3b82f6]/20 px-1.5 py-0.5 rounded-full">
                      {item.badge}
                    </span>
                  )}
                  {item.highlight && !isActive && (
                    <span className="w-2 h-2 rounded-full bg-[#06b6d4] animate-ping" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Outer Connection Badge footer */}
        <div className="p-6 border-t border-blue-900/20 flex items-center gap-3 bg-transparent">
          <div className="status-pulse"></div>
          <div className="flex flex-col">
            <span className="text-[10px] text-[#64748b] uppercase tracking-tighter font-mono">v2.1.0</span>
            <span className="text-xs font-semibold text-[#22c55e] uppercase tracking-widest font-display">System Online</span>
          </div>
        </div>
      </aside>

      {/* MAIN LAYOUT CANVAS */}
      <main className="flex-1 flex flex-col min-w-0">
        
        {/* FIXED CONTAINER SPECIFIC TOP HEADER BAR */}
        <header className="h-[70px] border-b border-blue-900/20 bg-slate-900/20 backdrop-blur-md sticky top-0 z-25 px-8 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h2 className="text-xl font-bold uppercase tracking-widest font-display text-[#e2e8f0]">
              {activePage}
            </h2>
          </div>

          {/* KPI Mini Header Status Pills */}
          <div className="hidden lg:flex gap-2 text-[10px] font-bold uppercase tracking-widest">
            <div className="px-3 py-1.5 glass-panel border-blue-500/30 text-blue-400">
              {tasks.length} Active
            </div>
            <div className="px-3 py-1.5 glass-panel border-[#22c55e]/30 text-[#22c55e]">
              {Math.round(kpis.onTimePct)}% On-Time
            </div>
            <div className="px-3 py-1.5 glass-panel border-[#ef4444]/30 text-[#ef4444]">
              {kpis.atRiskCount} At Risk
            </div>
          </div>

          {/* Action Trigger Buttons */}
          <div className="flex items-center gap-4">
            <button 
              onClick={() => {
                executeRouting('optimizer');
                runOptimizerSimulator();
              }}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded font-bold text-xs uppercase tracking-widest transition-all hover:shadow-lg hover:shadow-blue-900/40 cursor-pointer flex items-center gap-2"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>RUN OPTIMIZER</span>
            </button>

            {/* Notification Bell with alert counter */}
            <div className="relative">
              <button 
                onClick={() => setNotifBell(prev => !prev)}
                className="w-10 h-10 rounded-lg border border-[#3b82f6]/15 hover:border-[#3b82f6]/30 flex items-center justify-center transition-all cursor-pointer bg-[#0d1424]/50 relative"
              >
                <Bell className="w-4 h-4 text-[#64748b] hover:text-[#e2e8f0]" />
                {notifBell && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#ef4444]" />
                )}
              </button>
              {/* Notification drop indicator list popup */}
              {!notifBell && (
                <div onClick={() => setNotifBell(true)} className="absolute right-0 mt-2 w-72 glass-panel p-4 rounded-xl space-y-2 z-50 text-xs">
                  <div className="flex items-center justify-between border-b border-[#3b82f6]/10 pb-2">
                    <span className="font-bold text-[#e2e8f0] uppercase tracking-wider font-display">Notifications</span>
                    <span className="text-[10px] text-[#64748b]">Clear</span>
                  </div>
                  {notifications.slice(0, 3).map(n => (
                    <div key={n.id} className="p-2 bg-[#080c14]/50 border border-transparent hover:border-[#3b82f6]/10 rounded-lg">
                      <p className="text-stone-300 font-sans">{n.text}</p>
                      <span className="text-[10px] text-[#64748b] font-mono mt-1 block">{n.time}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* User credentials avatar placeholder badge */}
            <div className="w-10 h-10 rounded-lg border border-[#3b82f6]/20 bg-[#0c1322] flex items-center justify-center font-display font-medium text-xs text-[#3b82f6] shadow-md">
              AD
            </div>
          </div>
        </header>

        {/* CONTAINER CONTENT SLATE VIEWPORTS */}
        <div className="flex-1 p-8 space-y-8 overflow-y-auto">
          
          {/* ======================================= */}
          {/* PAGE 1: DASHBOARD VIEW                  */}
          {/* ======================================= */}
          {activePage === 'dashboard' && (
            <div id="dashboard" className="space-y-8 animate-fadeIn">
              
              {/* SECTION A: KPI STATS ROW */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                              {/* KPI Card 1: Total Tasks */}
                <div className="p-6 rounded-2xl glass-panel kpi-card flex flex-col justify-between h-[155px]">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[10px] uppercase tracking-widest text-[#64748b] font-display">Total Tasks</span>
                      <div className="flex items-baseline gap-2 mt-1">
                        <span className="text-3xl kpi-number text-[#e2e8f0]">{tasks.length}</span>
                        <span className="text-[10px] text-blue-400 font-mono">+3 sprint</span>
                      </div>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-[#3b82f6]/10 border border-[#3b82f6]/25 flex items-center justify-center font-mono text-lg text-[#3b82f6]">
                      📋
                    </div>
                  </div>
                  {/* Inline Sparkline SVG Trend Graph */}
                  <div className="w-full h-8 mt-2">
                    <svg className="w-full h-full" viewBox="0 0 100 20" preserveAspectRatio="none">
                      <polyline 
                        points="0,15 15,12 30,18 45,5 60,10 75,2 90,8 100,6" 
                        fill="none" 
                        stroke="#3b82f6" 
                        strokeWidth="1.5"
                        className="drop-shadow-[0_0_4px_#3b82f6]"
                      />
                    </svg>
                  </div>
                </div>

                {/* KPI Card 2: On-Time Completion Rate */}
                <div className="p-6 rounded-2xl glass-panel kpi-card flex flex-col justify-between h-[155px]">
                  <div className="flex justify-between items-center h-full">
                    <div>
                      <span className="text-[10px] uppercase tracking-widest text-[#64748b] font-display">On-Time Rate</span>
                      <div className="flex items-baseline gap-2 mt-1">
                        <span className="text-3xl kpi-number text-[#22c55e]">{animatedOnTime}%</span>
                        <span className="text-[10px] text-emerald-400 font-mono">↑ 6.1%</span>
                      </div>
                    </div>
                    {/* SVG Circular arc progress loader ring */}
                    <div className="w-[50px] h-[50px] relative">
                      <svg className="w-full h-full" viewBox="0 0 36 36">
                        <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="3" />
                        <circle 
                          cx="18" 
                          cy="18" 
                          r="15" 
                          fill="none" 
                          stroke="#22c55e" 
                          strokeWidth="3" 
                          strokeDasharray={`${kpis.onTimePct}, 100`} 
                          strokeLinecap="round" 
                          transform="rotate(-90 18 18)"
                          className="drop-shadow-[0_0_4px_rgba(34,197,94,0.4)] transition-all duration-1000"
                        />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center text-[9px] font-mono font-bold text-stone-300">
                        {Math.floor(kpis.onTimePct)}%
                      </div>
                    </div>
                  </div>
                  <div className="w-full bg-slate-800 h-1 rounded-full mt-3 overflow-hidden">
                    <div className="bg-[#22c55e] h-full transition-all duration-1000" style={{ width: `${kpis.onTimePct}%` }}></div>
                  </div>
                </div>

                {/* KPI Card 3: Task Lateness hours */}
                <div className="p-6 rounded-2xl glass-panel kpi-card flex flex-col justify-between h-[155px]">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[10px] uppercase tracking-widest text-[#64748b] font-display">Total Lateness</span>
                      <div className="flex items-baseline gap-2 mt-1">
                        <span className="text-3xl kpi-number text-[#f59e0b]">{animatedLateness}h</span>
                        <span className="text-[10px] text-warning font-mono">↓ 3h imp</span>
                      </div>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/25 flex items-center justify-center font-mono text-lg text-orange-500">
                      ⏰
                    </div>
                  </div>
                  {/* Mini-bar chart: 5 bars daily lateness */}
                  <div className="flex gap-1 items-end h-6 mt-2 px-1">
                    {[12, 18, 9, 7, kpis.totalLateness].map((val, idx) => {
                      const maxVal = 24;
                      const pct = Math.min(100, Math.max(10, (val / maxVal) * 100));
                      return (
                        <div key={idx} className="w-[12%] bg-stone-900 rounded-sm relative group h-full">
                          <div 
                            style={{ height: `${pct}%` }} 
                            className={`w-full absolute bottom-0 rounded-sm transition-all duration-1000 ${
                              idx === 4 ? 'bg-[#f59e0b] shadow-[0_0_8px_#f59e0b]' : 'bg-[#f59e0b]/50'
                            }`}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* KPI Card 4: Resource Utilization percentage */}
                <div className="p-6 rounded-2xl glass-panel kpi-card flex flex-col justify-between h-[155px]">
                  <div className="flex justify-between items-start h-full pb-1">
                    <div>
                      <span className="text-[10px] uppercase tracking-widest text-[#64748b] font-display">Resource Util</span>
                      <div className="flex items-baseline gap-2 mt-1">
                        <span className="text-3xl kpi-number text-blue-300">{animatedUtilization}%</span>
                        <span className="text-[10px] text-muted font-mono">{resources.length} active</span>
                      </div>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-[#06b6d4]/10 border border-[#06b6d4]/25 flex items-center justify-center font-mono text-lg text-[#06b6d4]">
                      ⚡
                    </div>
                  </div>
                  
                  {/* Stacked utilization progress levels */}
                  <div className="flex h-1 rounded-full mt-3 overflow-hidden w-full bg-slate-800">
                    <div className="bg-blue-500 w-[45%]" title="R1 Backend Utilized: 45%" />
                    <div className="bg-cyan-400 w-[30%]" title="R2 Frontend Utilized: 30%" />
                    <div className="bg-emerald-500 w-[15%]" title="R3 Shift Utilized: 15%" />
                  </div>
                </div>

              </div>

              {/* SECTION B: TWO COLUMN LAYOUT (60% / 40%) */}
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
                
                {/* Left (60% - 3 cols span) - Live Schedule Overview (Gantt mini-preview) */}
                <div className="lg:col-span-3 rounded-2xl glass-panel p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-center mb-6">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#3b82f6] drop-shadow-[0_0_4px_#3b82f6]" />
                        <h2 className="font-display font-bold text-sm uppercase tracking-wider text-stone-200">
                          Live Schedule Overview
                        </h2>
                      </div>
                      <button 
                        onClick={() => executeRouting('schedule')}
                        className="text-xs font-semibold text-[#3b82f6] hover:text-[#50a0ff] flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        View Full Timeline →
                      </button>
                    </div>

                    {/* Gantt Area list */}
                    <div className="space-y-4">
                      {resources.map(res => {
                        const resAssignments = currentPlan.filter(a => a.res_id === res.id);
                        return (
                          <div key={res.id} className="grid grid-cols-12 items-center gap-4 border-b border-[#3b82f6]/10 pb-4 last:border-b-0 last:pb-0">
                            {/* Resource Label details */}
                            <div className="col-span-3">
                              <span className="text-xs font-display font-extrabold text-[#3b82f6] block">{res.id}</span>
                              <span className="text-[10px] text-[#64748b] truncate block">{res.name}</span>
                            </div>

                            {/* Timeline display visualization block */}
                            <div className="col-span-9 relative h-8 bg-[#080c14]/60 border border-[#3b82f6]/10 rounded-lg overflow-hidden flex items-center">
                              {/* Background hours tick grid lines */}
                              <div className="absolute inset-0 flex justify-between px-2 text-[8px] text-[#64748b]/40 font-mono select-none pointer-events-none">
                                <span>t0</span><span>12h</span><span>24h</span><span>36h</span><span>48h</span>
                              </div>

                              {/* Task Blocks as absolute elements */}
                              {resAssignments.map(asg => {
                                const t = tasks.find(x => x.id === asg.task_id);
                                if (!t) return null;
                                // timeline range calculations relative to 48 hours bounds
                                const startPct = Math.min(100, Math.max(0, (asg.start / 48) * 100));
                                const widthPct = Math.min(100 - startPct, (t.duration / 48) * 100);

                                const colorClass = t.skill === 'backend' 
                                  ? 'bg-[#3b82f6] text-white border-blue-400' 
                                  : t.skill === 'frontend' 
                                    ? 'bg-[#06b6d4] text-stone-900 border-cyan-400' 
                                    : 'bg-[#22c55e] text-white border-emerald-400';

                                return (
                                  <div
                                    key={asg.task_id}
                                    style={{ left: `${startPct}%`, width: `${widthPct}%` }}
                                    className={`absolute h-6 rounded border flex items-center justify-center text-[9px] font-mono font-bold cursor-pointer gantt-bar ${colorClass}`}
                                    title={`${asg.task_id}: ${t.name} (Start: ${asg.start}h - End: ${asg.end}h, Skill required: ${t.skill})`}
                                  >
                                    {asg.task_id}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between text-[11px] text-[#64748b] bg-[#0c1322] p-2.5 rounded-lg border border-[#3b82f6]/10">
                    <span className="font-mono">Time Horizon: 48 Hours Block</span>
                    <div className="flex gap-4">
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-blue-500" /> Backend</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-cyan-400" /> Frontend</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-emerald-500" /> Quality Assurance</span>
                    </div>
                  </div>
                </div>

                {/* Right (40% - 2 cols span) - Task Priority Queue */}
                <div className="lg:col-span-2 rounded-2xl glass-panel p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-center mb-6">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 drop-shadow-[0_0_4px_#06b6d4]" />
                        <h2 className="font-display font-bold text-sm uppercase tracking-wider text-stone-200">
                          Task Priority Queue
                        </h2>
                      </div>
                      <span className="text-[10px] font-mono text-orange-400 bg-orange-400/10 px-2 py-0.5 border border-orange-400/20 rounded-full">
                        {tasks.filter(t => t.priority >= 4).length} Urgents
                      </span>
                    </div>

                    {/* Highly stylized P1-P5 code stacks */}
                    <div className="space-y-3 max-h-[268px] overflow-y-auto pr-1">
                      {priorityQueueTasks.slice(0, 6).map(t => {
                        // color coding priorities
                        let flagColor = "bg-stone-500 text-stone-200";
                        if (t.priority === 5) flagColor = "bg-red-500/10 border border-red-500/50 text-red-400";
                        else if (t.priority === 4) flagColor = "bg-orange-500/10 border border-orange-500/50 text-orange-400";
                        else if (t.priority === 3) flagColor = "bg-amber-500/10 border border-amber-500/50 text-amber-300";
                        else if (t.priority === 2) flagColor = "bg-blue-500/10 border border-blue-500/50 text-blue-400";
                        
                        return (
                          <div 
                            key={t.id}
                            className="flex items-center justify-between p-2.5 bg-[#080c14]/60 border border-[#3b82f6]/10 hover:border-[#3b82f6]/30 hover:shadow-md hover:translate-x-1 transition-all duration-300 rounded-lg"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className={`w-8 h-6 flex items-center justify-center rounded text-[10px] font-mono font-bold ${flagColor}`}>
                                P{t.priority}
                              </span>
                              <div className="truncate min-w-0">
                                <p className="text-xs text-stone-200 font-medium truncate">{t.name}</p>
                                <span className="text-[9px] text-[#64748b] font-mono">{t.skill.toUpperCase()} | Duration {t.duration}h</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 flex-shrink-0">
                              <span className="text-[9px] font-mono text-stone-400 border border-stone-800 px-1.5 py-0.5 rounded">
                                ddl: {t.deadline}h
                              </span>
                              <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e]" title="Active queue state" />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <button 
                    onClick={() => executeRouting('tasks')}
                    className="w-full mt-6 py-2 border border-[#3b82f6]/15 hover:border-[#3b82f6]/30 bg-[#0d1424]/40 hover:bg-[#3b82f6]/5 text-xs text-[#64748b] hover:text-[#e2e8f0] font-medium font-display uppercase tracking-widest rounded-lg cursor-pointer transition-all"
                  >
                    Manage Dynamic Tasks Library →
                  </button>
                </div>

              </div>

              {/* SECTION C: THREE COLUMN ALIGNMENTS (33% each) */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                
                {/* Column 1: Algorithm comparison */}
                <div className="rounded-2xl glass-panel p-6">
                  <h3 className="font-display font-extrabold text-xs text-stone-300 uppercase tracking-wider mb-6 flex items-center gap-2">
                    📊 Greedy vs CP-SAT
                  </h3>
                  <div className="space-y-4">
                    {/* Progress 1: On-Time % */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-mono text-stone-400">
                        <span>On-Time RATE</span>
                        <span>Greedy <b className="text-amber-500">78%</b> | CP-SAT <b className="text-green-500">94.2%</b></span>
                      </div>
                      <div className="h-2 rounded-full bg-stone-900 overflow-hidden relative">
                        <div className="h-full bg-amber-500/30 w-[78%] absolute left-0" />
                        <div className="h-full bg-[#22c55e] w-[94%] absolute left-0 shadow-[0_0_8px_rgba(34,197,148,0.5)]" />
                      </div>
                    </div>

                    {/* Progress 2: Lateness hours */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-mono text-stone-400">
                        <span>Total LATENESS</span>
                        <span>Greedy <b className="text-red-400">18h</b> | CP-SAT <b className="text-green-400">7h</b></span>
                      </div>
                      <div className="h-2 rounded-full bg-stone-900 overflow-hidden relative">
                        <div className="h-full bg-red-500/70 w-[75%] absolute left-0" />
                        <div className="h-full bg-[#22c55e] w-[29%] absolute left-0 shadow-[0_0_8px_rgba(34,197,148,0.5)]" />
                      </div>
                    </div>

                    {/* Progress 3: Solve speed times */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-mono text-stone-400">
                        <span>Solve SPEED RUN</span>
                        <span>Greedy <b className="text-sky-400">0.2ms</b> | CP-SAT <b className="text-[#06b6d4]">840ms</b></span>
                      </div>
                      <div className="h-2 rounded-full bg-stone-900 overflow-hidden relative">
                        <div className="h-full bg-[#06b6d4] w-[84%] absolute left-0 shadow-[0_0_8px_#06b6d4]" />
                        <div className="h-full bg-sky-400 w-[8%] absolute left-0" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Column 2: Skill distribution donut chart */}
                <div className="rounded-2xl glass-panel p-6 flex flex-col justify-between">
                  <h3 className="font-display font-extrabold text-xs text-stone-300 uppercase tracking-wider mb-2 flex items-center gap-2">
                    🍩 Skill Requirements
                  </h3>
                  
                  {/* SVG Donut implementation */}
                  <div className="flex items-center justify-center p-3 relative">
                    <svg className="w-[125px] h-[125px]" viewBox="0 0 36 36">
                      <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="4" />
                      {/* Backend segment: 45% filled */}
                      <circle 
                        cx="18" 
                        cy="18" 
                        r="15" 
                        fill="none" 
                        stroke="#06b6d4" 
                        strokeWidth="4" 
                        strokeDasharray="45 100" 
                        strokeDashoffset="0" 
                        transform="rotate(-90 18 18)"
                      />
                      {/* Frontend: 30% filled */}
                      <circle 
                        cx="18" 
                        cy="18" 
                        r="15" 
                        fill="none" 
                        stroke="#3b82f6" 
                        strokeWidth="4" 
                        strokeDasharray="30 100" 
                        strokeDashoffset="-45" 
                        transform="rotate(-90 18 18)"
                      />
                      {/* QA: 25% filled */}
                      <circle 
                        cx="18" 
                        cy="18" 
                        r="15" 
                        fill="none" 
                        stroke="#22c55e" 
                        strokeWidth="4" 
                        strokeDasharray="25 100" 
                        strokeDashoffset="-75" 
                        transform="rotate(-90 18 18)"
                      />
                    </svg>
                    
                    <div className="absolute flex flex-col items-center">
                      <span className="text-sm font-display font-black text-white">3</span>
                      <span className="text-[8px] text-[#64748b] uppercase tracking-wider">Skills</span>
                    </div>
                  </div>

                  {/* Legends */}
                  <div className="flex items-center justify-around text-[10px] font-mono text-stone-400 mt-2">
                    <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-[#06b6d4]" /> Backend 45%</span>
                    <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-[#3b82f6]" /> Frontend 30%</span>
                    <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-[#22c55e]" /> QA 25%</span>
                  </div>
                </div>

                {/* Column 3: Recent Activity feeds */}
                <div className="rounded-2xl glass-panel p-6 flex flex-col h-[230px]">
                  <h3 className="font-display font-extrabold text-xs text-stone-300 uppercase tracking-wider mb-4 flex items-center gap-2">
                    🔔 Active Event Log
                  </h3>
                  <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                    {activityFeed.map(feed => {
                      let typeDot = "bg-[#22c55e]";
                      if (feed.type === "info") typeDot = "bg-[#3b82f6] shadow-[0_0_6px_#3b82f6]";
                      else if (feed.type === "warning") typeDot = "bg-[#f59e0b] shadow-[0_0_6px_#f59e0b]";
                      else if (feed.type === "danger") typeDot = "bg-[#ef4444] shadow-[0_0_6px_#ef4444]";
                      
                      return (
                        <div key={feed.id} className="flex gap-2 text-xs text-stone-400">
                          <span className={`w-1.5 h-1.5 mt-1.5 rounded-full shrink-0 ${typeDot}`} />
                          <div className="flex-1">
                            <span className="text-stone-300 block leading-tight">{feed.text}</span>
                            <span className="text-[9px] text-[#64748b] font-mono block mt-0.5">{feed.time}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* ======================================= */}
          {/* PAGE 2: TASKS DATABASE MANAGER          */}
          {/* ======================================= */}
          {activePage === 'tasks' && (
            <div id="tasks" className="space-y-6 animate-fadeIn">
              
              {/* Header Controls bar block */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#0d1424]/40 p-4 rounded-xl border border-[#3b82f6]/10">
                <div className="flex items-center gap-3">
                  <span className="px-3 py-1 bg-[#3b82f6]/10 border border-[#3b82f6]/30 text-[#3b82f6] text-xs font-mono font-bold rounded">
                    {filteredTasks.length} Active Tasks
                  </span>
                  <p className="text-xs text-[#64748b]">Real-time interactive constraints inventory</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Search query input */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#64748b] absolute left-3 top-2.5" />
                    <input 
                      type="text" 
                      placeholder="Search tasks..."
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      className="bg-[#080c14]/80 border border-[#3b82f6]/15 hover:border-[#3b82f6]/30 focus:border-[#3b82f6] text-xs px-9 py-2 rounded-lg text-white w-48 transition-all outline-none"
                    />
                  </div>

                  {/* Skills dropdown */}
                  <select 
                    value={skillFilter}
                    onChange={e => setSkillFilter(e.target.value)}
                    className="bg-[#080c14]/80 border border-[#3b82f6]/15 hover:border-[#3b82f6]/30 text-xs px-3 py-2 rounded-lg text-white outline-none transition-all"
                  >
                    <option value="all">All Skills</option>
                    <option value="backend">Backend</option>
                    <option value="frontend">Frontend</option>
                    <option value="qa">QA</option>
                  </select>

                  {/* Priority Order dropdown */}
                  <select 
                    value={prioritySort}
                    onChange={e => setPrioritySort(e.target.value)}
                    className="bg-[#080c14]/80 border border-[#3b82f6]/15 hover:border-[#3b82f6]/30 text-xs px-3 py-2 rounded-lg text-white outline-none transition-all"
                  >
                    <option value="desc">By Priority ▾</option>
                    <option value="asc">By Priority ▴</option>
                  </select>

                  {/* Add task toggle trigger */}
                  <button 
                    onClick={() => setShowAddForm(prev => !prev)}
                    className="px-3 py-2 bg-[#22c55e] hover:bg-emerald-600 font-display font-bold text-xs text-white rounded-lg flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Task</span>
                  </button>
                </div>
              </div>

              {/* SLIDE-DOWN ADD FORM CONTAINER */}
              {showAddForm && (
                <form 
                  onSubmit={handleAddTask}
                  className="p-6 rounded-2xl bg-[#0d1424]/80 border border-[#3b82f6]/30 backdrop-blur-md space-y-4 animate-slideDown"
                >
                  <div className="flex justify-between items-center border-b border-[#3b82f6]/10 pb-3">
                    <h3 className="font-display font-black text-xs uppercase text-[#06b6d4] tracking-widest">
                      ⬡ Configure New Constraint Task
                    </h3>
                    <button 
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="text-xs text-[#64748b] hover:text-[#e2e8f0]"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                    <div>
                      <label className="text-stone-400 block mb-1">Task Name (Title)</label>
                      <input 
                        type="text" 
                        required
                        placeholder="e.g. Analytics UI Layout"
                        value={newTaskForm.name}
                        onChange={e => setNewTaskForm(prev => ({ ...prev, name: e.target.value }))}
                        className="w-full bg-[#080c14] border border-[#3b82f6]/15 p-2 rounded text-white focus:border-[#3b82f6] outline-none transition-all"
                      />
                    </div>

                    <div>
                      <label className="text-stone-400 block mb-1">Skill Requirement</label>
                      <select 
                        value={newTaskForm.skill}
                        onChange={e => setNewTaskForm(prev => ({ ...prev, skill: e.target.value }))}
                        className="w-full bg-[#080c14] border border-[#3b82f6]/15 p-2 rounded text-white focus:border-[#3b82f6] outline-none transition-all"
                      >
                        <option value="backend">Backend (Node/Python)</option>
                        <option value="frontend">Frontend (React/Vite)</option>
                        <option value="qa">QA (Cypress/Smoke)</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-stone-400 block mb-1">Priority Weight (P1..P5)</label>
                      <select 
                        value={newTaskForm.priority}
                        onChange={e => setNewTaskForm(prev => ({ ...prev, priority: Number(e.target.value) }))}
                        className="w-full bg-[#080c14] border border-[#3b82f6]/15 p-2 rounded text-white focus:border-[#3b82f6] outline-none transition-all"
                      >
                        <option value="1">P1 - Informational / Low</option>
                        <option value="2">P2 - Standard / Secondary</option>
                        <option value="3">P3 - High / Milestone</option>
                        <option value="4">P4 - Critical / Launch</option>
                        <option value="5">P5 - Blocker / Red Alert</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-stone-400 block mb-1">Due Deadline (Hours count)</label>
                      <input 
                        type="number" 
                        required
                        min="1"
                        max="120"
                        value={newTaskForm.deadline}
                        onChange={e => setNewTaskForm(prev => ({ ...prev, deadline: Number(e.target.value) }))}
                        className="w-full bg-[#080c14] border border-[#3b82f6]/15 p-2 rounded text-white focus:border-[#3b82f6] outline-none transition-all"
                      />
                    </div>

                    <div>
                      <label className="text-stone-400 block mb-1">Work Unit duration (Hours)</label>
                      <input 
                        type="number" 
                        required
                        min="1"
                        max="24"
                        value={newTaskForm.duration}
                        onChange={e => setNewTaskForm(prev => ({ ...prev, duration: Number(e.target.value) }))}
                        className="w-full bg-[#080c14] border border-[#3b82f6]/15 p-2 rounded text-white focus:border-[#3b82f6] outline-none transition-all"
                      />
                    </div>

                    <div>
                      <label className="text-stone-400 block mb-1">Importance Value Score (Profit)</label>
                      <input 
                        type="number" 
                        required
                        min="10"
                        max="200"
                        value={newTaskForm.profit}
                        onChange={e => setNewTaskForm(prev => ({ ...prev, profit: Number(e.target.value) }))}
                        className="w-full bg-[#080c14] border border-[#3b82f6]/15 p-2 rounded text-white focus:border-[#3b82f6] outline-none transition-all"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label className="text-stone-400 block mb-1">Depends On (comma-separated IDs)</label>
                      <input 
                        type="text" 
                        placeholder="e.g. T1, T2"
                        value={newTaskForm.depsStr}
                        onChange={e => setNewTaskForm(prev => ({ ...prev, depsStr: e.target.value }))}
                        className="w-full bg-[#080c14] border border-[#3b82f6]/15 p-2 rounded text-white focus:border-[#3b82f6] outline-none transition-all"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-[#3b82f6]/10">
                    <button 
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="px-4 py-2 border border-[#3b82f6]/20 text-stone-400 hover:text-white rounded text-xs transition-colors cursor-pointer"
                    >
                      Dismiss
                    </button>
                    <button 
                      type="submit"
                      className="px-4 py-2 bg-[#22c55e] hover:bg-emerald-600 text-white font-semibold rounded text-xs transition-colors cursor-pointer"
                    >
                      Save Task & Sync Matrix
                    </button>
                  </div>
                </form>
              )}

              {/* PRIMARY VIEW DATATABLE */}
              <div className="rounded-2xl glass-panel overflow-hidden">
                <div className="p-4 bg-[#0d1424]/60 border-b border-[#3b82f6]/15">
                  <h3 className="text-xs font-display font-black uppercase tracking-wider text-[#3b82f6]">Task Matrix Registry</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#3b82f6]/10 text-[#64748b] bg-[#0c1322] font-mono leading-none">
                        <th className="p-4 w-12">#</th>
                        <th className="p-4">Task ID</th>
                        <th className="p-4">Name</th>
                        <th className="p-4">Priority</th>
                        <th className="p-4">Skill Required</th>
                        <th className="p-4">Deadline Max</th>
                        <th className="p-4">Duration Value</th>
                        <th className="p-4">Active Plan Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#3b82f6]/5">
                      {filteredTasks.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="p-8 text-center text-stone-500 font-sans">
                            No match targets satisfy the defined query filters.
                          </td>
                        </tr>
                      ) : (
                        filteredTasks.map((t, idx) => {
                          const assignment = currentPlan.find(a => a.task_id === t.id);
                          const lateness = assignment ? Math.max(0, assignment.end - t.deadline) : 0;
                          
                          // Determine status display chip
                          let statusText = "Unscheduled";
                          let statusClass = "bg-stone-500/10 text-stone-400 border-stone-500/20";
                          
                          if (assignment) {
                            if (lateness > 0) {
                              statusText = `Missed by ${lateness}h`;
                              statusClass = "bg-red-500/10 text-red-400 border border-red-500/30";
                            } else if (assignment.end > t.deadline - 2) {
                              statusText = "At Risk";
                              statusClass = "bg-amber-500/10 text-amber-500 border border-amber-500/30 pulsing-at-risk";
                            } else if (assignment.start >= 0) {
                              statusText = "Scheduled";
                              statusClass = "bg-emerald-500/10 text-[#22c55e] border border-emerald-500/20";
                            }
                          }

                          // Priority Pill style matching P1-P5
                          let priorityDot = "bg-stone-400";
                          let priorityLabel = "Low";
                          if (t.priority === 5) { priorityDot = "bg-[#ef4444]"; priorityLabel = "Blocker"; }
                          else if (t.priority === 4) { priorityDot = "bg-orange-500"; priorityLabel = "Critical"; }
                          else if (t.priority === 3) { priorityDot = "bg-amber-500"; priorityLabel = "High"; }
                          else if (t.priority === 2) { priorityDot = "bg-[#3b82f6]"; priorityLabel = "Medium"; }

                          return (
                            <tr 
                              key={t.id}
                              className="hover:bg-[#0f1932]/40 transition-colors"
                            >
                              <td className="p-4 text-stone-500 font-mono">{idx + 1}</td>
                              <td className="p-4 font-mono font-bold text-[#3b82f6]">{t.id}</td>
                              <td className="p-4 font-sans font-medium text-stone-200">
                                <div>
                                  <span>{t.name}</span>
                                  {t.deps.length > 0 && (
                                    <span className="text-[9px] text-[#64748b] bg-stone-900 border border-stone-800 px-1 py-0.5 rounded ml-2 font-mono">
                                      Needs: {t.deps.join(', ')}
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="p-4">
                                <div className="flex items-center gap-1.5">
                                  <span className={`w-2 h-2 rounded-full ${priorityDot}`} />
                                  <span className="font-mono text-stone-300">P{t.priority} ({priorityLabel})</span>
                                </div>
                              </td>
                              <td className="p-4">
                                <span className="px-2 py-0.5 bg-[#3b82f6]/5 text-[#06b6d4] rounded font-mono uppercase tracking-wider text-[10px]">
                                  {t.skill}
                                </span>
                              </td>
                              <td className="p-4 font-mono text-stone-300">{t.deadline} h</td>
                              <td className="p-4 font-mono text-stone-300">{t.duration} h</td>
                              <td className="p-4">
                                <span className={`px-2 py-1 rounded text-[10px] font-mono uppercase tracking-wider ${statusClass}`}>
                                  {statusText}
                                </span>
                              </td>
                              <td className="p-4 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <button 
                                    onClick={() => handleDeleteTask(t.id)}
                                    className="p-1 text-[#64748b] hover:text-red-400 hover:bg-stone-900 rounded transition-all cursor-pointer"
                                    title="Delete from Matrix"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* ======================================= */}
          {/* PAGE 3: FULL GANTT TIMELINE             */}
          {/* ======================================= */}
          {activePage === 'schedule' && (
            <div id="schedule" className="space-y-6 animate-fadeIn">
              
              {/* Gantt Header configuration controllers row */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#0d1424]/40 p-4 rounded-xl border border-[#3b82f6]/10">
                <div className="flex items-center gap-2">
                  <LayoutDashboard className="w-4 h-4 text-[#3b82f6] filter drop-shadow-[0_0_2px_#3b82f6]" />
                  <h3 className="text-sm font-display font-extrabold tracking-wider uppercase text-stone-200">Interactive Gantt Scheduling Analyzer</h3>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs font-mono">
                  {/* Toggle hours / days */}
                  <div className="bg-[#080c14] border border-[#3b82f6]/15 rounded-lg p-0.5 flex">
                    <button 
                      onClick={() => setGanttUnit('hours')}
                      className={`px-3 py-1 rounded-md text-[10px] tracking-wider transition-all cursor-pointer uppercase ${
                        ganttUnit === 'hours' ? 'bg-[#3b82f6] text-white font-bold' : 'text-[#64748b]'
                      }`}
                    >
                      Hours
                    </button>
                    <button 
                      onClick={() => setGanttUnit('days')}
                      className={`px-3 py-1 rounded-md text-[10px] tracking-wider transition-all cursor-pointer uppercase ${
                        ganttUnit === 'days' ? 'bg-[#3b82f6] text-white font-bold' : 'text-[#64748b]'
                      }`}
                    >
                      Days
                    </button>
                  </div>

                  {/* Zoom controller slider */}
                  <div className="flex items-center gap-2">
                    <span className="text-[#64748b] uppercase text-[10px]">Scale Width:</span>
                    <input 
                      type="range" 
                      min="0.5" 
                      max="3.0" 
                      step="0.1"
                      value={ganttZoom} 
                      onChange={e => setGanttZoom(Number(e.target.value))}
                      className="w-24 accent-[#3b82f6]" 
                    />
                    <span className="text-stone-300 text-[10px] font-bold">{ganttZoom}x</span>
                  </div>

                  {/* Export buttons */}
                  <button 
                    onClick={() => {
                      alert("Generating Gantt PNG export stream...");
                    }}
                    className="px-3 py-1.5 border border-[#3b82f6]/20 hover:border-[#3b82f6]/40 text-[#64748b] hover:text-[#e2e8f0] bg-[#0c1322] text-[10px] rounded hover:shadow-md cursor-pointer transition-colors"
                  >
                    Export PNG
                  </button>
                </div>
              </div>

              {/* GANTT SCROLLABLE timeline area BOARD */}
              <div className="rounded-2xl glass-panel overflow-hidden border border-[#3b82f6]/15">
                <div className="p-4 bg-[#0d1424]/60 border-b border-[#3b82f6]/15 flex items-center justify-between">
                  <span className="text-xs font-display font-extrabold uppercase text-[#3b82f6] tracking-wider">Constraint Schedules Canvas</span>
                  <p className="text-[10px] text-stone-500 font-mono italic">Scroll horizontally to view maximum range (72 hours)</p>
                </div>

                <div className="overflow-x-auto p-4 bg-[#080c14]/40">
                  <div 
                    style={{ minWidth: `${1200 * ganttZoom}px` }}
                    className="space-y-6 relative pb-6"
                  >
                    {/* Time ticks axis x */}
                    <div className="grid grid-cols-24 border-b border-[#3b82f6]/10 pb-2 relative z-10 text-[10px] font-mono text-[#64748b]">
                      <div className="col-span-3 text-stone-400 font-display font-bold">PIPELINE / RESOURCES</div>
                      
                      {/* Generates hourly ticks up to 72h */}
                      <div className="col-span-21 flex justify-between pl-6 relative">
                        {Array.from({ length: 19 }).map((_, i) => {
                          const val = i * 4;
                          return (
                            <div key={i} className="flex flex-col items-center relative">
                              <span>t+{val}h</span>
                              {/* Day divider indicators */}
                              {val % 24 === 0 && val > 0 && (
                                <span className="text-[9px] text-[#22c55e] border border-[#22c55e]/30 px-1 py-0.2 bg-[#0c1322] rounded absolute -top-5">
                                  DAY {val / 24}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Resources Rows */}
                    <div className="space-y-[15px] relative">
                      
                      {/* Red dashed deadline lines absolute markers overlay based on tasks deadline state */}
                      {tasks.filter(t => t.deadline <= 72).map(t => {
                        const markerLeft = 15 + ((t.deadline / 72) * 85);
                        return (
                          <div 
                            key={t.id}
                            style={{ left: `${markerLeft}%` }}
                            className="absolute top-0 bottom-0 border-l border-dashed border-red-500/30 w-px pointer-events-none group z-0"
                          >
                            <div className="absolute top-0 -translate-x-1/2 bg-red-500/10 border border-red-500/40 text-red-400 text-[8px] font-mono font-bold px-1 rounded transform -translate-y-5 whitespace-nowrap opacity-100 uppercase">
                              {t.id} DDL
                            </div>
                          </div>
                        );
                      })}

                      {/* Timeline lanes */}
                      {resources.map((res, rIdx) => {
                        const resAssignments = currentPlan.filter(a => a.res_id === res.id);
                        
                        return (
                          <div 
                            key={res.id}
                            className="grid grid-cols-24 items-center relative z-10 min-h-[55px] border-b border-[#3b82f6]/5 pb-3 last:border-b-0"
                          >
                            {/* Resource Info Card on left */}
                            <div className="col-span-3 border-r border-[#3b82f6]/10 pr-4 flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-[#0d1424] border border-[#3b82f6]/20 flex items-center justify-center font-display font-black text-[#01cbd1] text-[10px]">
                                R{rIdx + 1}
                              </div>
                              <div>
                                <span className="text-xs font-display font-extrabold text-stone-200 block">{res.id}</span>
                                <span className="text-[9px] text-stone-500 font-mono block block capitalize">{res.skills.join('|')}</span>
                                <span className="text-[9px] text-[#22c55e] block">{res.max_hours}h shift</span>
                              </div>
                            </div>

                            {/* Timeline display bar segments details dynamically calculated starting offsets */}
                            <div className="col-span-21 pl-6 h-10 bg-[#080c14]/40 border border-[#3b82f6]/10 rounded-xl relative overflow-hidden flex items-center shadow-lg">
                              
                              {/* Inner horizontal shift work window color block */}
                              {/* Assuming shift periods inside 24 hour brackets */}
                              {[0, 1, 2].map(dayOffset => {
                                const windowStart = res.shift_start + dayOffset * 24;
                                const windowEnd = res.shift_end + dayOffset * 24;
                                const windowStartPct = (windowStart / 72) * 100;
                                const windowWidthPct = ((windowEnd - windowStart) / 72) * 100;

                                return (
                                  <div 
                                    key={dayOffset}
                                    style={{ left: `${windowStartPct}%`, width: `${windowWidthPct}%` }}
                                    className="absolute top-0 bottom-0 bg-[#3b82f6]/3 border-l border-r border-[#3b82f6]/5 pointer-events-none" 
                                    title={`Shift Active Window Range: ${windowStart}h - ${windowEnd}h`}
                                  />
                                );
                              })}

                              {/* Target assigned bar capsules */}
                              {resAssignments.map(asg => {
                                const t = tasks.find(x => x.id === asg.task_id);
                                if (!t) return null;
                                
                                const startPct = (asg.start / 72) * 100;
                                const widthPct = (t.duration / 72) * 100;

                                // color palettes based on task type
                                let baseColor = "from-blue-600 via-blue-500 to-blue-600 text-white shadow-blue-500/10";
                                let borderGlow = "border-blue-400/40";
                                if (t.skill === 'frontend') {
                                  baseColor = "from-cyan-500 via-[#06b6d4] to-cyan-500 text-stone-950 shadow-cyan-500/10";
                                  borderGlow = "border-cyan-300/40";
                                } else if (t.skill === 'qa') {
                                  baseColor = "from-emerald-600 via-emerald-500 to-emerald-600 text-white shadow-emerald-500/10";
                                  borderGlow = "border-emerald-400/40";
                                }

                                // Check warning animation trigger
                                const isAtRisk = asg.end > t.deadline - 2 && asg.end <= t.deadline && asg.end > 0;
                                const hasLateness = asg.end > t.deadline;

                                if (hasLateness) {
                                  baseColor = "from-red-600 via-red-500 to-red-600 text-white shadow-red-500/20";
                                  borderGlow = "border-red-400/60";
                                } else if (isAtRisk) {
                                  baseColor = "from-amber-600 via-amber-500 to-amber-600 text-stone-950 shadow-amber-500/20";
                                  borderGlow = "border-amber-400/60 pulsing-at-risk";
                                }

                                return (
                                  <div
                                    key={asg.task_id}
                                    style={{ left: `${startPct}%`, width: `${widthPct}%` }}
                                    className={`absolute h-8 rounded-lg bg-gradient-to-r ${baseColor} border ${borderGlow} flex items-center justify-between px-3 cursor-pointer gantt-bar z-10 shadow-md`}
                                    onMouseEnter={(e) => {
                                      setHoveredTask({
                                        task: t,
                                        assignment: asg,
                                        clientX: e.clientX,
                                        clientY: e.clientY
                                      });
                                    }}
                                    onMouseLeave={() => setHoveredTask(null)}
                                  >
                                    <span className="font-display font-black text-[10px] tracking-wider truncate mr-1">
                                      {t.id}
                                    </span>
                                    <span className="text-[8px] font-mono whitespace-nowrap overflow-hidden text-overflow-ellipsis select-none opacity-80">
                                      {t.duration}h
                                    </span>
                                  </div>
                                );
                              })}

                            </div>
                          </div>
                        );
                      })}

                    </div>
                  </div>
                </div>

                {/* Absolute Floating Tooltip Render */}
                {hoveredTask && (
                  <div 
                    style={{ 
                      position: 'fixed', 
                      left: `${Math.min(window.innerWidth - 240, hoveredTask.clientX + 10)}px`, 
                      top: `${Math.min(window.innerHeight - 180, hoveredTask.clientY - 90)}px`,
                      zIndex: 9999
                    }}
                    className="w-56 p-3 rounded-lg bg-[#0e172a] border border-[#3b82f6]/30 shadow-2xl glass-panel space-y-1 text-stone-300 text-xs animate-fadeIn pointer-events-none"
                  >
                    <div className="flex justify-between items-center border-b border-[#3b82f6]/10 pb-1">
                      <span className="font-display font-black text-[#50a0ff]">{hoveredTask.task.id} // {hoveredTask.task.skill.toUpperCase()}</span>
                      <span className="text-[10px] font-mono text-[#64748b]">P{hoveredTask.task.priority}</span>
                    </div>
                    <p className="font-sans font-bold text-white truncate">{hoveredTask.task.name}</p>
                    <div className="grid grid-cols-2 gap-1 text-[10px] font-mono text-stone-400">
                      <span>Assigned: <b>{hoveredTask.assignment.res_id}</b></span>
                      <span>Span: <b>{hoveredTask.assignment.start}-{hoveredTask.assignment.end}h</b></span>
                      <span>Deadline: <b>{hoveredTask.task.deadline}h</b></span>
                      <span>Lateness: <b className={hoveredTask.assignment.end > hoveredTask.task.deadline ? 'text-red-400' : 'text-green-400'}>
                        {Math.max(0, hoveredTask.assignment.end - hoveredTask.task.deadline)}h
                      </b></span>
                    </div>
                  </div>
                )}
              </div>

              {/* STATS FOOTER INFO */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6 text-xs text-stone-300">
                <div className="p-4 bg-[#0d1424]/40 border border-[#3b82f6]/10 rounded-xl flex items-center gap-3">
                  <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                  <div>
                    <span className="text-[#64748b] block font-mono text-[10px] uppercase">Schedule Validity</span>
                    <p className="font-sans font-bold text-stone-200">All constraints satisfied</p>
                  </div>
                </div>

                <div className="p-4 bg-[#0d1424]/40 border border-[#3b82f6]/10 rounded-xl flex items-center gap-3">
                  <Award className="w-5 h-5 text-amber-400 flex-shrink-0" />
                  <div>
                    <span className="text-[#64748b] block font-mono text-[10px] uppercase">Critical Path Trace</span>
                    <p className="font-sans font-mono font-bold text-amber-300">T1 → T2 → T7</p>
                  </div>
                </div>

                <div className="p-4 bg-[#0d1424]/40 border border-[#3b82f6]/10 rounded-xl flex items-center gap-3">
                  <Clock className="w-5 h-5 text-cyan-400 flex-shrink-0" />
                  <div>
                    <span className="text-[#64748b] block font-mono text-[10px] uppercase">Horizon Makespan</span>
                    <p className="font-sans font-bold text-stone-200">{kpis.makespan} Hours Total</p>
                  </div>
                </div>

                <div className="p-4 bg-[#0d1424]/40 border border-[#3b82f6]/10 rounded-xl flex items-center gap-3">
                  <Users className="w-5 h-5 text-blue-400 flex-shrink-0" />
                  <div>
                    <span className="text-[#64748b] block font-mono text-[10px] uppercase">Idle Pipeline Time</span>
                    <p className="font-sans font-mono font-bold text-stone-300 select-none">
                      R1: 4h | R2: 2h | R3: 14h
                    </p>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* ======================================= */}
          {/* PAGE 4: CONSTRAINT OPTIMIZER AGENT     */}
          {/* ======================================= */}
          {activePage === 'optimizer' && (
            <div id="optimizer" className="grid grid-cols-1 lg:grid-cols-5 gap-8 animate-fadeIn">
              
              {/* Left Panel: Solver Configuration (40% - 2 col span) */}
              <div className="lg:col-span-2 space-y-6">
                <div className="rounded-2xl glass-panel p-6 space-y-6">
                  <div className="border-b border-[#3b82f6]/10 pb-4">
                    <h3 className="font-display font-black text-sm text-[#06b6d4] tracking-wider uppercase">Solver Configuration</h3>
                    <p className="text-[11px] text-[#64748b] font-sans">Tune recursive variables constraints in real time</p>
                  </div>

                  {/* Section: Algorithm Selector */}
                  <div className="space-y-2">
                    <label className="text-[11px] font-mono text-[#64748b] uppercase tracking-widest block">Core Optimization Engine</label>
                    <div className="grid grid-cols-3 bg-[#080c14] border border-[#3b82f6]/15 rounded-lg p-0.5">
                      {[
                        { id: 'greedy', label: 'Greedy' },
                        { id: 'cpsat', label: 'CP-SAT' },
                        { id: 'hybrid', label: 'Hybrid' }
                      ].map(alg => (
                        <button
                          key={alg.id}
                          type="button"
                          onClick={() => setSolverConfig(prev => ({ ...prev, algorithm: alg.id as any }))}
                          className={`py-2 rounded text-[10px] uppercase tracking-wider font-mono font-bold transition-all cursor-pointer ${
                            solverConfig.algorithm === alg.id 
                              ? 'bg-[#3b82f6] text-white shadow-md' 
                              : 'text-[#64748b]'
                          }`}
                        >
                          {alg.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Section: Objective Functions */}
                  <div className="space-y-2">
                    <label className="text-[11px] font-mono text-[#64748b] uppercase tracking-widest block">Primary Matrix Objective</label>
                    <select
                      value={solverConfig.objective}
                      onChange={e => setSolverConfig(prev => ({ ...prev, objective: e.target.value }))}
                      className="w-full bg-[#080c14] border border-[#3b82f6]/15 p-2 rounded text-xs text-white outline-none focus:border-[#3b82f6] transition-all"
                    >
                      <option value="lateness">Minimize Weighted Lateness (Baseline)</option>
                      <option value="makespan">Minimize Horizon Makespan max(Cmax)</option>
                      <option value="priority">Maximize Priority Importance score</option>
                      <option value="hybrid">Weighted Multicriteria Hybrid pass</option>
                    </select>
                  </div>

                  {/* Section: Constraint Switches */}
                  <div className="space-y-2">
                    <label className="text-[11px] font-mono text-[#64748b] uppercase tracking-widest block mb-1">Active Bounds Constraints</label>
                    <div className="space-y-2 bg-[#080c14]/50 p-3 rounded-lg border border-[#3b82f6]/10 text-xs">
                      
                      {/* Switch 1 */}
                      <div className="flex justify-between items-center">
                        <span className="text-stone-300">Respect Precedence Keys</span>
                        <input 
                          type="checkbox" 
                          checked={solverConfig.respectDeps}
                          onChange={e => setSolverConfig(prev => ({ ...prev, respectDeps: e.target.checked }))}
                          className="w-3.5 h-3.5 accent-[#3b82f6]" 
                        />
                      </div>

                      {/* Switch 2 */}
                      <div className="flex justify-between items-center">
                        <span className="text-stone-300">Force Skill Matching Matrix</span>
                        <input 
                          type="checkbox" 
                          checked={solverConfig.enforceSkills}
                          onChange={e => setSolverConfig(prev => ({ ...prev, enforceSkills: e.target.checked }))}
                          className="w-3.5 h-3.5 accent-[#3b82f6]" 
                        />
                      </div>

                      {/* Switch 3 */}
                      <div className="flex justify-between items-center">
                        <span className="text-stone-300">Enforce Resource Shift Limits</span>
                        <input 
                          type="checkbox" 
                          checked={solverConfig.enforceShifts}
                          onChange={e => setSolverConfig(prev => ({ ...prev, enforceShifts: e.target.checked }))}
                          className="w-3.5 h-3.5 accent-[#3b82f6]" 
                        />
                      </div>

                      {/* Switch 4 */}
                      <div className="flex justify-between items-center text-[#64748b]">
                        <span>Allow Overtime Expansion (disabled unless Pro)</span>
                        <input 
                          type="checkbox" 
                          disabled
                          checked={solverConfig.allowOvertime}
                          className="w-3.5 h-3.5 opacity-40" 
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section: Knobs variables sliders */}
                  <div className="space-y-4 pt-2 border-t border-[#3b82f6]/10 text-xs text-stone-300">
                    <div>
                      <div className="flex justify-between font-mono text-[10px] text-[#64748b] mb-1">
                        <span>SEARCH TIME LIMIT:</span>
                        <span className="text-stone-200">{solverConfig.timeLimit}s</span>
                      </div>
                      <input 
                        type="range" 
                        min="1" 
                        max="60"
                        value={solverConfig.timeLimit}
                        onChange={e => setSolverConfig(prev => ({ ...prev, timeLimit: Number(e.target.value) }))}
                        className="w-full accent-[#3b82f6]" 
                      />
                    </div>

                    <div>
                      <div className="flex justify-between font-mono text-[10px] text-[#64748b] mb-1">
                        <span>PRIORITY PENALTY WEIGHT:</span>
                        <span className="text-stone-200">{solverConfig.priorityWeight}x</span>
                      </div>
                      <input 
                        type="range" 
                        min="0.1" 
                        max="5.0"
                        step="0.1"
                        value={solverConfig.priorityWeight}
                        onChange={e => setSolverConfig(prev => ({ ...prev, priorityWeight: Number(e.target.value) }))}
                        className="w-full accent-[#3b82f6]" 
                      />
                    </div>
                  </div>

                  <button 
                    type="button"
                    onClick={runOptimizerSimulator}
                    className="w-full py-4 bg-[#3b82f6] hover:bg-blue-600 border border-[#50a0ff]/40 text-stone-100 font-display font-black tracking-widest text-xs uppercase rounded-xl cursor-pointer shadow-[0_4px_24px_rgba(59,130,246,0.3)] hover:shadow-[0_0_32px_rgba(59,130,246,0.5)] transition-all duration-300 hover:-translate-y-0.5 active:translate-y-0 text-center block"
                  >
                    ★ RUN OPTIMIZER AGENT
                  </button>
                </div>
              </div>

              {/* Right Panel: Simulated CP-SAT optimization outcomes (60% - 3 col span) */}
              <div className="lg:col-span-3 space-y-6">
                
                {/* Loader status during run */}
                {isOptimizing && (
                  <div className="rounded-2xl glass-panel p-12 h-[450px] flex flex-col justify-center items-center text-center space-y-6">
                    <RefreshCw className="w-12 h-12 text-[#06b6d4] animate-spin filter drop-shadow-[0_0_12px_#06b6d4]" />
                    <div className="space-y-2">
                      <h4 className="font-display font-bold text-sm uppercase text-stone-200">SAT Constraint Satisfaction Solver active</h4>
                      <p className="text-xs text-[#64748b]">Branch-and-Prune search boundaries bounds calculations...</p>
                    </div>
                    {/* Console simulation log lines */}
                    <div className="w-full max-w-sm bg-[#080c14] border border-stone-800 p-4 rounded-lg text-left font-mono text-[10px] text-[#06b6d4] h-32 overflow-y-auto space-y-1">
                      {optimizeSteps.map((step, idx) => (
                        <div key={idx} className="animate-fadeIn">{step}</div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Simulated result blocks */}
                {!isOptimizing && optimizationComplete && (
                  <div className="space-y-6 animate-fadeIn">
                    
                    {/* Header statistics bar box */}
                    <div className="rounded-2xl glass-panel p-6 space-y-6">
                      <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-[#3b82f6]/10 pb-4">
                        <div>
                          <span className="px-2 py-0.5 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-[10px] uppercase font-bold rounded-full">
                            ✓ Optimal Solution Found
                          </span>
                          <h4 className="text-sm font-display font-medium text-stone-300 mt-1">CP-SAT Core Execution Run-001</h4>
                        </div>
                        <div className="text-[11px] font-mono text-[#64748b] bg-stone-900 border border-stone-800 px-3 py-1 rounded mt-2 md:mt-0">
                          Solve Time: <b className="text-[#06b6d4]">847ms</b> &nbsp;|&nbsp; Status: <b className="text-emerald-400">Feasible</b> &nbsp;|&nbsp; Gap: <b className="text-stone-300">0%</b>
                        </div>
                      </div>

                      {/* Before / After comparative parameters */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 bg-[#080c14]/40 border border-[#3b82f6]/10 rounded-xl space-y-4">
                          <h5 className="font-display font-bold text-[11px] text-stone-300 uppercase tracking-wider">Metrics Optimization Delta</h5>
                          <div className="space-y-2 text-xs">
                            <div className="flex justify-between border-b border-stone-900 pb-1.5">
                              <span className="text-[#64748b]">On-Time SLA rate:</span>
                              <span className="font-mono text-stone-300 select-all">78% → <b className="text-emerald-400">94.2% (+16.2%)</b></span>
                            </div>
                            <div className="flex justify-between border-b border-stone-900 pb-1.5">
                              <span className="text-[#64748b]">Total lateness hours:</span>
                              <span className="font-mono text-stone-300">18h → <b className="text-emerald-400">7h (-11h)</b></span>
                            </div>
                            <div className="flex justify-between border-b border-stone-900 pb-1.5">
                              <span className="text-[#64748b]">Horizon makespan span:</span>
                              <span className="font-mono text-stone-300">52h → <b className="text-emerald-400">48h (-4h)</b></span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-[#64748b]">Conflict Starved Tasks:</span>
                              <span className="font-mono text-stone-300">3 → <b className="text-emerald-400">1 (-2)</b></span>
                            </div>
                          </div>
                        </div>

                        {/* Relative improvements gradient progress graph */}
                        <div className="p-4 bg-[#080c14]/40 border border-[#3b82f6]/10 rounded-xl flex flex-col justify-between">
                          <div>
                            <span className="text-[#64748b] font-mono text-[9px] uppercase tracking-widest block">Consolidated efficiency score</span>
                            <h4 className="text-2xl font-display font-black text-[#22c55e] neon-glow">38% gain</h4>
                            <p className="text-[10px] text-stone-400 mt-1 leading-tight">Calculated relative to deterministic Greedy topological sorting baseline scheduler results.</p>
                          </div>
                          
                          {/* Animated progress color spectrum bar representing efficiency optimization success */}
                          <div className="w-full mt-4">
                            <div className="h-1.5 w-full bg-stone-900 rounded-full overflow-hidden relative">
                              <div className="absolute left-0 h-full bg-gradient-to-r from-red-500 via-amber-500 to-emerald-500 w-[72%]" />
                              {/* Glowing marker indicator node representing optimized final alignment point */}
                              <div className="absolute top-0 bottom-0 w-2 h-2 rounded-full border border-white bg-stone-100 shadow-[0_0_6px_#fff]" style={{ left: '71%' }} />
                            </div>
                            <div className="flex justify-between text-[8px] text-stone-600 font-mono mt-1">
                              <span>Low efficiency</span>
                              <span>Balanced</span>
                              <span>SLA Peak</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Changes made delta timeline stream list */}
                      <div className="space-y-3 pt-4 border-t border-[#3b82f6]/10 text-xs">
                        <span className="font-display font-bold uppercase text-[10px] text-stone-400 tracking-wider flex items-center gap-1">
                          <Layers className="w-3.5 h-3.5 text-[#3b82f6]" /> Changes made relative to Greedy solution:
                        </span>
                        
                        <div className="space-y-2">
                          {[
                            "T7 Mobile Responsive: Assigned h21 on R2 (Saves 2h lateness)",
                            "T11 Deploy Pipeline: Shifted to R3 index h24 (Prevents skill conflict delay Cascade)",
                            "T5 CI Pipeline: Scheduled shift windows bounds aligned cleanly",
                            "T10 Dashboard UI: Start synchronized to t+14 (Satisfies OAuth API dependencies dependency check)"
                          ].map((msg, index) => (
                            <div key={index} className="flex p-2.5 bg-[#080c14]/30 border border-[#3b82f6]/5 hover:border-[#3b82f6]/10 rounded-lg items-center justify-between font-mono text-[11px] text-stone-300">
                              <span className="truncate">{msg}</span>
                              <span className="text-[9px] text-[#22c55e] border border-emerald-500/20 px-1.5 rounded py-0.2">Solved</span>
                            </div>
                          ))}
                        </div>
                      </div>

                    </div>
                  </div>
                )}

              </div>

            </div>
          )}

          {/* ======================================= */}
          {/* PAGE 5: ADVANCED METRICS ANALYTICS      */}
          {/* ======================================= */}
          {activePage === 'analytics' && (
            <div id="analytics" className="space-y-8 animate-fadeIn">
              
              {/* Row 1: Charts section (2 side-by-side) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                
                {/* SVG Lateness by task horizontal chart */}
                <div className="rounded-2xl glass-panel p-6 flex flex-col justify-between">
                  <h3 className="font-display font-extrabold text-xs text-stone-300 uppercase tracking-wider mb-6 flex items-center gap-2">
                    📊 Hours of Lateness by Task
                  </h3>
                  
                  {/* Horizontal Bar Chart representation render */}
                  <div className="w-full h-64 flex flex-col justify-between text-[10px] font-mono">
                    {tasks.slice(0, 8).map(t => {
                      const assignment = currentPlan.find(a => a.task_id === t.id);
                      const lateVal = assignment ? Math.max(0, assignment.end - t.deadline) : 0;
                      
                      // Percentage fill relative to largest max bound (e.g. 12 hours)
                      const fillPct = Math.min(100, Math.max(8, (lateVal / 12) * 100));

                      // color thresholds
                      let barColor = "bg-[#22c55e] shadow-[0_0_8px_rgba(34,197,148,0.3)]";
                      if (lateVal > 3) barColor = "bg-red-500 shadow-[0_0_8px_#ef4444]";
                      else if (lateVal > 0) barColor = "bg-amber-400 shadow-[0_0_8px_#f59e0b]";

                      return (
                        <div key={t.id} className="flex items-center gap-4">
                          <span className="w-8 text-stone-400 font-bold">{t.id}</span>
                          <div className="flex-1 h-3.5 bg-stone-900 border border-stone-800 rounded-sm relative overflow-hidden flex items-center">
                            <div 
                              style={{ width: `${fillPct}%` }}
                              className={`h-full rounded-sm absolute left-0 transition-all duration-1000 ${barColor}`} 
                            />
                            {lateVal > 0 && (
                              <span className="absolute right-2 text-[8px] font-bold text-stone-200 z-10">{lateVal}h</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  
                  <div className="flex justify-between text-[8px] text-stone-600 font-mono mt-4 border-t border-stone-900 pt-2 pl-12 pr-2">
                    <span>Baseline (0h)</span>
                    <span>3 Hours delay</span>
                    <span>6 Hours delay</span>
                    <span>9 Hours delay</span>
                    <span>Peak Lateness Max (12h)</span>
                  </div>
                </div>

                {/* SVG Area chart utilization percentages profiles overlays */}
                <div className="rounded-2xl glass-panel p-6">
                  <h3 className="font-display font-extrabold text-xs text-stone-300 uppercase tracking-wider mb-6 flex items-center gap-2">
                    📈 Resource Utilization Over Time (Horizon)
                  </h3>
                  
                  {/* Inline interactive Area Graph SVG layout */}
                  <div className="relative w-full h-64 bg-[#080c14]/40 border border-stone-900 rounded-lg p-2">
                    <svg className="w-full h-full" viewBox="0 0 500 200" preserveAspectRatio="none">
                      {/* Grid tick guides */}
                      {[0.25, 0.5, 0.75, 1.0].map((level, idx) => (
                        <line 
                          key={idx} 
                          x1="0" 
                          y1={200 - level * 200} 
                          x2="500" 
                          y2={200 - level * 200} 
                          stroke="rgba(80,160,255,0.06)" 
                          strokeWidth="1"
                        />
                      ))}
                      
                      {/* R1 Area Profile (Blue) */}
                      <path 
                        d="M0 200 L 50 140 L 100 80 L 150 150 L 200 90 L 250 110 L 300 60 L 350 130 L 400 40 L 450 160 L 500 200 Z" 
                        fill="rgba(59,130,246,0.12)" 
                        stroke="#3b82f6" 
                        strokeWidth="1.5"
                      />
                      
                      {/* R2 Area Profile (Cyan) */}
                      <path 
                        d="M0 200 L 40 160 L 90 90 L 140 110 L 190 70 L 240 150 L 290 80 L 340 100 L 390 120 L 440 50 L 500 200 Z" 
                        fill="rgba(6,182,212,0.08)" 
                        stroke="#06b6d4" 
                        strokeWidth="1.5"
                      />

                      {/* R3 Area Profile (Emerald) */}
                      <path 
                        d="M0 200 L 80 180 L 150 140 L 220 170 L 300 130 L 380 90 L 450 160 L 500 200 Z" 
                        fill="rgba(34,197,94,0.06)" 
                        stroke="#22c55e" 
                        strokeWidth="1.5"
                      />
                    </svg>

                    <div className="absolute top-2 left-2 text-[8px] text-stone-500 font-mono space-y-1">
                      <div>100% capacity</div>
                      <div>50% capacity</div>
                      <div>0% idle</div>
                    </div>
                  </div>

                  {/* Legends bottom */}
                  <div className="flex justify-center items-center gap-6 text-[10px] font-mono text-stone-400 mt-4">
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-1.5 bg-blue-500 rounded" /> R1 Alex Rivera (Backend)</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-1.5 bg-cyan-400 rounded" /> R2 Sarah Chen (Frontend)</span>
                    <span className="flex items-center gap-1.5"><span className="w-2.5 h-1.5 bg-emerald-500 rounded" /> R3 Marcus (Database)</span>
                  </div>
                </div>

              </div>

              {/* Row 2: Secondary diagnostic facts summary stats cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Fact card 1 */}
                <div className="p-5 rounded-xl bg-[#0d1424]/40 border border-[#3b82f6]/10 flex flex-col justify-between h-28">
                  <span className="text-[10px] font-mono text-[#64748b] uppercase tracking-widest block">Best Performing Resource</span>
                  <p className="text-stone-100 font-sans font-bold leading-tight mt-1 text-sm">
                    R1 — 92% on-time completion performance matrix across 8 assigned workload operations!
                  </p>
                  <span className="text-[10px] text-[#22c55e] block font-mono">0h overflow shift violations detected</span>
                </div>

                {/* Fact card 2 */}
                <div className="p-5 rounded-xl bg-[#0d1424]/40 border border-[#3b82f6]/10 flex flex-col justify-between h-28">
                  <span className="text-[10px] font-mono text-orange-400 uppercase tracking-widest block">Bottleneck Analysis</span>
                  <p className="text-stone-100 font-sans font-bold leading-tight mt-1 text-sm">
                    T7 Mobile Responsive caused a 4h cascade delay on R2 Sarah Chen team dependencies.
                  </p>
                  <span className="text-[10px] text-amber-500 block font-mono">Optimize with skill multi-allocation tags</span>
                </div>

                {/* Fact card 3 */}
                <div className="p-5 rounded-xl bg-[#0d1424]/40 border border-[#3b82f6]/10 flex flex-col justify-between h-28">
                  <span className="text-[10px] font-mono text-[#06b6d4] uppercase tracking-widest block">Consolidated Optimization Gain</span>
                  <p className="text-stone-100 font-sans font-bold leading-tight mt-1 text-sm">
                    +38% active schedule layout efficiency gain over unoptimized baseline benchmarks.
                  </p>
                  <span className="text-[10px] text-[#06b6d4] block font-mono">CP-SAT branch satisfaction peak alignment</span>
                </div>

              </div>

              {/* Row 3: Historic table registry list */}
              <div className="rounded-2xl glass-panel overflow-hidden">
                <div className="p-4 bg-[#0d1424]/60 border-b border-[#3b82f6]/15">
                  <h3 className="text-xs font-display font-extrabold uppercase text-[#3b82f6] tracking-wider">Historical Solver Run History Logs</h3>
                </div>
                <div className="overflow-x-auto text-xs font-mono">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-stone-800 text-[#64748b] bg-[#0c1322] leading-none">
                        <th className="p-4">Run Symbol</th>
                        <th className="p-4">Engine Config</th>
                        <th className="p-4">Run Timestamp</th>
                        <th className="p-4">On-Time % Value</th>
                        <th className="p-4">Accumulated Lateness</th>
                        <th className="p-4 text-right">Feasibility Check</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-900 text-stone-300">
                      {[
                        { id: "Run-001", eng: "CP-SAT Core", time: "2h ago", ot: "94.2%", late: "7h", st: "✅ Optimal Feasible" },
                        { id: "Run-002", eng: "Greedy Heur", time: "3h ago", ot: "78.1%", late: "18h", st: "⚠️ Baseline Draft" },
                        { id: "Run-003", eng: "CP-SAT Core", time: "Yesterday", ot: "91.5%", late: "9h", st: "✅ Optimal" },
                        { id: "Run-004", eng: "Hybrid solver", time: "Yesterday", ot: "89.3%", late: "11h", st: "✅ Satisfactory" },
                        { id: "Run-005", eng: "Greedy Heur", time: "2 days ago", ot: "72.0%", late: "24h", st: "❌ Poor Outcome" }
                      ].map((hist, index) => (
                        <tr key={index} className="hover:bg-[#0c1322]/50 transition-colors">
                          <td className="p-4 text-stone-200 font-bold">{hist.id}</td>
                          <td className="p-4 text-[#3b82f6]">{hist.eng}</td>
                          <td className="p-4 text-stone-500">{hist.time}</td>
                          <td className="p-4 font-bold text-stone-200">{hist.ot}</td>
                          <td className="p-4 text-rose-400">{hist.late}</td>
                          <td className="p-4 text-right">
                            <span className="px-2 py-0.5 border border-stone-800 rounded bg-stone-900 text-stone-400 uppercase text-[10px]">
                              {hist.st}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* ======================================= */}
          {/* PAGE 6: CONTROL CENTER SETTINGS         */}
          {/* ======================================= */}
          {activePage === 'settings' && (
            <div id="settings" className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-fadeIn text-xs">
              
              {/* Column 1: Resources capability setting list */}
              <div className="rounded-2xl glass-panel p-6 space-y-4">
                <div className="border-b border-[#3b82f6]/10 pb-3">
                  <h3 className="font-display font-black tracking-wider text-sm text-[#3b82f6] uppercase">Resource Pipelines Configuration</h3>
                  <p className="text-[#64748b] text-[11px]">Define workforce capacities, skills, and window limits</p>
                </div>

                <div className="space-y-4">
                  {resources.map((res, i) => (
                    <div 
                      key={res.id}
                      className="p-3.5 bg-[#080c14]/60 border border-[#3b82f6]/10 rounded-xl space-y-2"
                    >
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-display font-black text-[#01cbd1]">{res.id} // {res.name}</span>
                        <button 
                          type="button" 
                          onClick={() => alert("Configure resource parameters dynamically via code")}
                          className="text-[#3b82f6] hover:text-[#50a0ff] font-mono text-[10px]"
                        >
                          Modify Parameters
                        </button>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-stone-400">
                        <span>Skills allocated: <b className="text-stone-300 block bg-stone-900 px-1 rounded inline-block uppercase text-[9px] mt-0.5">{res.skills.join(', ')}</b></span>
                        <span>Working hours shift: <b className="text-stone-300 block font-bold mt-0.5">{res.shift_start}:00 - {res.shift_end}:00</b></span>
                        <span>Daily max limit: <b className="text-[#22c55e] block font-bold mt-0.5">{res.max_hours} Hours</b></span>
                      </div>
                    </div>
                  ))}
                </div>

                <button 
                  onClick={() => alert("Deploy new resource container pipeline node")}
                  className="w-full py-2 border border-dotted border-[#3b82f6]/25 hover:border-[#3b82f6]/50 rounded-lg text-[#64748b] hover:text-[#e2e8f0] font-mono font-bold text-[10px] uppercase cursor-pointer"
                >
                  ＋ Add Workspace Resource Node
                </button>
              </div>

              {/* Column 2: App & solver configuration toggles */}
              <div className="rounded-2xl glass-panel p-6 space-y-6">
                <div className="border-b border-[#3b82f6]/10 pb-3">
                  <h3 className="font-display font-black tracking-wider text-sm text-[#06b6d4] uppercase">Control System Preferences</h3>
                  <p className="text-[#64748b] text-[11px]">Global system flags and webhooks automation parameters</p>
                </div>

                <div className="space-y-4 text-stone-300">
                  <div className="flex justify-between items-center bg-[#080c14]/40 p-2.5 rounded border border-[#3b82f6]/5">
                    <div>
                      <span className="font-bold block text-stone-200">System Dark Horizon Theme</span>
                      <span className="text-[10px] text-stone-500">Forced eye-safe visual interface control room mode</span>
                    </div>
                    <span className="text-[10px] font-mono text-[#06b6d4] uppercase border border-[#06b6d4]/30 px-2 py-0.5 bg-[#06b6d4]/10 rounded-full">Locked</span>
                  </div>

                  <div className="flex justify-between items-center bg-[#080c14]/40 p-2.5 rounded border border-[#3b82f6]/5">
                    <div>
                      <span className="font-bold block text-stone-200">Auto-Run Solver on Task Changes</span>
                      <span className="text-[10px] text-stone-500">Instantly optimize constraints schedule on state modifications</span>
                    </div>
                    <input type="checkbox" defaultChecked className="w-4 h-4 accent-[#3b82f6]" />
                  </div>

                  <div className="flex justify-between items-center bg-[#080c14]/40 p-2.5 rounded border border-[#3b82f6]/5">
                    <div>
                      <span className="font-bold block text-[#64748b]">External Discord / Slack Notification Webhook</span>
                      <span className="text-[10px] text-stone-600">Post schedule milestones achievements automatically to chat Channels</span>
                    </div>
                    <input type="checkbox" disabled className="w-4 h-4 accent-[#3b82f6] opacity-30" />
                  </div>

                  <div className="space-y-2 pt-2 text-stone-400">
                    <label className="text-[10px] font-mono text-[#64748b] uppercase tracking-wider block">Default Solver Engine Preference</label>
                    <select className="w-full bg-[#080c14] border border-stone-800 p-2 rounded text-stone-300 outline-none">
                      <option>CP-SAT Core Integer Logic Engine</option>
                      <option>Greedy Top Sort Priority Queue</option>
                      <option>Hybrid Multi-Criteria passes heuristic</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Column 3: About project and tags */}
              <div className="rounded-2xl glass-panel p-6 flex flex-col justify-between space-y-6">
                <div>
                  <div className="border-b border-[#3b82f6]/10 pb-3">
                    <h3 className="font-display font-black tracking-wider text-sm text-[#3b82f6] uppercase">About / Project Info</h3>
                    <p className="text-[#64748b] text-[11px]">System diagnostics and algorithms credentials metadata</p>
                  </div>

                  <div className="space-y-4 pt-4 text-stone-300">
                    <p className="font-sans leading-relaxed text-stone-400">
                      <b>Task Scheduler Optimization System</b> is a constraint-aware scheduling controller designed to minimize late delivery delays while evaluating shift availability criteria, precedence keys, and skill assignments.
                    </p>

                    <div className="space-y-1">
                      <span className="text-[9px] font-mono text-[#64748b] uppercase block">DSA Algorithms & Mechanics Applied:</span>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {["Greedy", "CP-SAT", "Topological Sort", "Priority Queue", "Min makespan", "Directed Cycle Check", "Heuristics", "Dynamic Programming"].map((alg, index) => (
                          <span key={index} className="px-1.5 py-0.5 bg-stone-900 text-stone-400 font-mono text-[9px] border border-stone-800 rounded">
                            {alg}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1 mt-4">
                      <span className="text-[9px] font-mono text-[#64748b] uppercase block">Integrated Tech Stack components:</span>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {["React 19", "Vite JS", "TypeScript ESM", "Tailwind CSS v4 theme", "PostCSS", "OR-Tools OR-SAT Core"].map((tech, index) => (
                          <span key={index} className="px-1.5 py-0.5 bg-stone-900 text-[#06b6d4] font-mono text-[9px] border border-[#06b6d4]/10 rounded">
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex gap-2 pt-6 border-t border-[#3b82f6]/10">
                  <a
                    href="https://github.com" 
                    target="_blank" 
                    rel="noreferrer"
                    className="flex-1 py-2 bg-stone-900 border border-stone-800 rounded text-center text-xs text-stone-400 hover:text-white flex items-center justify-center gap-1 cursor-pointer hover:bg-stone-800 transition-colors"
                  >
                    <Github className="w-3.5 h-3.5" />
                    <span>View GitHub Proof</span>
                  </a>
                  <button 
                    onClick={() => {
                      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({ tasks, resources, solverConfig, currentPlan, kpis }, null, 2));
                      const downloadAnchor = document.createElement('a');
                      downloadAnchor.setAttribute("href", dataStr);
                      downloadAnchor.setAttribute("download", "taskopt_config.json");
                      document.body.appendChild(downloadAnchor);
                      downloadAnchor.click();
                      downloadAnchor.remove();
                    }}
                    className="py-2 px-3 border border-stone-800 rounded text-stone-400 hover:text-white flex items-center justify-center gap-1 cursor-pointer transition-all hover:bg-stone-900"
                    title="Export Configuration JSON file"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

            </div>
          )}

        </div>
      </main>

    </div>
  );
}
