import React, { useState } from 'react';
import { Search, ChevronDown, ChevronRight, HelpCircle } from 'lucide-react';
import { FaqItem } from '../../models/helpSupportModel';

interface FaqsViewProps {
  faqs: FaqItem[];
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  expandedFaqId: string | null;
  onToggleFaq: (id: string) => void;
}

export const FaqsView: React.FC<FaqsViewProps> = ({
  faqs,
  selectedCategory,
  onSelectCategory,
  expandedFaqId,
  onToggleFaq,
}) => {
  const [faqSearch, setFaqSearch] = useState('');
  const [helpfulById, setHelpfulById] = useState<Record<string, 'yes' | 'no'>>({});

  const categories = [
    'All Categories',
    'Account & Login',
    'Learning Content',
    'Assessment & Grading',
    'Technical Issues',
    'Meet Eling',
    'Certificates & Achievements',
    'Other',
  ];

  const filteredFaqs = faqs.filter((f) => {
    if (selectedCategory !== 'All Categories' && f.category !== selectedCategory) {
      return false;
    }
    if (faqSearch.trim()) {
      const q = faqSearch.toLowerCase();
      return f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Subtitle */}
      <div className="border-b border-gray-100 pb-3">
        <h2 className="text-lg font-bold text-gray-900">Frequently Asked Questions</h2>
        <p className="text-xs text-gray-500 mt-0.5">Find answers to common questions about Elingway.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Category Sidebar (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-2xl p-5 border border-gray-100 shadow-sm space-y-4">
          {/* Search Box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search FAQs..."
              value={faqSearch}
              onChange={(e) => setFaqSearch(e.target.value)}
              className="w-full text-xs pl-8 pr-3 py-2 rounded-xl bg-gray-50 border border-gray-200 outline-none focus:bg-white focus:ring-2 focus:ring-teal-500/20"
            />
          </div>

          {/* Categories List */}
          <div className="space-y-1 pt-1">
            {categories.map((cat) => {
              const isActive = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => onSelectCategory(cat)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer text-left ${
                    isActive
                      ? 'bg-teal-50 text-teal-800 font-bold border border-teal-200/60 shadow-2xs'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  }`}
                >
                  <span className="truncate">{cat}</span>
                  {isActive && <ChevronRight className="w-3.5 h-3.5 text-teal-600 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Accordion List (8 cols) */}
        <div className="lg:col-span-8 space-y-3">
          {filteredFaqs.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 border border-gray-100 text-center">
              <HelpCircle className="w-8 h-8 text-gray-300 mx-auto mb-2" />
              <p className="text-xs font-semibold text-gray-700">No questions found matching your criteria</p>
              <p className="text-[11px] text-gray-400 mt-0.5">Try searching with other keywords or choose All Categories.</p>
            </div>
          ) : (
            filteredFaqs.map((faq) => {
              const isExpanded = expandedFaqId === faq.id;
              return (
                <div
                  key={faq.id}
                  className={`bg-white rounded-2xl border transition-all overflow-hidden ${
                    isExpanded ? 'border-teal-300 shadow-xs' : 'border-gray-100 hover:border-gray-200'
                  }`}
                >
                  <button
                    onClick={() => onToggleFaq(faq.id)}
                    className="w-full p-4 sm:p-5 flex items-center justify-between text-left gap-4 cursor-pointer"
                  >
                    <span className="text-xs sm:text-sm font-bold text-gray-900 leading-snug">
                      {faq.question}
                    </span>
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-transform ${
                        isExpanded ? 'bg-teal-50 text-teal-700 rotate-180' : 'bg-gray-50 text-gray-400'
                      }`}
                    >
                      <ChevronDown className="w-4 h-4" />
                    </span>
                  </button>

                  {isExpanded && (
                    <div className="px-5 pb-5 pt-1 text-xs text-gray-600 leading-relaxed border-t border-gray-50 animate-in fade-in duration-150">
                      <p>{faq.answer}</p>
                      <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-400">
                        <span>Was this answer helpful?</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setHelpfulById((prev) => ({ ...prev, [faq.id]: 'yes' }))}
                            className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${helpfulById[faq.id] === 'yes' ? 'bg-teal-50 text-teal-700' : 'bg-gray-50 hover:bg-teal-50 hover:text-teal-700'}`}
                          >
                            Yes 👍
                          </button>
                          <button
                            type="button"
                            onClick={() => setHelpfulById((prev) => ({ ...prev, [faq.id]: 'no' }))}
                            className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${helpfulById[faq.id] === 'no' ? 'bg-rose-50 text-rose-700' : 'bg-gray-50 hover:bg-gray-100'}`}
                          >
                            No 👎
                          </button>
                          {helpfulById[faq.id] ? (
                            <span className="text-[10px] text-gray-500">
                              Saved on this page only.
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
