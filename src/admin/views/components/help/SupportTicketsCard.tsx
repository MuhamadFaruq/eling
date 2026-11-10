import React from 'react';
import { Plus, ChevronRight, ArrowRight } from 'lucide-react';
import { SupportTicketItem } from '../../../models/helpSupportModel';

interface SupportTicketsCardProps {
  tickets: SupportTicketItem[];
  onOpenNewTicket: () => void;
  onSelectTicket: (ticket: SupportTicketItem) => void;
}

export const SupportTicketsCard: React.FC<SupportTicketsCardProps> = ({
  tickets,
  onOpenNewTicket,
  onSelectTicket,
}) => {
  const getStatusClass = (status: SupportTicketItem['status']) => {
    switch (status) {
      case 'Open':
        return 'bg-rose-50 text-rose-600 border border-rose-200/50';
      case 'In Progress':
        return 'bg-sky-50 text-sky-700 border border-sky-200/50';
      case 'Resolved':
        return 'bg-emerald-50 text-emerald-700 border border-emerald-200/50';
      case 'Closed':
        return 'bg-slate-100 text-slate-600 border border-slate-200';
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs flex flex-col justify-between h-full space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">
            My Support Tickets
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Track the status of your support requests.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenNewTicket}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white text-[11px] font-bold shadow-xs cursor-pointer shrink-0 transition-colors"
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>New Ticket</span>
        </button>
      </div>

      <div className="overflow-x-auto flex-1">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 text-slate-500 text-[10.5px] font-bold">
              <th className="py-2 pr-2 font-bold">Ticket ID</th>
              <th className="py-2 px-2 font-bold">Subject</th>
              <th className="py-2 px-2 font-bold">Status</th>
              <th className="py-2 px-2 font-bold">Last Updated</th>
              <th className="py-2 w-5"></th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-50">
            {tickets.slice(0, 5).map((tk) => (
              <tr
                key={tk.id}
                onClick={() => onSelectTicket(tk)}
                className="hover:bg-slate-50/70 transition-colors cursor-pointer group"
              >
                <td className="py-2.5 pr-2 text-[11px] font-bold text-slate-700 whitespace-nowrap">
                  {tk.ticketCode}
                </td>
                <td className="py-2.5 px-2 text-[11px] font-semibold text-slate-700 max-w-[140px] truncate">
                  {tk.subject}
                </td>
                <td className="py-2.5 px-2 whitespace-nowrap">
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${getStatusClass(
                      tk.status
                    )}`}
                  >
                    {tk.status}
                  </span>
                </td>
                <td className="py-2.5 px-2 text-[10px] text-slate-500 font-medium whitespace-nowrap">
                  {tk.lastUpdated}
                </td>
                <td className="py-2.5 text-right">
                  <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-600 inline" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex justify-end pt-1">
        <button
          type="button"
          onClick={() => tickets[0] && onSelectTicket(tickets[0])}
          className="text-[11px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-0.5 cursor-pointer"
        >
          <span>View All Tickets</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
};

