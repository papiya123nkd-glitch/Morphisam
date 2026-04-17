import React, { useState, useMemo, useRef } from 'react';
import { Search, Users, Phone, CreditCard, Banknote, Wallet, QrCode, X, History, ChevronRight, MessageCircle, Filter, ShoppingCart, UserPlus, Contact, ArrowLeft, Plus, AlertCircle, MoreVertical, Edit2, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Customer, Language, Transaction, PaymentMethod } from '../types';
import { translations } from '../translations';
import { cn } from '../utils/cn';
import { formatDate, formatTime } from '../utils/date';

interface CustomersProps {
  customers: Customer[];
  transactions: Transaction[];
  totalPendingCredit: number;
  onCollectCredit: (customerMobile: string, amount: number, method: 'cash' | 'online') => void;
  onReturnItem: (transactionId: string, itemIndex: number) => void;
  onReturnSale: (transactionId: string) => void;
  onAddCustomer: (customer: Partial<Customer>) => void;
  onAddSale?: (data: any) => void;
  language: Language;
  upiId?: string;
  shopName?: string;
  onBack: () => void;
}

const MOCK_CONTACTS: { name: string, mobile: string }[] = [];

export const Customers = ({ customers, transactions, totalPendingCredit, onCollectCredit, onReturnItem, onReturnSale, onAddCustomer, onAddSale, language, upiId, shopName, onBack }: CustomersProps) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [collectingCredit, setCollectingCredit] = useState<{ customer: Customer, amount: number } | null>(null);
  const [activePartyTab, setActivePartyTab] = useState<'orders' | 'dues' | 'settlements'>('dues');
  const [isAddingDue, setIsAddingDue] = useState(false);
  const [dueAmount, setDueAmount] = useState('');
  const [dueNote, setDueNote] = useState('');
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [collectMethod, setCollectMethod] = useState<'cash' | 'online'>('cash');
  const [showQR, setShowQR] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [newCustomer, setNewCustomer] = useState<{ id?: string, name: string, mobile: string, creditLimit?: string }>({ name: '', mobile: '', creditLimit: '' });
  
  // Filtering states
  const [activeFilter, setActiveFilter] = useState<'all' | 'due' | 'customer' | 'vendor' | 'other'>('all');
  const [filterType, setFilterType] = useState<'all' | 'sale' | 'credit_collection'>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'cash' | 'online' | 'credit'>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // Contacts View State
  const [showContacts, setShowContacts] = useState(false);
  const [contactSearch, setContactSearch] = useState('');
  const [selectedContact, setSelectedContact] = useState<{ name: string, mobile: string } | null>(null);
  const [partyType, setPartyType] = useState<'customer' | 'vendor'>('customer');
  const [phoneContacts, setPhoneContacts] = useState<{ name: string, mobile: string }[]>([]);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'blocked' | 'unsupported'>('idle');
  const [contactQR, setContactQR] = useState<string | null>(null);
  const vcfInputRef = useRef<HTMLInputElement>(null);

  const handleSyncContacts = async () => {
    if (syncStatus === 'syncing') return;
    setSyncStatus('syncing');
    
    try {
      // @ts-ignore
      const isSupported = 'contacts' in navigator && 'select' in (navigator.contacts || {});
      
      if (!isSupported) {
        setSyncStatus('unsupported');
        return;
      }

      // Browser security blocks contact access inside an iframe (preview window).
      // We check this to provide helpful feedback instead of a silent failure.
      if (window.self !== window.top) {
        setSyncStatus('blocked');
        return;
      }

      const props = ['name', 'tel'];
      const opts = { multiple: true };
      // @ts-ignore
      const contacts = await navigator.contacts.select(props, opts);
      
      if (contacts && contacts.length > 0) {
        const formattedContacts = contacts.map((c: any) => ({
          name: c.name?.[0] || 'Unknown',
          mobile: c.tel?.[0]?.replace(/\s/g, '') || ''
        })).filter((c: any) => c.mobile);
        
        setPhoneContacts(prev => {
          const combined = [...prev, ...formattedContacts];
          // Remove duplicates by mobile
          return combined.filter((v, i, a) => a.findIndex(t => t.mobile === v.mobile) === i);
        });
        setSyncStatus('idle');
      } else {
        setSyncStatus('idle');
      }
    } catch (err) {
      setSyncStatus('idle');
    }
  };

  const handleVCFImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const contacts: { name: string, mobile: string }[] = [];
      const lines = content.split('\n');
      let currentName = '';
      
      lines.forEach(line => {
        const trimmed = line.trim();
        if (trimmed.startsWith('FN:')) {
          currentName = trimmed.substring(3).trim();
        } else if (trimmed.startsWith('TEL')) {
          const parts = trimmed.split(':');
          const mobile = parts[parts.length - 1].replace(/[^\d+]/g, '');
          if (mobile && currentName) {
            contacts.push({ name: currentName, mobile });
          }
        }
      });

      if (contacts.length > 0) {
        setPhoneContacts(prev => {
          const combined = [...prev, ...contacts];
          return combined.filter((v, i, a) => a.findIndex(t => t.mobile === v.mobile) === i);
        });
        setSyncStatus('idle');
      }
    };
    reader.readAsText(file);
  };

  const customerStats = useMemo(() => {
    if (!selectedCustomer) return { totalPurchase: 0, totalPaid: 0 };
    const customerTransactions = transactions.filter(tx => tx.customerMobile === selectedCustomer.mobile);
    
    const totalPurchase = customerTransactions
      .filter(tx => tx.type === 'sale')
      .reduce((sum, tx) => sum + tx.amount, 0);
      
    const totalPaid = customerTransactions
      .filter(tx => tx.status === 'collected' || tx.status === 'completed' || (tx.type === 'sale' && tx.paymentMethod !== 'credit'))
      .reduce((sum, tx) => sum + tx.amount, 0);

    return { totalPurchase, totalPaid };
  }, [selectedCustomer, transactions]);

  const t = translations[language];

  const filteredCustomers = useMemo(() => {
    return customers.filter(c => {
      const matchesSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase()) || c.mobile.includes(searchTerm);
      if (!matchesSearch) return false;

      if (activeFilter === 'due') return (c.creditAmount || 0) > 0;
      if (activeFilter === 'customer') return !c.type || c.type === 'customer';
      if (activeFilter === 'vendor') return c.type === 'vendor';

      return true;
    }).sort((a, b) => a.name.localeCompare(b.name));
  }, [customers, searchTerm, activeFilter]);

  const filteredContacts = useMemo(() => {
    // In the future Android app, phoneContacts will contain all real contacts
    // We only show real contacts now as requested
    const allContacts = [...phoneContacts];
    // Remove duplicates by mobile
    const uniqueContacts = allContacts.filter((v, i, a) => a.findIndex(t => t.mobile === v.mobile) === i);
    
    return uniqueContacts.filter(c => 
      c.name.toLowerCase().includes(contactSearch.toLowerCase()) ||
      c.mobile.includes(contactSearch)
    );
  }, [contactSearch, phoneContacts]);

  const counts = useMemo(() => {
    return {
      all: customers.length,
      due: customers.filter(c => (c.creditAmount || 0) > 0).length,
      customer: customers.filter(c => !c.type || c.type === 'customer').length,
      vendor: customers.filter(c => c.type === 'vendor').length
    };
  }, [customers]);

  const getAvatarColor = (name: string) => {
    const colors = [
      'bg-blue-50 text-blue-500',
      'bg-purple-50 text-purple-500',
      'bg-emerald-50 text-emerald-500',
    ];
    const index = name.charCodeAt(0) % colors.length;
    return colors[index];
  };

  const getCustomerTransactions = (mobile: string) => {
    let filtered = transactions.filter(tx => tx.customerMobile === mobile);
    
    // Filter based on activePartyTab
    if (activePartyTab === 'orders') {
      filtered = filtered.filter(tx => tx.type === 'sale');
    } else if (activePartyTab === 'dues') {
      filtered = filtered.filter(tx => tx.type === 'sale' && tx.paymentMethod === 'credit' && tx.status === 'pending');
    } else if (activePartyTab === 'settlements') {
      filtered = filtered.filter(tx => tx.type === 'credit_collection' || tx.status === 'collected');
    }

    if (filterType === 'sale') {
      filtered = filtered.filter(tx => tx.type === 'sale');
    } else if (filterType === 'credit_collection') {
      filtered = filtered.filter(tx => tx.status === 'collected');
    }

    if (paymentFilter !== 'all') {
      filtered = filtered.filter(tx => tx.paymentMethod === paymentFilter);
    }

    if (startDate) {
      filtered = filtered.filter(tx => new Date(tx.date) >= new Date(startDate));
    }
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      filtered = filtered.filter(tx => new Date(tx.date) <= end);
    }

    return filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  };

  const handleCollect = () => {
    if (!collectingCredit) return;
    if (collectMethod === 'online' && !showQR) {
      setShowQR(true);
      return;
    }
    onCollectCredit(collectingCredit.customer.mobile, collectingCredit.amount, collectMethod);
    setCollectingCredit(null);
    setCollectMethod('cash');
    setShowQR(false);
  };

  const handleAddDue = () => {
    if (!selectedCustomer || !dueAmount) return;
    onAddSale?.({
      amount: Number(dueAmount),
      customerName: selectedCustomer.name,
      customerMobile: selectedCustomer.mobile,
      note: dueNote || 'Manual Due Entry',
      items: [],
      discount: 0,
      paymentMethod: 'credit'
    });
    setIsAddingDue(false);
    setDueAmount('');
    setDueNote('');
  };

  const upiUrl = useMemo(() => {
    if (!collectingCredit || !upiId) return '';
    const name = encodeURIComponent(shopName || 'Shop');
    const id = encodeURIComponent(upiId);
    const amount = Math.floor(collectingCredit.amount).toString();
    return `upi://pay?pa=${id}&pn=${name}&am=${amount}&cu=INR`;
  }, [collectingCredit, upiId, shopName]);

  const qrUrl = useMemo(() => {
    if (!upiUrl) return '';
    return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(upiUrl)}`;
  }, [upiUrl]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomer.name || !newCustomer.mobile) return;
    onAddCustomer({
      ...newCustomer,
      type: partyType,
      creditLimit: newCustomer.creditLimit ? parseFloat(newCustomer.creditLimit) : null
    });
    setNewCustomer({ name: '', mobile: '', creditLimit: '' });
    setIsAddModalOpen(false);
    setShowContacts(false);
  };

  const handleBack = () => {
    if (showContacts) {
      setShowContacts(false);
      return;
    }
    onBack();
  };

  const handleSaveParty = () => {
    if (!selectedContact) return;
    onAddCustomer({
      name: selectedContact.name,
      mobile: selectedContact.mobile,
      type: partyType
    });
    setSelectedContact(null);
    setShowContacts(false);
  };

  const handleAddPartyClick = async () => {
    setNewCustomer({ name: '', mobile: '' });
    // Set party type based on current filter
    if (activeFilter === 'vendor') {
      setPartyType('vendor');
    } else {
      setPartyType('customer');
    }
    setShowContacts(true);
    // Try to sync contacts immediately when opening the view
    await handleSyncContacts();
  };

  if (showContacts) {
    return (
      <>
        <div className="min-h-screen bg-[#f8f9fe]">
          {/* Contacts Header & Search (Sticky) */}
          <div className="sticky top-0 z-30 bg-white px-4 pt-4 pb-4 border-b border-zinc-100/50 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-6">
                <button onClick={handleBack} className="p-1 text-zinc-900 active:scale-90 transition-transform">
                  <ArrowLeft size={24} />
                </button>
                <h1 className="text-xl font-bold text-zinc-900">Party</h1>
              </div>
              <button 
                onClick={handleSyncContacts}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold active:scale-95 transition-all",
                  syncStatus === 'syncing' ? "bg-zinc-100 text-zinc-400" : "bg-emerald-50 text-emerald-700"
                )}
              >
                <Contact size={16} />
                {syncStatus === 'syncing' ? 'Syncing...' : 'Sync Contacts'}
              </button>
            </div>

            {/* Search Bar */}
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={20} />
              <input
                type="text"
                placeholder="Search phone contacts"
                className="w-full rounded-2xl border border-zinc-200 bg-white py-4 pl-12 pr-4 text-sm outline-none focus:border-emerald-500 transition-all shadow-sm"
                value={contactSearch}
                onChange={(e) => setContactSearch(e.target.value)}
              />
            </div>

            {/* Add New Party Row (Sticky) */}
            <button 
              onClick={() => {
                setNewCustomer({ name: '', mobile: '' });
                setIsAddModalOpen(true);
              }}
              className="flex items-center justify-between w-full p-4 rounded-2xl border border-zinc-100 bg-zinc-50/50 active:scale-[0.98] transition-all"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <Plus size={24} strokeWidth={3} />
                </div>
                <span className="font-bold text-zinc-900">Add new party</span>
              </div>
              <ChevronRight size={20} className="text-zinc-400" />
            </button>
          </div>

        <div className="p-4 space-y-3 pb-32">
          {/* Contacts List */}
          {filteredContacts.length === 0 ? (
            <div className="py-20 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 mb-4">
                <Contact size={32} />
              </div>
              <p className="text-zinc-900 font-bold mb-2">No contacts synced yet</p>
              <p className="text-zinc-500 text-xs px-8 leading-relaxed">
                Click the <b>Sync Contacts</b> button at the top to import real contacts from your phone.
              </p>
            </div>
          ) : (
            filteredContacts.map((contact, index) => (
              <motion.div
                key={`${contact.mobile}-${index}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.005 }}
                onClick={() => setSelectedContact(contact)}
                className="flex items-center gap-4 p-4 rounded-2xl bg-white border border-zinc-100 shadow-sm active:scale-[0.98] transition-all cursor-pointer"
              >
                <div className={cn(
                  "flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-lg font-bold",
                  getAvatarColor(contact.name)
                )}>
                  {contact.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-base font-bold text-zinc-900 truncate">{contact.name}</h3>
                  <p className="text-xs text-zinc-400 font-medium">{contact.mobile}</p>
                </div>
                <ChevronRight size={20} className="text-zinc-300" />
              </motion.div>
            ))
          )}
        </div>
      </div>

      {/* Party Details Bottom Sheet */}
        <AnimatePresence>
          {selectedContact && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSelectedContact(null)}
                className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm"
              />
              <motion.div
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                className="fixed bottom-0 left-0 right-0 z-[101] bg-white rounded-t-[32px] p-6 shadow-2xl"
              >
                <div className="mb-6">
                  <h2 className="text-lg font-bold text-zinc-900 mb-4">Party details</h2>
                  <div className="space-y-4">
                    <div className="p-4 rounded-2xl bg-zinc-50 border border-zinc-100">
                      <p className="text-sm font-bold text-zinc-900">{selectedContact.name}</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-zinc-50 border border-zinc-100">
                      <p className="text-sm font-bold text-zinc-900">{selectedContact.mobile}</p>
                    </div>
                  </div>
                </div>

                <div className="flex gap-8 mb-8 px-2">
                  <label className="flex items-center gap-3 cursor-pointer group">
                    <div className="relative flex items-center justify-center">
                      <input 
                        type="radio" 
                        name="partyType" 
                        checked={partyType === 'customer'}
                        onChange={() => setPartyType('customer')}
                        className="peer sr-only" 
                      />
                      <div className="h-6 w-6 rounded-full border-2 border-zinc-300 peer-checked:border-emerald-500 transition-all" />
                      <div className="absolute h-3 w-3 rounded-full bg-emerald-500 scale-0 peer-checked:scale-100 transition-all" />
                    </div>
                    <span className="text-sm font-bold text-zinc-700">Customer</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer group">
                    <div className="relative flex items-center justify-center">
                      <input 
                        type="radio" 
                        name="partyType" 
                        checked={partyType === 'vendor'}
                        onChange={() => setPartyType('vendor')}
                        className="peer sr-only" 
                      />
                      <div className="h-6 w-6 rounded-full border-2 border-zinc-300 peer-checked:border-emerald-500 transition-all" />
                      <div className="absolute h-3 w-3 rounded-full bg-emerald-500 scale-0 peer-checked:scale-100 transition-all" />
                    </div>
                    <span className="text-sm font-bold text-zinc-700">Vendor</span>
                  </label>
                </div>

                <div className="flex gap-4 mb-8">
                  <button
                    onClick={handleSaveParty}
                    className="flex-1 py-4 bg-emerald-600 text-white font-bold rounded-2xl shadow-lg shadow-emerald-200 active:scale-[0.98] transition-all"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => {
                      if (selectedContact) {
                        const upi = `upi://pay?pa=${upiId || ''}&pn=${encodeURIComponent(shopName || 'Shop')}&am=0&cu=INR&tn=Payment%20for%20${encodeURIComponent(selectedContact.name)}`;
                        const qr = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(upi)}`;
                        setContactQR(qr);
                      }
                    }}
                    className="p-4 bg-zinc-100 text-zinc-600 rounded-2xl active:scale-[0.98] transition-all"
                    title="Generate QR Code"
                  >
                    <QrCode size={24} />
                  </button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
        {/* Contact QR Modal */}
        <AnimatePresence>
          {contactQR && (
            <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setContactQR(null)}
                className="absolute inset-0 bg-black/60 backdrop-blur-md"
              />
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="relative w-full max-w-sm bg-white rounded-[40px] p-8 shadow-2xl overflow-hidden"
              >
                <button 
                  onClick={() => setContactQR(null)}
                  className="absolute right-6 top-6 p-2 text-zinc-400 hover:text-zinc-900 transition-colors"
                >
                  <X size={24} />
                </button>

                <div className="text-center space-y-8">
                  <div className="space-y-2">
                    <h3 className="text-xl font-black text-zinc-900">Payment QR</h3>
                    <p className="text-sm text-zinc-500 font-medium">Scan to pay {selectedContact?.name}</p>
                  </div>

                  <div className="mx-auto w-64 h-64 rounded-[32px] bg-zinc-50 p-6 border border-zinc-100">
                    <img src={contactQR} alt="Contact QR" className="w-full h-full" referrerPolicy="no-referrer" />
                  </div>

                  <div className="pt-4">
                    <button
                      onClick={() => setContactQR(null)}
                      className="w-full py-4 bg-zinc-900 text-white font-bold rounded-2xl active:scale-95 transition-all"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Sync Help Modal */}
        <AnimatePresence>
          {(syncStatus === 'blocked' || syncStatus === 'unsupported') && (
            <div className="fixed inset-0 z-[300] flex items-center justify-center p-6">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setSyncStatus('idle')}
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              />
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="relative w-full max-w-sm bg-white rounded-[32px] p-8 shadow-2xl"
              >
                <div className="text-center space-y-6">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                    <AlertCircle size={32} />
                  </div>
                  
                  <div className="space-y-2">
                    <h3 className="text-xl font-bold text-zinc-900">Sync Blocked</h3>
                    <p className="text-sm text-zinc-500 leading-relaxed">
                      Browser security blocks contact access in this preview window. To test real sync:
                    </p>
                  </div>

                  <div className="space-y-3">
                    <button
                      onClick={() => window.open(window.location.href, '_blank')}
                      className="w-full py-4 bg-emerald-600 text-white font-bold rounded-2xl active:scale-95 transition-all flex items-center justify-center gap-2"
                    >
                      Open in New Tab
                    </button>
                    <div className="relative">
                      <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-zinc-100"></div></div>
                      <div className="relative flex justify-center text-xs uppercase"><span className="bg-white px-2 text-zinc-400">or</span></div>
                    </div>
                    <button
                      onClick={() => vcfInputRef.current?.click()}
                      className="w-full py-4 bg-zinc-100 text-zinc-900 font-bold rounded-2xl active:scale-95 transition-all"
                    >
                      Import .vcf File
                    </button>
                  </div>

                  <button
                    onClick={() => setSyncStatus('idle')}
                    className="text-sm font-bold text-zinc-400 hover:text-zinc-900 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        <input 
          type="file" 
          ref={vcfInputRef} 
          onChange={handleVCFImport} 
          accept=".vcf" 
          className="hidden" 
        />
      </>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-zinc-50">
      {/* Header */}
      <div className="flex-none sticky top-0 z-30 bg-white border-b border-zinc-100 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 pt-3 pb-2">
          <div className="flex items-center gap-3 mb-3">
            <button onClick={handleBack} className="p-1 -ml-1 text-zinc-900 active:scale-90 transition-transform">
              <ArrowLeft size={20} />
            </button>
            <h1 className="text-lg font-bold text-zinc-900">{t.party}</h1>
          </div>

          {/* Search Bar */}
          <div className="relative mb-3">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
            <input
              type="text"
              placeholder={t.searchParty}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2 pl-10 pr-4 text-sm outline-none focus:border-emerald-500 focus:bg-white transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Filter Chips */}
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {[
              { id: 'all', label: t.all, count: counts.all },
              { id: 'due', label: t.due, count: counts.due },
              { id: 'customer', label: t.customers, count: counts.customer },
              { id: 'vendor', label: t.vendor, count: counts.vendor }
            ].map((chip) => (
              <button
                key={chip.id}
                onClick={() => setActiveFilter(chip.id as any)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all border",
                  activeFilter === chip.id 
                    ? "bg-emerald-600 text-white border-emerald-600 shadow-sm shadow-emerald-100" 
                    : "bg-white text-zinc-500 border-zinc-100"
                )}
              >
                {chip.label}
                <span className={cn(
                  "flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[8px] font-black",
                  activeFilter === chip.id ? "bg-white text-emerald-600" : "bg-zinc-100 text-zinc-500"
                )}>
                  {chip.count}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Customer List */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto px-4 py-4 space-y-2 pb-32">
          {filteredCustomers.length === 0 ? (
            <div className="py-20 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-zinc-50 text-zinc-300 mb-3">
                <Users size={24} />
              </div>
              <p className="text-zinc-400 text-sm font-medium">No parties found</p>
            </div>
          ) : (
            filteredCustomers.map((customer, index) => (
              <motion.div
                key={`${customer.id}-${index}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.02 }}
                onClick={() => setSelectedCustomer(customer)}
                className="flex items-center gap-3 p-2.5 rounded-xl bg-white border border-zinc-100 shadow-sm active:scale-[0.98] transition-all cursor-pointer"
              >
                <div className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                  getAvatarColor(customer.name)
                )}>
                  {customer.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-zinc-900 truncate uppercase">{customer.name}</h3>
                    {customer.numericId && (
                      <span className="text-[9px] font-bold text-zinc-400 bg-zinc-50 px-1 py-0.5 rounded">
                        #{customer.numericId}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <p className="text-[10px] text-zinc-400 font-medium">
                      {formatDate(customer.lastVisit || new Date().toISOString())} | {formatTime(customer.lastVisit || new Date().toISOString())}
                    </p>
                    <span className="text-[10px] text-zinc-300">•</span>
                    <p className="text-[10px] font-bold text-emerald-600">
                      Total: ₹{(transactions.filter(tx => tx.customerMobile === customer.mobile && tx.type === 'sale').reduce((sum, tx) => sum + tx.amount, 0)).toLocaleString()}
                    </p>
                  </div>
                </div>
                {(customer.creditAmount || 0) > 0 && (
                  <div className="text-right">
                    <p className="text-xs font-black text-rose-500">₹{customer.creditAmount?.toLocaleString()}</p>
                    <p className="text-[8px] font-bold text-rose-400 uppercase tracking-tighter">Due</p>
                  </div>
                )}
              </motion.div>
            ))
          )}
        </div>
      </div>

      {/* Floating Add Button */}
      <div className="fixed bottom-10 right-6 z-40">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleAddPartyClick}
          className="flex items-center gap-2 rounded-full bg-zinc-900 px-6 py-3 text-white shadow-xl"
        >
          <span className="font-bold text-sm">{t.addParty}</span>
          <Plus size={20} strokeWidth={3} />
        </motion.button>
      </div>

      {/* Add Customer Modal */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-zinc-900/80 backdrop-blur-xl p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-sm rounded-[32px] bg-white p-6 shadow-2xl"
            >
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-xl font-black tracking-tight">
                  {selectedCustomer ? 'Edit Party' : t.addCustomer}
                </h2>
                <button onClick={() => setIsAddModalOpen(false)} className="rounded-full bg-zinc-100 p-1.5 text-zinc-400">
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleAddSubmit} className="space-y-4">
                {selectedCustomer && (
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Customer ID</label>
                    <div className="w-full rounded-xl bg-zinc-50 p-3 text-sm font-bold text-zinc-400 border border-zinc-100">
                      {selectedCustomer.numericId || 'Auto'}
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Name</label>
                  <input
                    autoFocus
                    type="text"
                    required
                    value={newCustomer.name}
                    onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
                    className="w-full rounded-xl border-none bg-zinc-50 p-3 text-sm font-bold focus:ring-2 focus:ring-emerald-500"
                    placeholder="Enter customer name"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Mobile Number</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
                    <input
                      type="tel"
                      required
                      pattern="[0-9]{10}"
                      value={newCustomer.mobile}
                      onChange={(e) => setNewCustomer({ ...newCustomer, mobile: e.target.value })}
                      className="w-full rounded-xl border-none bg-zinc-50 p-3 pl-10 text-sm font-bold focus:ring-2 focus:ring-emerald-500"
                      placeholder="10-digit mobile number"
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Party Type</label>
                  <div className="flex gap-6 px-1">
                    <label className="flex items-center gap-2.5 cursor-pointer group">
                      <div className="relative flex items-center justify-center">
                        <input 
                          type="radio" 
                          name="manualPartyType" 
                          checked={partyType === 'customer'}
                          onChange={() => setPartyType('customer')}
                          className="peer sr-only" 
                        />
                        <div className="h-5 w-5 rounded-full border-2 border-zinc-300 peer-checked:border-emerald-500 transition-all" />
                        <div className="absolute h-2.5 w-2.5 rounded-full bg-emerald-500 scale-0 peer-checked:scale-100 transition-all" />
                      </div>
                      <span className="text-xs font-bold text-zinc-700">Customer</span>
                    </label>
                    <label className="flex items-center gap-2.5 cursor-pointer group">
                      <div className="relative flex items-center justify-center">
                        <input 
                          type="radio" 
                          name="manualPartyType" 
                          checked={partyType === 'vendor'}
                          onChange={() => setPartyType('vendor')}
                          className="peer sr-only" 
                        />
                        <div className="h-5 w-5 rounded-full border-2 border-zinc-300 peer-checked:border-emerald-500 transition-all" />
                        <div className="absolute h-2.5 w-2.5 rounded-full bg-emerald-500 scale-0 peer-checked:scale-100 transition-all" />
                      </div>
                      <span className="text-xs font-bold text-zinc-700">Vendor</span>
                    </label>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-widest text-zinc-400">Credit Limit (Optional)</label>
                  <input
                    type="number"
                    value={newCustomer.creditLimit}
                    onChange={(e) => setNewCustomer({ ...newCustomer, creditLimit: e.target.value })}
                    className="w-full rounded-xl border-none bg-zinc-50 p-3 text-sm font-bold focus:ring-2 focus:ring-emerald-500"
                    placeholder="Enter limit amount"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-zinc-900 py-3.5 text-sm font-black text-white shadow-lg shadow-zinc-200 hover:bg-zinc-800 transition-all"
                  >
                    {selectedCustomer ? 'Update Party' : 'Save Party'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modern Detail Modal */}
      <AnimatePresence>
        {selectedCustomer && (
          <div className="fixed inset-0 z-50 flex flex-col bg-[#F8FAFC]">
            {/* Header */}
            <div className="bg-white px-4 py-3 flex items-center justify-between border-b border-zinc-100">
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => setSelectedCustomer(null)}
                  className="p-1 text-zinc-900 active:scale-90 transition-transform"
                >
                  <ArrowLeft size={24} />
                </button>
                <h2 className="text-lg font-bold text-zinc-900">Party details</h2>
              </div>
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => {
                    setNewCustomer({ 
                      id: selectedCustomer.id,
                      name: selectedCustomer.name, 
                      mobile: selectedCustomer.mobile,
                      creditLimit: selectedCustomer.creditLimit !== undefined && selectedCustomer.creditLimit !== null ? selectedCustomer.creditLimit.toString() : ''
                    });
                    setPartyType(selectedCustomer.type || 'customer');
                    setIsAddModalOpen(true);
                  }}
                  className="p-1 text-zinc-600 active:scale-90 transition-transform"
                >
                  <Edit2 size={20} />
                </button>
                <button 
                  onClick={() => {
                    const upiUrl = `upi://pay?pa=${upiId}&pn=${shopName}&am=${selectedCustomer.creditAmount}&cu=INR`;
                    setContactQR(`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(upiUrl)}`);
                  }}
                  className="p-1 text-zinc-600 active:scale-90 transition-transform"
                >
                  <QrCode size={20} />
                </button>
                <div className="relative">
                  <button 
                    onClick={() => setActiveMenu(activeMenu === 'party_more' ? null : 'party_more')}
                    className="p-1 text-zinc-600 active:scale-90 transition-transform"
                  >
                    <MoreVertical size={20} />
                  </button>
                  <AnimatePresence>
                    {activeMenu === 'party_more' && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 10 }}
                        className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-zinc-100 py-2 z-50"
                      >
                        <button
                          onClick={() => setIsConfirmingDelete(true)}
                          className="w-full px-4 py-3 text-left text-sm font-bold text-rose-500 hover:bg-rose-50 transition-colors flex items-center gap-3"
                        >
                          <Trash2 size={16} />
                          Delete Party
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              <div className="p-4 space-y-4">
                {/* Customer Info Card */}
                <div className="bg-white rounded-xl p-3 border border-zinc-100 shadow-sm flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full bg-blue-50 flex items-center justify-center text-xs font-bold text-blue-500">
                      {selectedCustomer.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-zinc-900 uppercase">
                          {selectedCustomer.name}
                        </h3>
                        <span className="text-[9px] font-bold text-zinc-400 bg-zinc-50 px-1.5 py-0.5 rounded">
                          ID: {selectedCustomer.numericId || selectedCustomer.mobile.slice(-1)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-600 text-[8px] font-bold rounded">
                          {selectedCustomer.type || 'Other'}
                        </span>
                        <span className="text-zinc-400 text-[9px] font-medium">• {selectedCustomer.mobile}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest leading-none mb-1">Total Purchase</p>
                      <p className="text-sm font-black text-emerald-600">₹{customerStats.totalPurchase.toLocaleString()}</p>
                    </div>
                    <div className="text-right border-l border-zinc-100 pl-4">
                      <p className="text-[10px] font-black text-zinc-400 uppercase tracking-widest leading-none mb-1">Total Paid</p>
                      <p className="text-sm font-black text-blue-600">₹{customerStats.totalPaid.toLocaleString()}</p>
                    </div>
                  </div>
                </div>

                {/* Tabs */}
                <div className="flex gap-1.5">
                  {(['orders', 'dues', 'settlements'] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActivePartyTab(tab)}
                      className={cn(
                        "px-4 py-2 rounded-lg text-xs font-bold transition-all",
                        activePartyTab === tab 
                          ? "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200" 
                          : "bg-zinc-100 text-zinc-400"
                      )}
                    >
                      {tab.charAt(0).toUpperCase() + tab.slice(1)}
                    </button>
                  ))}
                </div>

                {/* Pending Due Card */}
                <div className="bg-white rounded-xl p-4 border border-zinc-100 shadow-sm flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-zinc-900">Pending Due</h4>
                    <p className="text-[10px] font-bold text-emerald-500 mt-0.5">Receivable</p>
                  </div>
                  <p className="text-lg font-black text-rose-500">₹{(selectedCustomer.creditAmount || 0).toLocaleString()}</p>
                </div>

                {/* History Section */}
                <div className="pt-2">
                  <div className="relative flex justify-center mb-6">
                    <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-zinc-100"></div></div>
                    <span className="relative bg-[#F8FAFC] px-4 text-[10px] font-bold text-zinc-400 uppercase tracking-widest">
                      {formatDate(new Date().toISOString())}
                    </span>
                  </div>

                  <div className="flex items-center justify-between px-2 mb-4">
                    <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Entries</span>
                    <div className="flex gap-8">
                      <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Due</span>
                      <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Settled</span>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {getCustomerTransactions(selectedCustomer.mobile).map((tx, idx) => (
                      <div key={tx.id} className="bg-white rounded-xl overflow-hidden border border-zinc-100 shadow-sm transition-all hover:shadow-md">
                        <div className="p-3 flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <div className="relative">
                              <div className={cn(
                                "h-9 w-9 rounded-xl flex items-center justify-center transition-colors",
                                (tx.status === 'collected' || tx.status === 'completed' || (tx.type === 'sale' && tx.paymentMethod !== 'credit')) ? "bg-emerald-50 text-emerald-500" : "bg-rose-50 text-rose-500"
                              )}>
                                {(tx.status === 'collected' || tx.status === 'completed' || (tx.type === 'sale' && tx.paymentMethod !== 'credit')) ? <Wallet size={18} /> : <ShoppingCart size={18} />}
                              </div>
                              <span className={cn(
                                "absolute -bottom-1 -right-1 px-1 py-0.5 text-[7px] font-black rounded border border-white uppercase",
                                (tx.status === 'collected' || tx.status === 'completed' || (tx.type === 'sale' && tx.paymentMethod !== 'credit')) ? "bg-emerald-50 text-emerald-500" : "bg-rose-50 text-rose-500"
                              )}>
                                {(tx.status === 'collected' || tx.status === 'completed' || (tx.type === 'sale' && tx.paymentMethod !== 'credit')) ? 'Settled' : 'Due'}
                              </span>
                            </div>
                            <div>
                              <p className="text-xs font-bold text-zinc-900">
                                {tx.type === 'credit_collection' ? 'Payment Collected' : tx.type === 'sale' ? 'Sale Entry' : 'Transaction'}
                              </p>
                              <p className="text-[9px] font-medium text-zinc-400 mt-0.5">
                                {formatDate(tx.date)} | {formatTime(tx.date)}
                                {tx.note && <span className="ml-1 text-zinc-300">• {tx.note}</span>}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className={cn(
                              "text-sm font-black",
                              (tx.status === 'collected' || tx.status === 'completed' || (tx.type === 'sale' && tx.paymentMethod !== 'credit')) ? "text-emerald-600" : "text-rose-600"
                            )}>
                              {(tx.status === 'collected' || tx.status === 'completed' || (tx.type === 'sale' && tx.paymentMethod !== 'credit')) ? '+' : '-'} ₹{tx.amount.toLocaleString()}
                            </p>
                            <p className="text-[8px] font-bold text-zinc-400 uppercase tracking-tighter">
                              {(tx.status === 'collected' || tx.status === 'completed' || (tx.type === 'sale' && tx.paymentMethod !== 'credit')) ? 'Settled Amount' : 'Outstanding Due'}
                            </p>
                          </div>
                        </div>
                        {tx.type === 'sale' && tx.status === 'pending' && (
                          <div className="px-3 py-2 bg-zinc-50/50 border-t border-zinc-50 flex items-center justify-between">
                            <span className="text-[9px] font-medium text-zinc-400 italic">This amount is pending collection</span>
                            <span className="text-[10px] font-bold text-rose-500">Unpaid</span>
                          </div>
                        )}
                        {tx.type === 'credit_collection' && (
                          <div className="px-3 py-2 bg-emerald-50/30 border-t border-emerald-50 flex items-center justify-between">
                            <span className="text-[9px] font-medium text-emerald-600 uppercase font-black">Settlement</span>
                            <span className="text-[10px] font-bold text-emerald-600 italic">Payment Received</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="p-4 bg-white border-t border-zinc-100 flex gap-3">
              <button 
                onClick={() => setIsAddingDue(true)}
                className="flex-1 py-4 bg-rose-500 text-white font-bold rounded-2xl active:scale-95 transition-all shadow-lg shadow-rose-100"
              >
                Due
              </button>
              <button 
                onClick={() => setCollectingCredit({ customer: selectedCustomer, amount: selectedCustomer.creditAmount || 0 })}
                className="flex-1 py-4 bg-emerald-600 text-white font-bold rounded-2xl active:scale-95 transition-all shadow-lg shadow-emerald-100"
              >
                Settle
              </button>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Due Modal */}
      <AnimatePresence>
        {isAddingDue && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-6 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full max-w-sm rounded-[32px] bg-white p-8 shadow-2xl"
            >
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-black text-zinc-900">Add Due Entry</h3>
                  <button onClick={() => setIsAddingDue(false)} className="p-2 text-zinc-400">
                    <X size={24} />
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Amount</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-zinc-400">₹</span>
                      <input
                        autoFocus
                        type="number"
                        value={dueAmount}
                        onChange={(e) => setDueAmount(e.target.value)}
                        placeholder="0"
                        className="w-full rounded-2xl bg-zinc-50 py-4 pl-10 pr-4 text-lg font-black outline-none focus:ring-2 focus:ring-rose-500/20 border border-zinc-100"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Note (Optional)</label>
                    <input
                      type="text"
                      value={dueNote}
                      onChange={(e) => setDueNote(e.target.value)}
                      placeholder="e.g. Previous balance"
                      className="w-full rounded-2xl bg-zinc-50 py-4 px-4 text-sm font-bold outline-none focus:ring-2 focus:ring-rose-500/20 border border-zinc-100"
                    />
                  </div>
                </div>

                <button
                  onClick={handleAddDue}
                  disabled={!dueAmount}
                  className="w-full py-4 bg-rose-500 text-white font-bold rounded-2xl active:scale-95 transition-all shadow-lg shadow-rose-100 disabled:opacity-50"
                >
                  Confirm Due
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Collect Credit Modal */}
      <AnimatePresence>
        {collectingCredit && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-zinc-900/80 backdrop-blur-xl p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full max-w-md rounded-[48px] bg-white p-10 shadow-2xl"
            >
              <div className="mb-8 flex items-center justify-between">
                <h2 className="text-2xl font-black tracking-tight">Collect Payment</h2>
                <button onClick={() => { setCollectingCredit(null); setShowQR(false); }} className="rounded-full bg-zinc-100 p-2 text-zinc-400">
                  <X size={20} />
                </button>
              </div>

              {!showQR ? (
                <div className="space-y-8">
                  <div className="text-center p-8 rounded-[32px] bg-zinc-50 border border-zinc-100">
                    <p className="text-xs font-black uppercase tracking-widest text-zinc-400 mb-2">Amount Due</p>
                    <p className="text-5xl font-black text-emerald-600 tracking-tighter">₹{collectingCredit.amount.toLocaleString()}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <button
                      onClick={() => setCollectMethod('cash')}
                      className={cn(
                        "flex flex-col items-center gap-3 p-8 rounded-[32px] border-4 transition-all",
                        collectMethod === 'cash' ? "border-emerald-600 bg-emerald-50 text-emerald-600" : "border-zinc-50 text-zinc-300"
                      )}
                    >
                      <Banknote size={32} strokeWidth={2.5} />
                      <span className="text-sm font-black uppercase tracking-widest">Cash</span>
                    </button>
                    <button
                      onClick={() => setCollectMethod('online')}
                      className={cn(
                        "flex flex-col items-center gap-3 p-8 rounded-[32px] border-4 transition-all",
                        collectMethod === 'online' ? "border-emerald-600 bg-emerald-50 text-emerald-600" : "border-zinc-50 text-zinc-300"
                      )}
                    >
                      <QrCode size={32} strokeWidth={2.5} />
                      <span className="text-sm font-black uppercase tracking-widest">Online</span>
                    </button>
                  </div>

                  <button
                    onClick={handleCollect}
                    className="w-full rounded-[24px] bg-emerald-600 py-6 text-lg font-black text-white shadow-2xl shadow-emerald-200 hover:bg-emerald-700 transition-all"
                  >
                    {collectMethod === 'online' ? 'Generate QR Code' : 'Confirm Collection'}
                  </button>
                </div>
              ) : (
                <div className="space-y-8 text-center">
                  <div className="mx-auto w-72 h-72 rounded-[40px] bg-white p-6 shadow-2xl border border-zinc-50">
                    <img src={qrUrl} alt="Payment QR" className="w-full h-full" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-black uppercase tracking-widest text-zinc-400">Scan to pay</p>
                    <p className="text-3xl font-black text-zinc-900 tracking-tighter">₹{collectingCredit.amount.toLocaleString()}</p>
                  </div>
                  <button
                    onClick={handleCollect}
                    className="w-full rounded-[24px] bg-emerald-600 py-6 text-lg font-black text-white shadow-2xl shadow-emerald-200"
                  >
                    Mark as Collected
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isConfirmingDelete && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 px-10">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-zinc-900/60 backdrop-blur-sm"
              onClick={() => setIsConfirmingDelete(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-2xl"
            >
              <div className="p-6 text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
                  <Trash2 size={32} />
                </div>
                <h3 className="mb-2 text-xl font-black text-zinc-900 leading-tight">Delete Party?</h3>
                <p className="text-sm font-medium text-zinc-500 leading-relaxed">
                  Are you sure you want to delete this party? This action cannot be undone.
                </p>
              </div>
              <div className="flex bg-zinc-50 p-4 gap-3">
                <button
                  onClick={() => setIsConfirmingDelete(false)}
                  className="flex-1 rounded-2xl py-4 text-sm font-bold text-zinc-500 transition-colors hover:bg-zinc-100 active:scale-95"
                >
                  {t.cancel}
                </button>
                <button
                  onClick={() => {
                    // Logic for deleting party
                    setSelectedCustomer(null);
                    setActiveMenu(null);
                    setIsConfirmingDelete(false);
                  }}
                  className="flex-1 rounded-2xl bg-rose-600 py-4 text-sm font-bold text-white shadow-lg shadow-rose-200 transition-all hover:bg-rose-700 active:scale-95"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
