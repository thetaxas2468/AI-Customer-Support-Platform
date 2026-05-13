import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { formatDistanceToNow } from 'date-fns';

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

export default function CustomerHome() {
  const [subject, setSubject] = useState('');
  const [showForm, setShowForm] = useState(false);
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: tickets = [], isLoading } = useQuery({
    queryKey: ['my-tickets'],
    queryFn: () => api.get('/tickets/my').then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: (subject) => api.post('/tickets', { subject }),
    onSuccess: (res) => {
      qc.invalidateQueries(['my-tickets']);
      toast.success('Ticket created');
      setSubject('');
      setShowForm(false);
      navigate(`/customer/ticket/${res.data._id}`);
    },
    onError: (err) => toast.error(err.response?.data?.message || 'Failed'),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">My Support Tickets</h1>
          <p className="text-sm text-gray-500 mt-0.5">Track and manage your requests</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary">
          + New Ticket
        </button>
      </div>

      {showForm && (
        <div className="card">
          <h2 className="font-medium text-gray-800 mb-3">New Support Ticket</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (subject.trim()) createMutation.mutate(subject.trim());
            }}
            className="flex gap-3"
          >
            <input
              className="input flex-1"
              placeholder="Describe your issue..."
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
            />
            <button type="submit" className="btn-primary" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Creating...' : 'Submit'}
            </button>
          </form>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card animate-pulse h-20" />
          ))}
        </div>
      ) : tickets.length === 0 ? (
        <div className="card text-center py-12">
          <p className="text-gray-400 text-sm">No tickets yet</p>
          <button onClick={() => setShowForm(true)} className="btn-primary mt-4">
            Create your first ticket
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {tickets.map((ticket) => (
            <Link
              key={ticket._id}
              to={`/customer/ticket/${ticket._id}`}
              className="card block hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 truncate">{ticket.subject}</p>
                  {ticket.lastMessage && (
                    <p className="text-sm text-gray-500 mt-0.5 truncate">{ticket.lastMessage}</p>
                  )}
                  <p className="text-xs text-gray-400 mt-1">
                    {formatDistanceToNow(new Date(ticket.updatedAt), { addSuffix: true })}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <span className={`badge ${STATUS_COLORS[ticket.status]}`}>{ticket.status}</span>
                  <span className={`badge ${PRIORITY_COLORS[ticket.priority]}`}>
                    {ticket.priority}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
