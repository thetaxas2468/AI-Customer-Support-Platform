import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import api from '../../services/api';
import ChatWindow from '../../components/ChatWindow';

export default function CustomerChat() {
  const { id } = useParams();

  const { data: ticket } = useQuery({
    queryKey: ['ticket', id],
    queryFn: () => api.get(`/tickets/${id}`).then((r) => r.data),
  });

  return (
    <div className="h-[calc(100vh-56px)] flex flex-col bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="px-4 py-2 border-b border-gray-100">
        <Link to="/customer" className="text-sm text-primary-600 hover:underline">
          ← Back to tickets
        </Link>
      </div>
      <div className="flex-1 overflow-hidden">
        <ChatWindow ticketId={id} ticket={ticket} />
      </div>
    </div>
  );
}
