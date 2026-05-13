import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../../services/api';
import ChatWindow from '../../components/ChatWindow';

const STATUS_OPTIONS = ['open', 'pending', 'closed', 'escalated'];
const PRIORITY_OPTIONS = ['low', 'medium', 'high'];

export default function AgentChat() {
  const { id } = useParams();
  const qc = useQueryClient();
  const [aiLoading, setAiLoading] = useState('');
  const [suggestion, setSuggestion] = useState('');

  const { data: ticket, isLoading } = useQuery({
    queryKey: ['ticket', id],
    queryFn: () => api.get(`/tickets/${id}`).then((r) => r.data),
  });

  const updateMutation = useMutation({
    mutationFn: (updates) => api.patch(`/tickets/${id}`, updates),
    onSuccess: () => {
      qc.invalidateQueries(['ticket', id]);
      qc.invalidateQueries(['tickets']);
      toast.success('Ticket updated');
    },
  });

  const runAI = async (action) => {
    setAiLoading(action);
    setSuggestion('');
    try {
      const { data } = await api.post(`/ai/${action}/${id}`);
      if (action === 'suggest') setSuggestion(data.suggestion);
      if (action === 'summarize') {
        toast.success('Summary saved to ticket');
        qc.invalidateQueries(['ticket', id]);
      }
      if (action === 'sentiment') {
        toast.success(`Sentiment: ${data.sentiment}`);
        qc.invalidateQueries(['ticket', id]);
      }
    } catch {
      toast.error('AI action failed');
    } finally {
      setAiLoading('');
    }
  };

  if (isLoading) return <div className="p-6 text-gray-400">Loading...</div>;

  return (
    <div className="h-screen flex">
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="px-4 py-2 border-b border-gray-100 bg-white">
          <Link to="/agent" className="text-sm text-primary-600 hover:underline">
            ← All Tickets
          </Link>
        </div>
        <div className="flex-1 overflow-hidden">
          <ChatWindow ticketId={id} ticket={ticket} />
        </div>
      </div>

      <aside className="w-72 border-l border-gray-100 bg-white overflow-y-auto flex-shrink-0 p-5 space-y-5">
        <div>
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
            Ticket Details
          </h3>
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Status</label>
              <select
                className="input"
                value={ticket?.status || ''}
                onChange={(e) => updateMutation.mutate({ status: e.target.value })}
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Priority</label>
              <select
                className="input"
                value={ticket?.priority || ''}
                onChange={(e) => updateMutation.mutate({ priority: e.target.value })}
              >
                {PRIORITY_OPTIONS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            {ticket?.sentiment && (
              <div>
                <label className="block text-xs text-gray-500 mb-1">Sentiment</label>
                <p className="text-sm font-medium capitalize text-gray-700">{ticket.sentiment}</p>
              </div>
            )}
            {ticket?.customer && (
              <div>
                <label className="block text-xs text-gray-500 mb-1">Customer</label>
                <p className="text-sm text-gray-700">{ticket.customer.name}</p>
                <p className="text-xs text-gray-400">{ticket.customer.email}</p>
              </div>
            )}
          </div>
        </div>

        <div>
          <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
            AI Tools
          </h3>
          <div className="space-y-2">
            <button
              onClick={() => runAI('suggest')}
              disabled={!!aiLoading}
              className="btn-secondary w-full text-sm"
            >
              {aiLoading === 'suggest' ? 'Thinking...' : '💡 Suggest Reply'}
            </button>
            <button
              onClick={() => runAI('summarize')}
              disabled={!!aiLoading}
              className="btn-secondary w-full text-sm"
            >
              {aiLoading === 'summarize' ? 'Summarizing...' : '📝 Summarize'}
            </button>
            <button
              onClick={() => runAI('sentiment')}
              disabled={!!aiLoading}
              className="btn-secondary w-full text-sm"
            >
              {aiLoading === 'sentiment' ? 'Analyzing...' : '🎭 Analyze Sentiment'}
            </button>
          </div>

          {suggestion && (
            <div className="mt-3 p-3 bg-purple-50 rounded-lg border border-purple-200">
              <p className="text-xs text-purple-600 font-medium mb-1">AI Suggestion</p>
              <p className="text-sm text-gray-700">{suggestion}</p>
              <button
                className="mt-2 text-xs text-purple-600 hover:underline"
                onClick={() => {
                  navigator.clipboard.writeText(suggestion);
                  toast.success('Copied!');
                }}
              >
                Copy to clipboard
              </button>
            </div>
          )}
        </div>

        {ticket?.summary && (
          <div>
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
              Summary
            </h3>
            <p className="text-sm text-gray-600 leading-relaxed">{ticket.summary}</p>
          </div>
        )}
      </aside>
    </div>
  );
}
