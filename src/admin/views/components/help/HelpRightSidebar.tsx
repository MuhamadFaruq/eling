import React from 'react';
import {
  MessageCircle,
  Mail,
  Phone,
  ChevronRight,
  ChevronDown,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import { FaqItem, SystemServiceStatus } from '../../../models/helpSupportModel';

interface HelpRightSidebarProps {
  faqs: FaqItem[];
  expandedFaqId: string | null;
  onToggleFaq: (id: string) => void;
  services: SystemServiceStatus[];
  onOpenLiveChat: () => void;
  onEmailSupport: () => void;
  onPhoneSupport: () => void;
  onViewStatusDetails: () => void;
}

export const HelpRightSidebar: React.FC<HelpRightSidebarProps> = ({
  faqs,
  expandedFaqId,
  onToggleFaq,
  services,
  onOpenLiveChat,
  onEmailSupport,
  onPhoneSupport,
  onViewStatusDetails,
}) => {
  return (
    <div className="space-y-4">
      {/* 1. Contact Support Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs space-y-3">
        <div>
          <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">
            Contact Support
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
            Need further assistance? Our support team is here to help.
          </p>
        </div>

        <div className="space-y-2.5">
          {/* Live Chat */}
          <button
            type="button"
            onClick={onOpenLiveChat}
            className="w-full text-left flex items-center gap-3 p-3 rounded-xl bg-[#ECFDF5] hover:bg-[#D1FAE5]/80 border border-emerald-100 transition-colors cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
              <MessageCircle className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-emerald-800 leading-tight">
                Live Chat
              </p>
              <p className="text-[10px] text-slate-600 font-medium mt-0.5">
                Available: Mon-Fri, 08:00–17:00 WIB
              </p>
            </div>
          </button>

          {/* Email Support */}
          <button
            type="button"
            onClick={onEmailSupport}
            className="w-full text-left flex items-center gap-3 p-3 rounded-xl bg-[#EFF6FF] hover:bg-[#DBEAFE]/80 border border-blue-100 transition-colors cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Mail className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-blue-800 leading-tight">
                Email Support
              </p>
              <p className="text-[10px] font-bold text-slate-700 mt-0.5 truncate">
                support@elingway.id
              </p>
              <p className="text-[9.5px] text-slate-500">
                Response within 1 business day
              </p>
            </div>
          </button>

          {/* Phone Support */}
          <button
            type="button"
            onClick={onPhoneSupport}
            className="w-full text-left flex items-center gap-3 p-3 rounded-xl bg-[#FFFBEB] hover:bg-[#FEF3C7]/80 border border-amber-100 transition-colors cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0">
              <Phone className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-amber-800 leading-tight">
                Phone Support
              </p>
              <p className="text-[10px] font-bold text-slate-700 mt-0.5">
                +62 21 1234 5678
              </p>
              <p className="text-[9.5px] text-slate-500">
                Mon-Fri, 08:00–17:00 WIB
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* 2. Frequently Asked Questions Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs sm:text-sm font-extrabold text-slate-800 tracking-tight truncate">
            Frequently Asked Questions
          </h3>
          <button
            type="button"
            onClick={() => faqs[0] && onToggleFaq(faqs[0].id)}
            className="text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer shrink-0"
          >
            View All
          </button>
        </div>

        <div className="divide-y divide-slate-50">
          {faqs.map((faq) => {
            const isExpanded = expandedFaqId === faq.id;
            return (
              <div key={faq.id} className="py-2">
                <button
                  type="button"
                  onClick={() => onToggleFaq(faq.id)}
                  className="w-full flex items-center justify-between gap-2 text-left text-[11px] font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
                >
                  <span>{faq.question}</span>
                  {isExpanded ? (
                    <ChevronDown className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                  )}
                </button>
                {isExpanded && (
                  <p className="text-[10.5px] text-slate-500 mt-1.5 leading-relaxed bg-slate-50 p-2 rounded-lg">
                    {faq.answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. System Status Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-xs space-y-3">
        <h3 className="text-sm font-extrabold text-slate-800 tracking-tight">
          System Status
        </h3>

        <div>
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-700">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 fill-emerald-500/15" />
            <span>All Systems Operational</span>
          </div>
          <p className="text-[10px] text-slate-400 font-medium mt-0.5">
            Last checked: Mar 15, 2025, 14:30 WIB
          </p>
        </div>

        <div className="space-y-2 pt-1 border-t border-slate-50">
          {services.map((svc) => (
            <div
              key={svc.name}
              className="flex items-center justify-between text-[11px]"
            >
              <span className="font-medium text-slate-600">{svc.name}</span>
              <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                {svc.status}
              </span>
            </div>
          ))}
        </div>

        <div className="pt-1 flex justify-end">
          <button
            type="button"
            onClick={onViewStatusDetails}
            className="text-[11px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-0.5 cursor-pointer"
          >
            <span>View Status Details</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </div>
  );
};

