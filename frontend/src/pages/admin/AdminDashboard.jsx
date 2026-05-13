import { useQuery } from '@tanstack/react-query';
import api from '../../services/api';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend,
} from 'recharts';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

const StatCard = ({ label, value, color = 'text-gray-900' }) => (
  <div className="card">
    <p className="text-sm text-gray-500">{label}</p>
    <p className={`text-3xl font-bold mt-1 ${color}`}>{value}</p>
  </div>
);

export default function AdminDashboard() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () => api.get('/admin/stats').then((r) => r.data),
  });

  const { data: agentPerf = [] } = useQuery({
    queryKey: ['admin-agents'],
    queryFn: () => api.get('/admin/agents').then((r) => r.data),
  });

  if (isLoading) {
    return (
      <div className="p-6 grid grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="card animate-pulse h-24" />
        ))}
      </div>
    );
  }

  const sentimentData = (stats?.sentimentCounts || []).map((s) => ({
    name: s._id,
    value: s.count,
  }));

  const priorityData = (stats?.priorityCounts || []).map((p) => ({
    name: p._id,
    value: p.count,
  }));

  const agentData = agentPerf.map((a) => ({
    name: a.agent.name,
    assigned: a.assigned,
    resolved: a.resolved,
  }));

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-xl font-semibold text-gray-900">Dashboard</h1>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard label="Total Tickets" value={stats.totalTickets} />
        <StatCard label="Open" value={stats.openTickets} color="text-blue-600" />
        <StatCard label="Closed" value={stats.closedTickets} color="text-green-600" />
        <StatCard label="Agents" value={stats.totalAgents} color="text-purple-600" />
        <StatCard label="Customers" value={stats.totalCustomers} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="font-medium text-gray-700 mb-4">Tickets Over Time</h2>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={stats.ticketsByDay || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="_id" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Line type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2 className="font-medium text-gray-700 mb-4">Sentiment Distribution</h2>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={sentimentData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name }) => name}>
                {sentimentData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2 className="font-medium text-gray-700 mb-4">Priority Breakdown</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={priorityData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2 className="font-medium text-gray-700 mb-4">Agent Performance</h2>
          {agentData.length === 0 ? (
            <p className="text-sm text-gray-400">No agent data yet</p>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={agentData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="assigned" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="resolved" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}
