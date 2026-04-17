import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Plus, 
  Minus, 
  Trash2, 
  Camera, 
  User, 
  Wallet, 
  FileText, 
  Banknote, 
  CreditCard, 
  History,
  MoreVertical,
  Download,
  Printer,
  X,
  AlertCircle,
  ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Product, Transaction, Language, UserProfile, TransactionItem, PaymentMethod, Customer } from '../types';
import { translations } from '../translations';
import { cn } from '../utils/cn';
import { BarcodeScanner } from './BarcodeScanner';
import { BillDetails } from './BillDetails';

const WhatsAppIcon = ({ size = 20, className = "" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cn("text-emerald-500", className)}>
    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 1 1-7.6-11.7 8.38 8.38 0 0 1 3.8.9L21 3l-1.5 5.5Z" />
  </svg>
);

interface SalesProps {
  products: Product[];
  customers: Customer[];
  onAddSale: (sale: Omit<Transaction, 'id' | 'date' | 'userId'>) => Promise<void>;
  onDownloadInvoice: (tx: Transaction) => void;
  onShareInvoice: (tx: Transaction) => void;
  onPrintInvoice: (tx: Transaction) => void;
  onProductNotFound?: (code: string) => void;
  salesHistory: Transaction[];
  language: Language;
  userProfile: UserProfile | null;
  connectedDevice?: any;
  connectedPrinter?: any;
  initialTab?: 'new' | 'history';
  onBack?: () => void;
}

export const Sales = React.memo(({ 
  products, 
  customers = [],
  onAddSale, 
  onDownloadInvoice, 
  onShareInvoice,
  onPrintInvoice,
  onProductNotFound,
  salesHistory, 
  language,
  userProfile,
  connectedDevice,
  connectedPrinter,
  initialTab = 'new',
  onBack
}: SalesProps) => {
  const [customerName, setCustomerName] = useState('');
  const [customerMobile, setCustomerMobile] = useState('');
  const [customerIdSearch, setCustomerIdSearch] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [activeTab, setActiveTab] = useState<'new' | 'history'>(initialTab);
  const [selectedItems, setSelectedItems] = useState<TransactionItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [discount, setDiscount] = useState<string>('');
  const [gstEnabled, setGstEnabled] = useState(false);
  const [gstPercentage, setGstPercentage] = useState<string>('18');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [scannedNotFoundCode, setScannedNotFoundCode] = useState<string | null>(null);
  const [stockLimitMessage, setStockLimitMessage] = useState<string | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [pendingSale, setPendingSale] = useState<Transaction | null>(null);

  const t = translations[language];

  const filteredProducts = useMemo(() => {
    if (!searchTerm) return [];
    const term = searchTerm.toLowerCase();
    return products.filter(p => 
      p.name.toLowerCase().includes(term) ||
      p.barcode?.toLowerCase().includes(term) ||
      p.sku?.toLowerCase().includes(term)
    );
  }, [products, searchTerm]);

  const filteredHistory = useMemo(() => {
    if (!searchTerm) return salesHistory;
    const term = searchTerm.toLowerCase();
    return salesHistory.filter(tx => 
      tx.id.toLowerCase().includes(term) ||
      tx.customerName?.toLowerCase().includes(term) ||
      tx.customerMobile?.includes(term) ||
      tx.note?.toLowerCase().includes(term)
    );
  }, [salesHistory, searchTerm]);

  const filteredCustomers = useMemo(() => {
    if (!customerIdSearch) return [];
    const term = customerIdSearch.toLowerCase();
    return customers.filter(c => 
      c.numericId?.toString().includes(term) ||
      c.mobile.includes(term) ||
      c.name.toLowerCase().includes(term)
    ).slice(0, 5);
  }, [customers, customerIdSearch]);

  const selectCustomer = (customer: Customer) => {
    setCustomerName(customer.name);
    setCustomerMobile(customer.mobile);
    setSelectedCustomerId(customer.id);
    setCustomerIdSearch(customer.numericId?.toString() || customer.mobile);
    setShowSuggestions(false);
  };

  const addItem = (product: Product) => {
    setSelectedItems(prev => {
      const existing = prev.find(item => item.productId === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          setStockLimitMessage(`Stock limit crossed for ${product.name}`);
          setTimeout(() => setStockLimitMessage(null), 3000);
          return prev;
        }
        return prev.map(item => 
          item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, {
        productId: product.id,
        name: product.name,
        quantity: 1,
        price: product.price,
        unit: product.unit || 'unit',
        costPrice: product.costPrice
      }];
    });
    setSearchTerm('');
  };

  const removeItem = (productId: string) => {
    setSelectedItems(selectedItems.filter(item => item.productId !== productId));
  };

  const updateQuantity = (productId: string, delta: number) => {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    setSelectedItems(selectedItems.map(item => {
      if (item.productId === productId) {
        const newQty = item.quantity + delta;
        if (newQty > product.stock) {
          setStockLimitMessage(`Stock limit crossed for ${product.name}`);
          setTimeout(() => setStockLimitMessage(null), 3000);
          return item;
        }
        return { ...item, quantity: Math.max(1, newQty) };
      }
      return item;
    }));
  };

  const subtotal = selectedItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const gstPercent = gstEnabled ? (parseFloat(gstPercentage) || 0) : 0;
  const gstAmount = Math.round((subtotal * gstPercent) / 100);
  const totalWithGst = subtotal + gstAmount;
  const discountAmount = Math.round(parseFloat(discount) || 0);
  const total = Math.round(Math.max(0, totalWithGst - discountAmount));
  const discountPercentage = totalWithGst > 0 ? ((discountAmount / totalWithGst) * 100).toFixed(1) : '0';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedItems.length === 0 || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onAddSale({
        type: 'sale',
        amount: total,
        customerName,
        customerMobile,
        customerId: selectedCustomerId || undefined,
        note,
        items: selectedItems,
        discount: discountAmount,
        gstPercentage: gstEnabled ? gstPercent : undefined,
        gstAmount: gstEnabled ? gstAmount : undefined,
        paymentMethod,
        status: paymentMethod === 'credit' ? 'pending' : 'completed'
      });
      setSelectedItems([]);
      setCustomerName('');
      setCustomerMobile('');
      setCustomerIdSearch('');
      setSelectedCustomerId(null);
      setNote('');
      setDiscount('');
      setGstEnabled(false);
      setPaymentMethod('cash');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#f0fdf4]">
      {/* Header */}
      <div className="px-6 pt-4 pb-3">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-3">
            <button onClick={onBack} className="p-1 text-zinc-600">
              <Plus size={20} className="rotate-45" />
            </button>
            <div>
              <h1 className="text-xl font-black text-zinc-900 leading-tight">Sales Module</h1>
              <p className="text-[10px] font-medium text-zinc-500">Track your daily revenue</p>
            </div>
          </div>
          <div className="flex rounded-full bg-zinc-100 p-1">
            <button
              onClick={() => setActiveTab('new')}
              className={cn(
                "rounded-full px-4 py-1 text-[10px] font-bold transition-all",
                activeTab === 'new' ? "bg-white text-emerald-600 shadow-sm" : "text-zinc-500"
              )}
            >
              New Sale
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={cn(
                "rounded-full px-4 py-1 text-[10px] font-bold transition-all",
                activeTab === 'history' ? "bg-white text-emerald-600 shadow-sm" : "text-zinc-500"
              )}
            >
              History
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="flex gap-2 mt-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
            <input
              type="text"
              placeholder={activeTab === 'new' ? "Search products..." : "Search sales history..."}
              className="w-full rounded-xl border-none bg-white py-3 pl-11 pr-4 text-xs shadow-sm focus:ring-2 focus:ring-emerald-500 outline-none"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <AnimatePresence>
              {activeTab === 'new' && searchTerm && filteredProducts.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute left-0 right-0 top-full z-50 mt-2 max-h-64 overflow-auto rounded-xl bg-white p-2 shadow-2xl"
                >
                  {filteredProducts.map(product => (
                    <button
                      key={product.id}
                      onClick={() => addItem(product)}
                      className="flex w-full items-center justify-between rounded-lg p-2.5 text-left hover:bg-zinc-50"
                    >
                      <div>
                        <p className="text-xs font-bold text-zinc-900">{product.name}</p>
                        <p className="text-[10px] text-zinc-500">Rs. {product.price}</p>
                      </div>
                      <Plus size={16} className="text-emerald-600" />
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          {activeTab === 'new' && (
            <button 
              onClick={() => setIsScannerOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#dcfce7] text-emerald-600 shadow-sm"
            >
              <Camera size={20} />
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 bg-white rounded-t-[32px] mt-1 px-5 pt-6 pb-32 overflow-y-auto shadow-[0_-8px_30px_rgb(0,0,0,0.04)]">
        <div className="max-w-lg mx-auto space-y-6">
          {activeTab === 'new' ? (
            <>
              {/* Selected Items */}
              <div className="space-y-3">
                <h3 className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-400">Selected Items</h3>
                {selectedItems.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 rounded-2xl border-2 border-dashed border-emerald-50 bg-emerald-50/30">
                    <Plus size={24} className="text-emerald-200 mb-1" />
                    <p className="text-[10px] font-medium text-zinc-400">Add products to start billing</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {selectedItems.map(item => (
                      <div key={item.productId} className="flex items-center justify-between p-3 rounded-xl bg-zinc-50 border border-zinc-100">
                        <div className="flex-1">
                          <p className="text-xs font-bold text-zinc-900">{item.name}</p>
                          <p className="text-[10px] text-zinc-500 font-medium">Rs. {item.price} / {item.unit}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="flex items-center bg-white rounded-lg p-1 shadow-sm">
                            <button onClick={() => updateQuantity(item.productId, -1)} className="p-1 text-zinc-400 hover:text-rose-500"><Minus size={12} /></button>
                            <span className="w-6 text-center text-xs font-black">{item.quantity}</span>
                            <button onClick={() => updateQuantity(item.productId, 1)} className="p-1 text-zinc-400 hover:text-emerald-600"><Plus size={12} /></button>
                          </div>
                          <button onClick={() => removeItem(item.productId)} className="text-zinc-300 hover:text-rose-500"><Trash2 size={16} /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Customer Form */}
              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                    <input
                      type="text"
                      placeholder="Search Customer by ID / Mobile"
                      className="w-full rounded-xl border border-zinc-100 bg-white py-3 pl-11 pr-4 text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
                      value={customerIdSearch}
                      onChange={e => {
                        setCustomerIdSearch(e.target.value);
                        setShowSuggestions(true);
                        if (!e.target.value) {
                          setCustomerName('');
                          setCustomerMobile('');
                          setSelectedCustomerId(null);
                        }
                      }}
                      onFocus={() => setShowSuggestions(true)}
                    />
                    <AnimatePresence>
                      {showSuggestions && customerIdSearch && filteredCustomers.length > 0 && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          className="absolute left-0 right-0 top-full z-[60] mt-1 overflow-hidden rounded-xl bg-white p-1 shadow-2xl border border-zinc-100"
                        >
                          {filteredCustomers.map(c => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => selectCustomer(c)}
                              className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left hover:bg-zinc-50"
                            >
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className="text-xs font-bold text-zinc-900">{c.name}</p>
                                  {c.numericId && <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1 rounded">#{c.numericId}</span>}
                                </div>
                                <p className="text-[10px] text-zinc-400">{c.mobile}</p>
                              </div>
                              <ChevronRight size={14} className="text-zinc-300" />
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                    <input
                      type="text"
                      placeholder="Customer Name"
                      className="w-full rounded-xl border border-zinc-100 bg-zinc-50 py-3 pl-11 pr-4 text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
                      value={customerName}
                      onChange={e => setCustomerName(e.target.value)}
                    />
                  </div>
                  <div className="relative">
                    <Wallet className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                    <input
                      type="tel"
                      placeholder="Customer Mobile"
                      className="w-full rounded-xl border border-zinc-100 bg-zinc-50 py-3 pl-11 pr-4 text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
                      value={customerMobile}
                      onChange={e => setCustomerMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    />
                  </div>
                  <div className="relative">
                    <FileText className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                    <input
                      type="text"
                      placeholder="Note / Description"
                      className="w-full rounded-xl border border-zinc-100 bg-white py-3 pl-11 pr-4 text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
                      value={note}
                      onChange={e => setNote(e.target.value)}
                    />
                  </div>
                </div>

                {/* Summary Card */}
                <div className="rounded-2xl bg-zinc-50 p-4 space-y-3 border border-zinc-100">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-zinc-500">Subtotal</span>
                    <span className="text-xs font-black text-zinc-900">Rs. {subtotal.toLocaleString()}</span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500"
                        checked={gstEnabled}
                        onChange={(e) => setGstEnabled(e.target.checked)}
                      />
                      <span className="text-xs font-bold text-zinc-500">Add GST</span>
                    </label>
                    {gstEnabled && (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          className="w-12 rounded-lg border border-zinc-200 bg-white py-1 px-2 text-right text-xs font-bold outline-none"
                          value={gstPercentage || ''}
                          onChange={e => setGstPercentage(e.target.value)}
                        />
                        <span className="text-[10px] font-bold text-zinc-400">%</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-500">Discount (Rs.)</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] font-black text-emerald-600">({discountPercentage}%)</span>
                      <input
                        type="number"
                        placeholder="0"
                        className="w-20 rounded-lg border border-zinc-200 bg-white py-1 px-2 text-right text-xs font-bold outline-none"
                        value={discount || ''}
                        onChange={e => setDiscount(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="h-px bg-zinc-200/50 my-1" />
                  
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-black text-zinc-900">Total</span>
                    <span className="text-xl font-black text-emerald-600">Rs. {total.toLocaleString()}</span>
                  </div>
                </div>

                {/* Payment Method */}
                <div className="space-y-2">
                  <h3 className="text-[9px] font-black uppercase tracking-[0.2em] text-zinc-400">Payment Method</h3>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'cash', icon: Banknote, label: 'Cash' },
                      { id: 'online', icon: Wallet, label: 'Online' },
                      { id: 'credit', icon: CreditCard, label: 'Credit' }
                    ].map((method) => (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => setPaymentMethod(method.id as PaymentMethod)}
                        className={cn(
                          "flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 py-3 transition-all",
                          paymentMethod === method.id 
                            ? "border-emerald-500 bg-emerald-50 text-emerald-600" 
                            : "border-zinc-100 bg-white text-zinc-400"
                        )}
                      >
                        <method.icon size={20} />
                        <span className="text-[9px] font-bold uppercase">{method.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={selectedItems.length === 0 || isSubmitting}
                  className="w-full rounded-xl bg-emerald-600 py-4 text-base font-black text-white shadow-xl shadow-emerald-100 hover:bg-emerald-700 transition-all active:scale-[0.98] disabled:opacity-50 mt-2"
                >
                  {isSubmitting ? "Processing..." : "Confirm Sale"}
                </button>
              </form>
            </>
          ) : (
            <div className="space-y-3">
              {filteredHistory.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <History size={40} className="text-zinc-200 mb-2" />
                  <p className="text-xs text-zinc-400">No sales history found</p>
                </div>
              ) : (
                filteredHistory.map(tx => (
                  <div key={tx.id} className="flex items-center justify-between p-3 rounded-xl bg-zinc-50 border border-zinc-100">
                    <div>
                      <p className="text-xs font-bold text-zinc-900">{tx.customerName || 'Walk-in Customer'}</p>
                      <p className="text-[9px] text-zinc-400">{new Date(tx.date).toLocaleDateString()} • {tx.paymentMethod.toUpperCase()}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-black text-emerald-600">Rs. {tx.amount.toLocaleString()}</p>
                      <div className="relative">
                        <button 
                          onClick={() => setActiveMenu(activeMenu === tx.id ? null : tx.id)}
                          className="p-1.5 text-zinc-400 hover:text-zinc-600"
                        >
                          <MoreVertical size={16} />
                        </button>
                        <AnimatePresence>
                          {activeMenu === tx.id && (
                            <motion.div
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.95 }}
                              className="absolute right-0 mt-2 w-40 rounded-xl bg-white p-1.5 shadow-2xl z-50 border border-zinc-100"
                            >
                              <button
                                onClick={() => {
                                  setPendingSale(tx);
                                  setIsPreviewOpen(true);
                                  setActiveMenu(null);
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-[10px] font-bold text-zinc-600 hover:bg-zinc-50"
                              >
                                <FileText size={14} />
                                View Bill
                              </button>
                              <button
                                onClick={() => {
                                  onDownloadInvoice(tx);
                                  setActiveMenu(null);
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-[10px] font-bold text-zinc-600 hover:bg-zinc-50"
                              >
                                <Download size={14} />
                                Download PDF
                              </button>
                              <button
                                onClick={() => {
                                  onShareInvoice(tx);
                                  setActiveMenu(null);
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-[10px] font-bold text-zinc-600 hover:bg-zinc-50"
                              >
                                <WhatsAppIcon size={14} />
                                Share
                              </button>
                              <button
                                onClick={() => {
                                  onPrintInvoice(tx);
                                  setActiveMenu(null);
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-[10px] font-bold text-zinc-600 hover:bg-zinc-50"
                              >
                                <Printer size={14} />
                                Print
                              </button>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {isScannerOpen && (
          <BarcodeScanner
            language={language}
            onScan={(code) => {
              const product = products.find(p => p.barcode === code || p.sku === code);
              if (product) {
                addItem(product);
                setIsScannerOpen(false);
              } else {
                setScannedNotFoundCode(code);
                setIsScannerOpen(false);
              }
            }}
            onClose={() => setIsScannerOpen(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {scannedNotFoundCode && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-6 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full max-w-sm rounded-[32px] bg-white p-8 shadow-2xl"
            >
              <div className="text-center space-y-6">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-rose-50 text-rose-500">
                  <AlertCircle size={40} />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-black text-zinc-900">Product Not Found</h3>
                  <p className="text-sm font-medium text-zinc-500">Barcode: {scannedNotFoundCode}</p>
                </div>
                <div className="grid gap-3">
                  <button
                    onClick={() => {
                      onProductNotFound?.(scannedNotFoundCode);
                      setScannedNotFoundCode(null);
                    }}
                    className="w-full rounded-2xl bg-emerald-600 py-4 font-black text-white shadow-xl shadow-emerald-100"
                  >
                    Add to Inventory
                  </button>
                  <button onClick={() => setScannedNotFoundCode(null)} className="w-full rounded-2xl bg-zinc-100 py-4 font-bold text-zinc-500">
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isPreviewOpen && pendingSale && userProfile && (
          <BillDetails 
            transaction={pendingSale} 
            profile={userProfile} 
            onBack={() => setIsPreviewOpen(false)}
            onPrint={() => onPrintInvoice(pendingSale)}
            onShare={() => onShareInvoice(pendingSale)}
          />
        )}
      </AnimatePresence>

      {/* Stock Limit Message */}
      <AnimatePresence>
        {stockLimitMessage && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[100] bg-rose-600 text-white px-4 py-2 rounded-xl shadow-xl text-xs font-bold"
          >
            {stockLimitMessage}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});
