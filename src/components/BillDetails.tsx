import React from 'react';
import { motion } from 'motion/react';
import { 
  ArrowLeft, 
  Share2, 
  MoreVertical, 
  Printer, 
  Check,
  ChevronRight,
  MessageSquare,
  Download
} from 'lucide-react';
import { Transaction, UserProfile } from '../types';
import { cn } from '../utils/cn';
import { formatDate, formatTime } from '../utils/date';

interface BillDetailsProps {
  transaction: Transaction;
  profile: UserProfile;
  onBack: () => void;
  onPrint: () => void;
  onShare: () => void;
  onDownload: () => void;
}

export const BillDetails: React.FC<BillDetailsProps> = ({
  transaction,
  profile,
  onBack,
  onPrint,
  onShare,
  onDownload
}) => {
  const isSale = transaction.type === 'sale';
  const subtotal = transaction.items?.reduce((sum, i) => sum + (i.price * i.quantity), 0) || transaction.amount;
  
  return (
    <motion.div 
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
      className="fixed inset-0 z-[100] bg-zinc-50 flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4 bg-white border-b border-zinc-100 shadow-sm sticky top-0 z-10">
        <button onClick={onBack} className="p-2 -ml-2 rounded-full text-zinc-900 hover:bg-zinc-100 transition-colors">
          <ArrowLeft size={24} />
        </button>
        <div className="flex items-center gap-2">
          <button 
            onClick={(e) => {
              e.stopPropagation();
              onDownload();
            }} 
            className="p-2 rounded-full text-emerald-600 hover:bg-emerald-50 transition-colors" 
            title="Download Invoice"
          >
            <Download size={22} />
          </button>
          <button 
            onClick={(e) => {
              e.stopPropagation();
              onShare();
            }} 
            className="p-2 rounded-full text-zinc-600 hover:bg-zinc-100 transition-colors" 
            title="Share via WhatsApp"
          >
            <Share2 size={22} />
          </button>
          <button className="p-2 rounded-full text-zinc-600 hover:bg-zinc-100 transition-colors">
            <MoreVertical size={22} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-32">
        <div className="max-w-md mx-auto space-y-4 pt-4">
          {/* Main Card */}
          <div className="bg-white rounded-[32px] p-8 shadow-sm border border-zinc-100 flex flex-col items-center text-center">
            <div className="bg-emerald-50 text-emerald-600 px-6 py-1.5 rounded-full text-sm font-bold mb-6">
              Bill
            </div>
            
            {transaction.paymentMethod === 'online' && (
              <div className="mb-4 flex flex-col items-center gap-1">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center border border-indigo-100">
                  <img 
                    src="https://upload.wikimedia.org/wikipedia/commons/e/e1/UPI-Logo-vector.svg" 
                    alt="UPI" 
                    className="w-6 h-6 object-contain"
                  />
                </div>
                <span className="text-[10px] font-black text-indigo-600 uppercase tracking-tighter">UPI</span>
              </div>
            )}

            <h2 className="text-4xl font-black text-zinc-900 mb-2">
              ₹ {transaction.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </h2>
            
            <p className="text-sm font-bold text-zinc-500 mb-1">
              {formatDate(transaction.date)} | {formatTime(transaction.date)}
            </p>
            <p className="text-xs font-medium text-zinc-400">
              Source of transaction: {transaction.source === 'device' ? 'DEVICE' : profile.shopName.toUpperCase()}
            </p>
          </div>

          {/* Customer Card */}
          {transaction.customerName && (
            <div className="bg-white rounded-3xl p-5 shadow-sm border border-zinc-100 flex items-center justify-between group active:scale-[0.98] transition-all">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 font-black text-lg border border-blue-100">
                  {transaction.customerName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-black text-zinc-900">{transaction.customerName}</h3>
                  <p className="text-sm font-bold text-zinc-400">{transaction.customerMobile || 'No Mobile'}</p>
                </div>
              </div>
              <ChevronRight size={20} className="text-zinc-300 group-hover:text-zinc-500 transition-colors" />
            </div>
          )}

          {/* WhatsApp Status */}
          <div className="bg-emerald-50/50 rounded-2xl p-3 flex items-center gap-3 border border-emerald-100/50">
            <div className="bg-emerald-500 rounded-full p-1">
              <MessageSquare size={12} className="text-white fill-white" />
            </div>
            <p className="text-[11px] font-bold text-zinc-600">
              This bill is sent to customer by whatsapp
            </p>
          </div>

          {/* Bill Details (Ticket Style) */}
          <div className="relative">
            {/* Perforated Circles */}
            <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-4 h-4 bg-[#f8fafc] rounded-full z-10" />
            <div className="absolute -right-2 top-1/2 -translate-y-1/2 w-4 h-4 bg-[#f8fafc] rounded-full z-10" />
            
            <div className="bg-white rounded-3xl shadow-sm border border-zinc-100 overflow-hidden">
              <div className="p-6 space-y-6">
                <h3 className="text-lg font-black text-zinc-900">Bill details</h3>
                
                <div className="space-y-4">
                  <div className="flex justify-between text-[10px] font-black text-zinc-400 uppercase tracking-widest border-b border-dashed border-zinc-100 pb-2">
                    <span>Item (SKU)<br/>Qty. × Rate</span>
                    <span className="text-right">Amount</span>
                  </div>

                  {transaction.items?.map((item, idx) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-black text-zinc-900">{item.name}</p>
                          <p className="text-[10px] font-bold text-zinc-400 uppercase">SKU ID: {idx}</p>
                        </div>
                        <p className="font-black text-zinc-900">₹ {Math.floor(item.price * item.quantity).toLocaleString()}</p>
                      </div>
                      <p className="text-xs font-bold text-zinc-500">
                        {item.quantity.toFixed(1)} × ₹ {item.price.toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="space-y-3 pt-4 border-t border-dashed border-zinc-100">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-bold text-zinc-500">Total items</span>
                    <span className="text-sm font-black text-zinc-900">{transaction.items?.length || 0} items</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-bold text-zinc-500">Subtotal</span>
                    <span className="text-sm font-black text-zinc-900">₹ {subtotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between items-center pt-2">
                    <span className="text-lg font-black text-zinc-900">Bill total</span>
                    <span className="text-lg font-black text-zinc-900">₹ {transaction.amount.toLocaleString()}</span>
                  </div>
                </div>
              </div>
              
              {/* Scalloped edge at bottom */}
              <div className="h-4 w-full bg-white flex overflow-hidden">
                {Array.from({ length: 20 }).map((_, i) => (
                  <div key={i} className="w-8 h-8 rounded-full bg-[#f8fafc] -mb-4 shrink-0" />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="p-6 bg-white border-t border-zinc-100 grid grid-cols-2 gap-4 sticky bottom-0 z-10">
        <button
          onClick={onPrint}
          className="flex items-center justify-center gap-3 py-4 rounded-2xl bg-[#bae6fd] text-[#0369a1] font-black shadow-lg shadow-blue-100 active:scale-95 transition-all"
        >
          <Printer size={20} />
          Print
        </button>
        <button
          onClick={onBack}
          className="flex items-center justify-center gap-3 py-4 rounded-2xl bg-emerald-500 text-white font-black shadow-lg shadow-emerald-100 active:scale-95 transition-all"
        >
          Done
        </button>
      </div>
    </motion.div>
  );
};
