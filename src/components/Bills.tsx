import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  Filter, 
  ChevronRight, 
  TrendingUp, 
  TrendingDown, 
  FileText, 
  Wallet,
  Calendar,
  Download,
  Share2,
  Printer,
  ArrowLeft,
  List,
  RefreshCcw,
  Flag,
  Smartphone,
  ChevronDown
} from 'lucide-react';
import { Transaction, Language, UserProfile } from '../types';
import { translations } from '../translations';
import { cn } from '../utils/cn';
import { formatDate, formatTime } from '../utils/date';
import { BillDetails } from './BillDetails';

interface BillsProps {
  language: Language;
  transactions: Transaction[];
  userProfile: UserProfile;
  onDownloadInvoice: (tx: Transaction) => void;
  onShareInvoice: (tx: Transaction) => void;
  onPrintInvoice: (tx: Transaction) => void;
  initialCategory?: string;
  onBack?: () => void;
}

export const Bills: React.FC<BillsProps> = ({
  language,
  transactions,
  userProfile,
  onDownloadInvoice,
  onShareInvoice,
  onPrintInvoice,
  initialCategory = 'all',
  onBack
}) => {
  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBill, setSelectedBill] = useState<Transaction | null>(null);
  const [sourceFilter, setSourceFilter] = useState<'all' | 'app' | 'device'>('all');
  const [showFilterMenu, setShowFilterMenu] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const t = translations[language];

  const filteredBills = useMemo(() => {
    return transactions
      .filter(tx => {
        if (activeCategory === 'all') return true;
        if (activeCategory === 'sales') return tx.type === 'sale';
        if (activeCategory === 'expenses') return tx.type === 'expense';
        if (activeCategory === 'bills') return tx.type === 'sale'; // Assuming Bills are sales for now
        if (activeCategory === 'flagged') return tx.status === 'pending';
        if (activeCategory === 'cash') return tx.paymentMethod === 'cash';
        return true;
      })
      .filter(tx => {
        if (sourceFilter === 'all') return true;
        return tx.source === sourceFilter;
      })
      .filter(tx => {
        if (startDate) {
          if (new Date(tx.date) < new Date(startDate)) return false;
        }
        if (endDate) {
          const end = new Date(endDate);
          end.setHours(23, 59, 59, 999);
          if (new Date(tx.date) > end) return false;
        }
        return true;
      })
      .filter(tx => {
        const searchLower = searchQuery.toLowerCase();
        return (
          tx.note?.toLowerCase().includes(searchLower) ||
          tx.customerName?.toLowerCase().includes(searchLower) ||
          tx.category?.toLowerCase().includes(searchLower) ||
          tx.amount.toString().includes(searchLower)
        );
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions, activeCategory, searchQuery, sourceFilter]);

  const counts = useMemo(() => {
    return {
      all: transactions.length,
      flagged: transactions.filter(tx => tx.status === 'pending').length,
      sales: transactions.filter(tx => tx.type === 'sale').length,
      expenses: transactions.filter(tx => tx.type === 'expense').length,
      bills: transactions.filter(tx => tx.type === 'sale').length, // Placeholder logic
      cash: transactions.filter(tx => tx.paymentMethod === 'cash').length
    };
  }, [transactions]);

  return (
    <div className={cn(
      "min-h-screen bg-gradient-to-b from-emerald-100/80 via-white to-white pb-24",
      onBack && "fixed inset-0 z-[60] overflow-y-auto"
    )}>
      {/* Header with Light Green Gradient */}
      <div className="pt-6 pb-4 px-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            {onBack && (
              <button 
                onClick={onBack}
                className="p-1.5 rounded-full text-zinc-700 hover:bg-zinc-100 transition-colors"
              >
                <ArrowLeft size={22} strokeWidth={1.5} />
              </button>
            )}
            <h1 className="text-xl font-black tracking-tight text-zinc-900">
              Bills
            </h1>
          </div>
          <div className="w-6" /> {/* Spacer to balance back button if needed */}
        </div>

        {/* Date Range & Filter */}
        <div className="flex flex-col gap-3 mb-4 mt-2">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={14} />
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl bg-white py-2 pl-9 pr-2 text-xs font-bold text-zinc-900 shadow-sm border border-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
            <div className="w-2 border-t border-zinc-300" />
            <div className="relative flex-1">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={14} />
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-xl bg-white py-2 pl-9 pr-2 text-xs font-bold text-zinc-900 shadow-sm border border-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
              <input
                type="text"
                placeholder="Search transaction"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-2xl bg-white py-2.5 pl-11 pr-4 text-sm font-medium text-zinc-900 shadow-sm border border-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
            <div className="relative">
            <button 
              onClick={() => setShowFilterMenu(!showFilterMenu)}
              className={cn(
                "p-2.5 rounded-xl border transition-all",
                sourceFilter !== 'all' ? "bg-blue-50 border-blue-200 text-blue-600" : "bg-white border-zinc-100 text-zinc-600"
              )}
            >
              <Filter size={20} strokeWidth={2} />
            </button>
            
            <AnimatePresence>
              {showFilterMenu && (
                <>
                  <div 
                    className="fixed inset-0 z-40" 
                    onClick={() => setShowFilterMenu(false)} 
                  />
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 10 }}
                    className="absolute right-0 mt-2 w-40 bg-white rounded-2xl shadow-xl border border-zinc-100 py-2 z-50"
                  >
                    {[
                      { id: 'all', label: 'All Sources' },
                      { id: 'app', label: 'App' },
                      { id: 'device', label: 'Device' }
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => {
                          setSourceFilter(opt.id as any);
                          setShowFilterMenu(false);
                        }}
                        className={cn(
                          "w-full px-4 py-2 text-left text-sm font-bold transition-colors",
                          sourceFilter === opt.id ? "text-emerald-600 bg-emerald-50" : "text-zinc-600 hover:bg-zinc-50"
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

        {/* Pull to refresh */}
        <div className="flex flex-col items-center justify-center gap-1 mb-4">
          <ChevronDown size={14} className="text-zinc-400" />
          <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Pull to refresh</span>
        </div>

        {/* Filter Chips */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
          {[
            { id: 'all', label: 'All', count: counts.all },
            { id: 'flagged', label: 'Flagged', count: counts.flagged },
            { id: 'sales', label: 'Sales', count: counts.sales },
            { id: 'expenses', label: 'Expenses', count: counts.expenses },
            { id: 'bills', label: 'Bills', count: counts.bills },
            { id: 'cash', label: 'Cash', count: counts.cash }
          ].map((chip) => (
            <button
              key={chip.id}
              onClick={() => setActiveCategory(chip.id)}
              className={cn(
                "flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all border",
                activeCategory === chip.id 
                  ? "bg-emerald-50 text-emerald-700 border-emerald-500" 
                  : "bg-zinc-100 text-zinc-500 border-transparent"
              )}
            >
              {chip.label}
              <span className={cn(
                "flex h-5 w-5 items-center justify-center rounded-full text-[10px] text-white",
                activeCategory === chip.id ? "bg-emerald-500" : "bg-zinc-400"
              )}>
                {chip.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Bills List */}
      <div className="px-4 space-y-3 mt-2">
        {filteredBills.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <div className="mb-4 rounded-full bg-zinc-100 p-4 text-zinc-400">
              <FileText size={32} />
            </div>
            <p className="text-sm font-medium text-zinc-500">{t.noTransactionsToday}</p>
          </div>
        ) : (
          filteredBills.map((bill, idx) => (
            <motion.div
              layout
              key={`${bill.id}-${idx}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={() => {
                console.log("Bill clicked:", bill.id);
                setSelectedBill(bill);
              }}
              className={cn(
                "w-full bg-white rounded-2xl shadow-sm border overflow-hidden text-left transition-all active:scale-[0.98] cursor-pointer",
                bill.status === 'pending' ? "border-rose-300" : "border-zinc-100"
              )}
            >
              <div className="p-4 flex items-center gap-4">
                {/* Payment Method Icon */}
                <div className="flex flex-col items-center gap-1">
                  <div className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center overflow-hidden border",
                    bill.paymentMethod === 'online' ? "bg-emerald-50 border-emerald-100" : 
                    bill.paymentMethod === 'cash' ? "bg-zinc-50 border-zinc-100" : "bg-rose-50 border-rose-100"
                  )}>
                    {bill.paymentMethod === 'online' ? (
                      <img 
                        src="https://upload.wikimedia.org/wikipedia/commons/e/e1/UPI-Logo-vector.svg" 
                        alt="UPI" 
                        className="w-6 h-6 object-contain"
                      />
                    ) : bill.paymentMethod === 'cash' ? (
                      <Wallet className="w-6 h-6 text-zinc-600" />
                    ) : (
                      <FileText className="w-6 h-6 text-rose-600" />
                    )}
                  </div>
                  <span className={cn(
                    "text-[8px] font-black tracking-tighter uppercase",
                    bill.paymentMethod === 'online' ? "text-emerald-600" : 
                    bill.paymentMethod === 'cash' ? "text-zinc-600" : "text-rose-600"
                  )}>
                    {bill.paymentMethod || 'CASH'}
                  </span>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-zinc-900 truncate">
                      {bill.customerName || bill.note || (bill.type === 'sale' ? 'General Sale' : 'General Expense')}
                    </h3>
                    <p className="text-sm font-black text-zinc-900">
                      ₹ {bill.amount.toLocaleString()}
                    </p>
                  </div>
                  
                  <div className="flex items-center justify-between mt-1">
                    <div className="flex items-center gap-2">
                      <span className={cn(
                        "px-3 py-0.5 rounded-full text-[10px] font-bold",
                        bill.type === 'sale' ? "bg-emerald-50 text-emerald-600" : "bg-zinc-100 text-zinc-600"
                      )}>
                        {bill.type === 'sale' ? 'Sales' : 'Bill'}
                      </span>
                      {bill.source === 'device' && (
                        <span className="px-2 py-0.5 rounded-full text-[8px] font-black bg-blue-50 text-blue-600 uppercase">
                          Device
                        </span>
                      )}
                      {bill.status === 'pending' && (
                        <Flag size={14} className="text-rose-500" fill="currentColor" />
                      )}
                    </div>
                    <p className="text-[10px] font-medium text-zinc-400">
                      {formatDate(bill.date)} | {formatTime(bill.date)}
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* Bill View Modal - Moved outside for stacking context */}
      <AnimatePresence>
        {selectedBill && (
          <BillDetails 
            transaction={selectedBill} 
            profile={userProfile} 
            onBack={() => {
              console.log("Closing Bill View");
              setSelectedBill(null);
            }}
            onPrint={() => {
              if (onPrintInvoice) onPrintInvoice(selectedBill);
            }}
            onShare={() => {
              if (onShareInvoice) onShareInvoice(selectedBill);
            }}
            onDownload={() => {
              console.log("Download clicked for bill:", selectedBill.id);
              if (onDownloadInvoice) onDownloadInvoice(selectedBill);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
};
