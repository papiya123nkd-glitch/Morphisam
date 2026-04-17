import React, { useState, useEffect } from 'react';
import { User, Store, CreditCard, LogOut, Trash2, Globe, ChevronRight, X, Languages, Bluetooth, Printer, PenTool, Users, CheckCircle, BarChart3, Target, Mic, Mail, Pencil, ArrowLeft, Save, Package } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../utils/cn';
import { UserProfile, Language } from '../types';
import { translations } from '../translations';
import { SignaturePad } from './SignaturePad';

interface SettingsProps {
  userProfile: UserProfile | null;
  onLogout: () => void;
  onResetData: () => void;
  onUpdateProfile: (data: Partial<UserProfile>) => void;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onDeviceConnected: (device: any) => void;
  connectedDevice: any;
  onPrinterConnected: (device: USBDevice | null) => void;
  connectedPrinter: USBDevice | null;
  onTabChange: (tab: string) => void;
}

const SettingItem = ({ icon, label, value, onClick, color = 'zinc', danger = false }: any) => (
    <button
    onClick={onClick}
    className="flex w-full items-center justify-between rounded-xl bg-white p-4 shadow-sm transition-transform active:scale-98 border border-zinc-100"
  >
    <div className="flex items-center gap-4">
      <div className={cn(
        "rounded-lg p-2.5",
        color === 'emerald' && "bg-emerald-50 text-emerald-600",
        color === 'rose' && "bg-rose-50 text-rose-600",
        color === 'indigo' && "bg-indigo-50 text-indigo-600",
        color === 'zinc' && "bg-zinc-50 text-zinc-600"
      )}>
        {React.cloneElement(icon as React.ReactElement, { size: 22 })}
      </div>
      <div className="text-left">
        <p className={cn("text-sm font-bold", danger ? "text-rose-600" : "text-zinc-900")}>{label}</p>
        {value && <p className="text-xs text-zinc-400 font-medium">{value}</p>}
      </div>
    </div>
    <ChevronRight size={20} className="text-zinc-300" />
  </button>
);

export const Settings = React.memo(({ userProfile, onLogout, onResetData, onUpdateProfile, language, onLanguageChange, onDeviceConnected, connectedDevice, onPrinterConnected, connectedPrinter, onTabChange }: SettingsProps) => {
  const [isEditingShopProfile, setIsEditingShopProfile] = useState(false);
  const [isChangingLanguage, setIsChangingLanguage] = useState(false);
  const [isConfirmingReset, setIsConfirmingReset] = useState(false);
  const [isConfirmingLogout, setIsConfirmingLogout] = useState(false);
  
  const [newUpi, setNewUpi] = useState(userProfile?.upiId || '');
  const [newShopName, setNewShopName] = useState(userProfile?.shopName || '');
  const [newOwnerName, setNewOwnerName] = useState(userProfile?.name || '');
  const [newGst, setNewGst] = useState(userProfile?.gstNumber || '');
  const [newEmail, setNewEmail] = useState(userProfile?.email || '');
  const [newDailyGoal, setNewDailyGoal] = useState(userProfile?.dailySalesGoal?.toString() || '');
  const [isCreatingSignature, setIsCreatingSignature] = useState(false);

  const t = translations[language];

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      shopName: newShopName,
      name: newOwnerName,
      upiId: newUpi,
      gstNumber: newGst,
      email: newEmail,
      dailySalesGoal: Math.round(Number(newDailyGoal))
    });
    setIsEditingShopProfile(false);
  };

  const handleSaveSignature = (signature: string) => {
    onUpdateProfile({ signature });
    setIsCreatingSignature(false);
  };

  const languages: { code: Language; name: string; native: string }[] = [
    { code: 'en', name: 'English', native: 'English' },
    { code: 'hi', name: 'Hindi', native: 'हिन्दी' },
    { code: 'bn', name: 'Bengali', native: 'বাংলা' },
    { code: 'mr', name: 'Marathi', native: 'मराठी' },
    { code: 'as', name: 'Assamese', native: 'অসমীয়া' },
    { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી' },
  ];

  const currentLanguageName = languages.find(l => l.code === language)?.native || 'English';

  useEffect(() => {
    if (isChangingLanguage || isConfirmingReset || isConfirmingLogout) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isChangingLanguage, isConfirmingReset, isConfirmingLogout]);

  const modalVariants = {
    initial: { opacity: 0, scale: 0.9, y: 20 },
    animate: { 
      opacity: 1, 
      scale: 1, 
      y: 0,
      transition: { type: "spring", damping: 25, stiffness: 300 }
    },
    exit: { 
      opacity: 0, 
      scale: 0.9, 
      y: 20,
      transition: { duration: 0.2 }
    }
  };

  return (
    <div className="space-y-4 pb-20">
      {/* Shop Profile Card - Premium Style */}
      <div className="relative overflow-hidden rounded-2xl bg-white shadow-md shadow-zinc-200/40 border border-zinc-100">
        <div className="absolute right-0 top-0 -mr-12 -mt-12 h-24 w-24 rounded-full bg-emerald-50/50 blur-2xl" />
        <div className="absolute bottom-0 left-0 -ml-12 -mb-12 h-24 w-24 rounded-full bg-indigo-50/50 blur-2xl" />
        
        <div className="relative flex items-center justify-between p-4">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-900 shadow-lg shadow-zinc-900/20">
              <Store size={22} className="text-white" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-black uppercase tracking-tight text-zinc-900 leading-tight">
                {userProfile?.shopName || 'MY SHOP'}
              </h2>
              <div className="flex items-center gap-2 text-zinc-500 leading-none">
                <CreditCard size={12} />
                <p className="text-xs font-bold tracking-tight">
                  {userProfile?.upiId || 'no-upi@id'}
                </p>
              </div>
              <div className="flex items-center gap-2 text-zinc-400 leading-none">
                <User size={11} />
                <p className="text-xs font-medium">{userProfile?.name || 'Owner Name'}</p>
              </div>
            </div>
          </div>
          
          <button
            onClick={() => setIsEditingShopProfile(true)}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-50 text-zinc-900 shadow-sm transition-all hover:bg-zinc-100 active:scale-90"
          >
            <Pencil size={18} />
          </button>
        </div>
        
        <button
          onClick={() => setIsEditingShopProfile(true)}
          className="flex w-full items-center justify-center gap-2 border-t border-zinc-50 bg-zinc-50/50 py-3 text-[10px] font-bold uppercase tracking-widest text-zinc-400 transition-colors hover:bg-zinc-50"
        >
          Customize Shop Profile
          <ChevronRight size={12} />
        </button>
      </div>

      <div className="space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400 px-2">App Preferences</h2>
        <div className="space-y-3">
          <SettingItem
            icon={<Languages />}
            label={t.language}
            value={currentLanguageName}
            onClick={() => setIsChangingLanguage(true)}
            color="indigo"
          />
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400 px-2">Khata & Customers</h2>
        <div className="space-y-3">
          <SettingItem
            icon={<Users />}
            label={t.customers}
            value="Manage Khata & Customers"
            onClick={() => onTabChange('customers')}
            color="emerald"
          />
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400 px-2">Inventory & Stock</h2>
        <div className="space-y-3">
          <SettingItem
            icon={<Package />}
            label="Raw Material Stock"
            value="Manage raw material inventory"
            onClick={() => onTabChange('raw_materials')}
            color="emerald"
          />
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400 px-2">Reports & Analytics</h2>
        <div className="space-y-3">
          <SettingItem
            icon={<BarChart3 />}
            label={t.reports}
            value="View Sales & Expense Reports"
            onClick={() => onTabChange('reports')}
            color="emerald"
          />
        </div>
      </div>


      <div className="space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400 px-2">Device Connection</h2>
        <div className="space-y-3">
          <SettingItem
            icon={<Printer />}
            label="Connect Printer"
            value={connectedPrinter || connectedDevice ? `Connected: SEZNIK Veer` : 'Disconnected'}
            onClick={() => onTabChange('printer_connection')}
            color="indigo"
          />
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-widest text-zinc-400 px-2">Account</h2>
        <div className="space-y-3">
          <SettingItem
            icon={<Trash2 />}
            label={t.resetData}
            onClick={() => setIsConfirmingReset(true)}
            color="rose"
            danger
          />
          <SettingItem
            icon={<LogOut />}
            label={t.logout}
            onClick={() => setIsConfirmingLogout(true)}
            color="rose"
            danger
          />
        </div>
      </div>

      <AnimatePresence>
        {isEditingShopProfile && (
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed inset-0 z-[60] flex flex-col bg-zinc-50"
          >
            <div className="flex items-center gap-4 bg-white px-5 py-4 shadow-sm">
              <button
                onClick={() => setIsEditingShopProfile(false)}
                className="rounded-full bg-zinc-100 p-2 text-zinc-600"
              >
                <ArrowLeft size={20} />
              </button>
              <h2 className="text-base font-bold text-zinc-900">Shop Customize</h2>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              <form onSubmit={handleSaveProfile} className="space-y-5">
                <div className="space-y-4 rounded-2xl bg-white p-5 shadow-sm border border-zinc-100">
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Shop Name</label>
                    <div className="relative">
                      <Store className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={20} />
                      <input
                        required
                        type="text"
                        className="w-full rounded-xl border border-zinc-100 bg-zinc-50 py-3.5 pl-12 pr-4 text-sm font-medium focus:border-emerald-500 focus:outline-none"
                        value={newShopName}
                        onChange={(e) => setNewShopName(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Owner Name</label>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={20} />
                      <input
                        required
                        type="text"
                        className="w-full rounded-xl border border-zinc-100 bg-zinc-50 py-3.5 pl-12 pr-4 text-sm font-medium focus:border-emerald-500 focus:outline-none"
                        value={newOwnerName}
                        onChange={(e) => setNewOwnerName(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">UPI ID</label>
                    <div className="relative">
                      <CreditCard className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={20} />
                      <input
                        required
                        type="text"
                        placeholder="example@upi"
                        className="w-full rounded-xl border border-zinc-100 bg-zinc-50 py-3.5 pl-12 pr-4 text-sm font-medium focus:border-emerald-500 focus:outline-none"
                        value={newUpi}
                        onChange={(e) => setNewUpi(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">GST Number</label>
                    <div className="relative">
                      <CheckCircle className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={20} />
                      <input
                        type="text"
                        placeholder="Optional"
                        className="w-full rounded-xl border border-zinc-100 bg-zinc-50 py-3.5 pl-12 pr-4 text-sm font-medium focus:border-emerald-500 focus:outline-none"
                        value={newGst}
                        onChange={(e) => setNewGst(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={20} />
                      <input
                        type="email"
                        placeholder="Optional"
                        className="w-full rounded-xl border border-zinc-100 bg-zinc-50 py-3.5 pl-12 pr-4 text-sm font-medium focus:border-emerald-500 focus:outline-none"
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Daily Sales Goal (₹)</label>
                    <div className="relative">
                      <Target className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={20} />
                      <input
                        type="number"
                        placeholder="e.g. 5000"
                        className="w-full rounded-xl border border-zinc-100 bg-zinc-50 py-3.5 pl-12 pr-4 text-sm font-medium focus:border-emerald-500 focus:outline-none"
                        value={newDailyGoal}
                        onChange={(e) => setNewDailyGoal(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-4 rounded-2xl bg-white p-5 shadow-sm border border-zinc-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-zinc-900">Digital Signature</h3>
                      <p className="text-xs text-zinc-400">Appears on invoices</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsCreatingSignature(true)}
                      className="rounded-xl bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-600"
                    >
                      {userProfile?.signature ? 'Change' : 'Add'}
                    </button>
                  </div>
                  {userProfile?.signature && (
                    <div className="mt-4 rounded-xl border border-zinc-100 bg-zinc-50 p-4">
                      <img src={userProfile.signature} alt="Signature" className="max-h-24 mx-auto" />
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-3 rounded-2xl bg-emerald-600 py-4 text-base font-bold text-white shadow-lg shadow-emerald-100 transition-transform active:scale-95"
                >
                  <Save size={24} />
                  Save All Changes
                </button>
              </form>
            </div>
          </motion.div>
        )}

        {isCreatingSignature && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              onClick={() => setIsCreatingSignature(false)}
            />
            <motion.div
              variants={modalVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="relative w-full max-w-md overflow-hidden rounded-[2.5rem] bg-white p-8 shadow-2xl"
            >
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-xl font-bold">Create E-Signature</h2>
                <button onClick={() => setIsCreatingSignature(false)} className="rounded-full bg-zinc-100 p-2 text-zinc-400">
                  <X size={20} />
                </button>
              </div>
              <SignaturePad 
                onSave={handleSaveSignature} 
                onClose={() => setIsCreatingSignature(false)} 
                initialSignature={userProfile?.signature}
              />
            </motion.div>
          </div>
        )}

        {isChangingLanguage && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-md"
              onClick={() => setIsChangingLanguage(false)}
            />
            <motion.div
              variants={modalVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="relative w-full max-w-sm rounded-[2.5rem] bg-white p-8 shadow-2xl mx-10"
            >
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-xl font-bold">{t.selectLanguage}</h2>
                <button onClick={() => setIsChangingLanguage(false)} className="rounded-full bg-zinc-100 p-2 text-zinc-400">
                  <X size={20} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {languages.map((lang) => (
                  <button
                    key={lang.code}
                    onClick={() => {
                      onLanguageChange(lang.code);
                      setIsChangingLanguage(false);
                    }}
                    className={cn(
                      "flex flex-col items-center justify-center gap-1 rounded-2xl border-2 p-4 transition-all",
                      language === lang.code
                        ? "border-emerald-600 bg-emerald-50 text-emerald-600"
                        : "border-zinc-100 bg-white text-zinc-400"
                    )}
                  >
                    <span className="text-sm font-bold">{lang.native}</span>
                    <span className="text-[10px]">{lang.name}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}

        {isConfirmingReset && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-md"
              onClick={() => setIsConfirmingReset(false)}
            />
            <motion.div
              variants={modalVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="relative w-full max-w-md overflow-hidden rounded-[2.5rem] bg-white p-8 shadow-2xl"
            >
              <div className="mb-6 flex flex-col items-center text-center">
                <div className="mb-4 rounded-full bg-rose-50 p-4 text-rose-600">
                  <Trash2 size={32} />
                </div>
                <h2 className="mb-2 text-xl font-bold">{t.resetData}</h2>
                <p className="text-sm text-zinc-500">{t.resetConfirm}</p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setIsConfirmingReset(false)}
                  className="flex-1 rounded-2xl bg-zinc-100 py-4 font-bold text-zinc-600 transition-transform active:scale-95"
                >
                  {t.cancel}
                </button>
                <button
                  onClick={() => {
                    onResetData();
                    setIsConfirmingReset(false);
                  }}
                  className="flex-1 rounded-2xl bg-rose-600 py-4 font-bold text-white shadow-lg shadow-rose-100 transition-transform active:scale-95"
                >
                  {t.resetData}
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {isConfirmingLogout && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-md"
              onClick={() => setIsConfirmingLogout(false)}
            />
            <motion.div
              variants={modalVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="relative w-full max-w-md overflow-hidden rounded-[2.5rem] bg-white p-8 shadow-2xl"
            >
              <div className="mb-6 flex flex-col items-center text-center">
                <div className="mb-4 rounded-full bg-rose-50 p-4 text-rose-600">
                  <LogOut size={32} />
                </div>
                <h2 className="mb-2 text-xl font-bold">{t.logout}</h2>
                <p className="text-sm text-zinc-500">{t.logoutConfirm}</p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setIsConfirmingLogout(false)}
                  className="flex-1 rounded-2xl bg-zinc-100 py-4 font-bold text-zinc-600 transition-transform active:scale-95"
                >
                  {t.cancel}
                </button>
                <button
                  onClick={() => {
                    onLogout();
                    setIsConfirmingLogout(false);
                  }}
                  className="flex-1 rounded-2xl bg-rose-600 py-4 font-bold text-white shadow-lg shadow-rose-100 transition-transform active:scale-95"
                >
                  {t.logout}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
});
