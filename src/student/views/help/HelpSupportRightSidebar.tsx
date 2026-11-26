import React from 'react';
import {
  MessageSquare,
  Mail,
  Headphones,
  CheckCircle2,
  ChevronRight,
} from 'lucide-react';

interface HelpSupportRightSidebarProps {
  onOpenLiveChat?: () => void;
  onOpenSubmitRequest?: () => void;
}

export const HelpSupportRightSidebar: React.FC<HelpSupportRightSidebarProps> = ({
  onOpenLiveChat,
  onOpenSubmitRequest,
}) => {
  return (
    <div className="space-y-6">
      {/* 1. Contact Support Card */}
      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-4">
        <div>
          <h3 className="text-sm font-bold text-gray-900">Contact Support</h3>
          <p className="text-xs text-gray-500 mt-0.5">Our team is ready to help you.</p>
        </div>

        <div className="space-y-3">
          {/* Live Chat */}
          <div
            onClick={onOpenLiveChat}
            className="p-3 rounded-xl border border-gray-100 hover:border-teal-200 hover:bg-teal-50/20 transition-all flex items-center justify-between cursor-pointer group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
                    Live Chat
                  </h4>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Online
                  </span>
                </div>
                <p className="text-[11px] text-gray-500 mt-0.5">Chat with our support team</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-blue-600 transition-colors" />
          </div>

          {/* Email Support */}
          <div
            onClick={onOpenSubmitRequest}
            className="p-3 rounded-xl border border-gray-100 hover:border-purple-200 hover:bg-purple-50/20 transition-all flex items-center justify-between cursor-pointer group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-gray-900 group-hover:text-purple-600 transition-colors">
                  Email Support
                </h4>
                <p className="text-[11px] text-purple-700 font-semibold mt-0.5">support@elingway.id</p>
                <p className="text-[10px] text-gray-400">Response within 24 hours</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-purple-600 transition-colors" />
          </div>

          {/* Support Hours */}
          <div className="p-3 rounded-xl border border-gray-100 bg-gray-50/50 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Headphones className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-gray-900">Support Hours</h4>
                <p className="text-[11px] text-gray-600 mt-0.5">Monday – Friday</p>
                <p className="text-[10px] text-gray-500 font-medium">08:00 – 17:00 WIB</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-300" />
          </div>
        </div>
      </div>

      {/* 2. System Status Card */}
      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-gray-900">System Status</h3>
          <span className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer">
            View Details &rarr;
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/60 flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-xs font-bold text-emerald-900">All Systems Operational</h4>
            <p className="text-[11px] text-emerald-700 mt-0.5 leading-relaxed">
              Elingway platform and learning servers are running smoothly.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
