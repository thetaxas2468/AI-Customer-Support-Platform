import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { formatDistanceToNow } from 'date-fns';
import clsx from 'clsx';

const STATUS_COLORS = {
  open: 'bg-blue-100 text-blue-700',
  pending: 'bg-yellow-100 text-yellow-700',
  closed: 'bg-gray-100 text-gray-600',
  escalated: 'bg-red-100 text-red-700',
};

const PRIORITY_COLORS = {
  low: 'bg-green-100 text-green-700',
  medium: 'bg-yellow-100 text-yellow-700',
  high: 'bg-red-100 text-red-700',
};

const SENTIMENT_COLORS = {
  positive: 'text-green-600',
  neutral: 'text-gray-400',
  negative: 'text-orange-500',
  angry: 'text-red-600',
};

const SENTIMENT_ICONS = {
  positive: '😊',
  neutral: '😐',
  negative: '😞',
  angry: '😡',
};

export default function AgentHome() {
  const [filters, setFilters] = useState({ status: '', priority: '' });
  const qc = useQueryClient();

  const query = Object.entries(filters)
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}=${v}`)
    .join('&');

  const { data: tickets = [], isLoading } = useQuery({
    queryKey: ['tickets', filters],
    queryFn: () => api.get(`/tickets${query ? '?' + query : ''}`).then((r) => r.data),
  });

  const assignMutation = useMutation({
    mutationFn: (id) => api.post(`/tickets/${id}/assign`),
    onSuccess: () => {
      qc.invalidateQueries(['tickets']);
      toast.success('Ticket assigned to you');
    },
  });

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">All Tickets</h1>
          <p className="text-sm text-gray-400 mt-0.5">{tickets.length} tickets</p>
        </div>
        <div className="flex gap-2">
          <select
            className="input w-36"
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          >
            <option value="">All Status</option>
            <option value="open">Open</option>
            <option value="pending">Pending</option>
            <option value="escalated">Escalated</option>
            <option value="closed">Closed</option>
          </select>
          <select
            className="input w-36"
            value={filters.priority}
            onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
          >
            <option value="">All Priority</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="bg-white rounded-lg h-16 animate-pulse border border-gray-100" />
          ))}
        </div>
      ) : tickets.length === 0 ? (
        <div className="text-center py-16 text-gray-400">No tickets found</div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-xs text-gray-400 uppercase">
                <th className="text-left px-4 py-3 font-medium">Subject</th>
                <th className="text-left px-4 py-3 font-medium">Customer</th>
                <th className="text-left px-4 py-3 font-medium">Status</th>
                <th className="text-left px-4 py-3 font-medium">Priority</th>
                <th className="text-left px-4 py-3 font-medium">Sentiment</th>
                <th className="text-left px-4 py-3 font-medium">Agent</th>
                <th className="text-left px-4 py-3 font-medium">Updated</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {tickets.map((t, i) => (
                <tr
                  key={t._id}
                  className={clsx(
                    'border-b border-gray-50 hover:bg-gray-50 transition-colors',
                    i === tickets.length - 1 && 'border-0'
                  )}
                >
                  <td className="px-4 py-3">
                    <Link
                      to={`/agent/ticket/${t._id}`}
                      className="font-medium text-gray-900 hover:text-primary-600 truncate block max-w-xs"
                    >
                      {t.subject}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{t.customer?.name}</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${STATUS_COLORS[t.status]}`}>{t.status}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`badge ${PRIORITY_COLORS[t.priority]}`}>{t.priority}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`${SENTIMENT_COLORS[t.sentiment]} text-base`}>
                      {SENTIMENT_ICONS[t.sentiment] || '😐'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    {t.assignedAgent ? (
                      <span className="text-primary-600 font-medium">{t.assignedAgent.name}</span>
                    ) : (
                      <button
                        onClick={() => assignMutation.mutate(t._id)}
                        className="text-xs text-gray-400 hover:text-primary-600 underline"
                      >
                        Assign to me
                      </button>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-400 text-xs">
                    {formatDistanceToNow(new Date(t.updatedAt), { addSuffix: true })}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      to={`/agent/ticket/${t._id}`}
                      className="btn-secondary text-xs py-1 px-3"
                    >
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
