import React, { useState, useMemo } from 'react';
import { Minus, Tag, FileText, History, Search, ArrowLeft } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../utils/cn';
import { Language } from '../types';
import { translations } from '../translations';

interface ExpensesProps {
  onAddExpense: (data: { 
    amount: number; 
    category: string; 
    note: string;
    isRecurring?: boolean;
    frequency?: 'weekly' | 'monthly' | 'yearly';
  }) => void;
  expenseHistory: any[];
  language: Language;
  initialTab?: 'new' | 'history';
  onBack?: () => void;
}

const categories = ['Rent', 'Inventory', 'Salary', 'Utility', 'Food', 'Other'];

export const Expenses = React.memo(({ onAddExpense, expenseHistory = [], language, initialTab = 'new', onBack }: ExpensesProps) => {
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Other');
  const [note, setNote] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [frequency, setFrequency] = useState<'weekly' | 'monthly' | 'yearly'>('monthly');
  const [activeTab, setActiveTab] = useState<'new' | 'history'>(initialTab);

  React.useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);
  const [searchTerm, setSearchTerm] = useState('');

  const t = translations[language];

  const filteredHistory = useMemo(() => {
    if (!expenseHistory) return [];
    if (!searchTerm) return expenseHistory;
    const term = searchTerm.toLowerCase();
    return expenseHistory.filter(tx => {
      const cat = tx.category?.toLowerCase() || '';
      const n = tx.note?.toLowerCase() || '';
      const amt = tx.amount?.toString() || '';
      return cat.includes(term) || n.includes(term) || amt.includes(term);
    });
  }, [expenseHistory, searchTerm]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount) return;
    onAddExpense({
      amount: Math.round(parseFloat(amount)),
      category,
      note,
      isRecurring,
      frequency: isRecurring ? frequency : undefined
    });
    setAmount('');
    setCategory('Other');
    setNote('');
    setIsRecurring(false);
  };

  return (
    <div className={cn(
      "flex flex-col min-h-screen",
      onBack ? "fixed inset-0 z-[60] bg-white" : "bg-zinc-50"
    )}>
      <div className={cn("flex flex-col gap-4 bg-white border-b border-zinc-100 p-4 sticky top-0 z-20")}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {onBack && (
              <button
                onClick={onBack}
                className="rounded-full bg-zinc-50 p-2 text-zinc-600 transition-all active:scale-90"
              >
                <ArrowLeft size={20} />
              </button>
            )}
            <div className="space-y-1">
              <h1 className="text-xl font-bold tracking-tight text-zinc-900">{t.expenseTracker}</h1>
              <p className="text-xs text-zinc-500">{t.manageCosts}</p>
            </div>
          </div>
          <div className="flex rounded-xl bg-zinc-100 p-1">
            <button
              onClick={() => setActiveTab('new')}
              className={cn(
                "rounded-lg px-4 py-1.5 text-xs font-bold transition-all",
                activeTab === 'new' ? "bg-white text-rose-600 shadow-sm" : "text-zinc-500"
              )}
            >
              {t.addExpense}
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={cn(
                "rounded-lg px-4 py-1.5 text-xs font-bold transition-all",
                activeTab === 'history' ? "bg-white text-rose-600 shadow-sm" : "text-zinc-500"
              )}
            >
              {t.history}
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === 'new' ? (
        <div className="rounded-2xl bg-white p-5 shadow-sm border border-zinc-100">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-widest text-zinc-400 px-1">{t.expenseAmount}</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl font-black text-zinc-400">₹</span>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  className="w-full rounded-2xl border border-zinc-200 bg-zinc-50 py-4 pl-10 pr-4 text-2xl font-black text-zinc-900 focus:border-rose-500 focus:outline-none"
                  value={amount || ''}
                  onChange={e => setAmount(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="relative">
                <Tag className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={20} />
                <select
                  className="w-full appearance-none rounded-2xl border border-zinc-200 bg-zinc-50 py-3.5 pl-12 pr-4 text-base font-medium focus:border-rose-500 focus:outline-none"
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                >
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div className="relative">
                <FileText className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={20} />
                <input
                  type="text"
                  placeholder={t.noteDescription}
                  className="w-full rounded-2xl border border-zinc-200 bg-zinc-50 py-3.5 pl-12 pr-4 text-base font-medium focus:border-rose-500 focus:outline-none"
                  value={note}
                  onChange={e => setNote(e.target.value)}
                />
              </div>

              <div className="p-4 rounded-2xl bg-zinc-50 border border-zinc-100 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <History size={18} className="text-rose-500" />
                    <span className="text-sm font-bold text-zinc-700">Recurring Expense</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsRecurring(!isRecurring)}
                    className={cn(
                      "w-12 h-6 rounded-full transition-all relative",
                      isRecurring ? "bg-rose-500" : "bg-zinc-200"
                    )}
                  >
                    <div className={cn(
                      "absolute top-1 w-4 h-4 bg-white rounded-full transition-all",
                      isRecurring ? "left-7" : "left-1"
                    )} />
                  </button>
                </div>
                
                {isRecurring && (
                  <div className="grid grid-cols-3 gap-2 pt-2">
                    {(['weekly', 'monthly', 'yearly'] as const).map(f => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setFrequency(f)}
                        className={cn(
                          "py-2 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all",
                          frequency === f 
                            ? "bg-rose-50 border-rose-200 text-rose-600" 
                            : "bg-white border-zinc-100 text-zinc-400 hover:bg-zinc-100"
                        )}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-3 rounded-2xl bg-rose-600 py-4 text-lg font-black text-white shadow-xl shadow-rose-100 transition-transform active:scale-95"
            >
              <Minus size={24} />
              {t.saveExpense}
            </button>
          </form>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
            <input
              type="text"
              placeholder={t.searchExpenses}
              className="w-full rounded-2xl border border-zinc-200 bg-white py-3.5 pl-12 pr-4 text-sm focus:border-rose-500 focus:outline-none"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="space-y-2.5">
            {filteredHistory.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-3xl bg-white py-12 text-center shadow-sm">
                <History size={48} className="mb-3 text-zinc-200" />
                <p className="text-sm text-zinc-400">{t.noExpenseHistory}</p>
              </div>
            ) : (
              filteredHistory.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between rounded-2xl bg-white p-4 shadow-sm border border-zinc-50">
                  <div className="flex items-center gap-4">
                    <div className="rounded-xl bg-rose-50 p-2.5 text-rose-600">
                      <Minus size={18} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-zinc-900">{tx.category} - {tx.note || t.expense}</p>
                      <p className="text-[10px] font-medium text-zinc-400 mt-0.5">{new Date(tx.date).toLocaleDateString()} • {new Date(tx.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })}</p>
                    </div>
                  </div>
                  <p className="text-sm font-black text-rose-600">- ₹{Math.floor(tx.amount).toLocaleString()}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
      </div>
    </div>
  );
});
