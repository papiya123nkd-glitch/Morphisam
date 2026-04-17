import React, { useState, useEffect } from 'react';
import { Layout } from './Layout';
import { Dashboard } from './Dashboard';
import { Store } from 'lucide-react';
import { Sales } from './Sales';
import { Expenses } from './Expenses';
import { Reports } from './Reports';
import { Settings } from './Settings';
import { SplashScreen } from './SplashScreen';
import { QRModal } from './QRModal';
import { Inventory } from './Inventory';
import { Customers } from './Customers';
import { Bills } from './Bills';
import { ExitModal } from './ExitModal';
import { VoiceTutorial } from './VoiceTutorial';
import { SkeletonLoader } from './SkeletonLoader';
import { USBPrinterService } from '../services/usbPrinterService';
import { ThermalInvoicePreview } from './ThermalInvoicePreview';
import { DigitalInvoice } from './DigitalInvoice';
import { PrinterSetup } from './PrinterSetup';
import { VoiceInput, ParsedVoiceEntry } from './VoiceInput';
import { BarcodeScanner } from './BarcodeScanner';
import { Auth } from './Auth';
import { Onboarding } from './Onboarding';
import { Headset, X, MessageSquare, HelpCircle, ChevronRight, ArrowLeft, AlertCircle, ShieldCheck } from 'lucide-react';
import { RawMaterials } from './RawMaterials';
import { UserProfile, Transaction, Product, TransactionItem, PaymentMethod, Customer, RawMaterial } from '../types';
import { Language, translations } from '../translations';
import { cn } from '../utils/cn';
import { jsPDF } from 'jspdf';
import { motion, AnimatePresence } from 'motion/react';
import * as htmlToImage from 'html-to-image';
import { dataService } from '../services/dataService';
import { auth } from '../firebase';
import { onAuthStateChanged, User } from 'firebase/auth';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [language, setLanguage] = useState<Language>('en');
  const [loading, setLoading] = useState(true);
  const [isAppOpening, setIsAppOpening] = useState(true);
  const [activeTab, setActiveTab] = useState('home');
  const [navigationStack, setNavigationStack] = useState<string[]>([]);
  const [isExitModalOpen, setIsExitModalOpen] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [rawMaterials, setRawMaterials] = useState<RawMaterial[]>([]);
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);
  const [currentSale, setCurrentSale] = useState<any>(null);
  const [bluetoothDevice, setBluetoothDevice] = useState<any>(null);
  const [usbPrinter, setUsbPrinter] = useState<USBDevice | null>(null);
  const [lastBackPressTime, setLastBackPressTime] = useState(0);
  const [showExitToast, setShowExitToast] = useState(false);
  const [isVoiceInputOpen, setIsVoiceInputOpen] = useState(false);
  const [isBarcodeScannerOpen, setIsBarcodeScannerOpen] = useState(false);
  const [salesInitialTab, setSalesInitialTab] = useState<'new' | 'history'>('new');
  const [expensesInitialTab, setExpensesInitialTab] = useState<'new' | 'history'>('new');
  const [billsInitialCategory, setBillsInitialCategory] = useState<'sales' | 'expenses'>('sales');
  const [isVoiceTutorialOpen, setIsVoiceTutorialOpen] = useState(false);
  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const [showInventoryAddMenu, setShowInventoryAddMenu] = useState(false);
  const [voiceInitialTranscript, setVoiceInitialTranscript] = useState('');
  const [barcodeScannerContext, setBarcodeScannerContext] = useState<'general' | 'inventory_form'>('general');
  const [inventoryInitialBarcode, setInventoryInitialBarcode] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const t = translations[language];

  // Auth Listener
  useEffect(() => {
    dataService.testConnection();
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true);
      setUser(firebaseUser);
      if (firebaseUser) {
        console.log("Auth State Changed: User Logged In", firebaseUser.uid);
        try {
          const userProfile = await dataService.getProfile(firebaseUser.uid);
          if (userProfile) {
            console.log("Profile Found:", userProfile.shopName);
            setProfile(userProfile);
            if (userProfile.language) setLanguage(userProfile.language);
          } else {
            console.log("No Profile Found for UID:", firebaseUser.uid);
            setProfile(null);
          }
        } catch (err) {
          console.error("Error fetching profile:", err);
          setProfile(null);
        }
      } else {
        console.log("Auth State Changed: No User");
        setProfile(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Splash screen fallback
  useEffect(() => {
    const splashTimer = setTimeout(() => {
      setShowSplash(false);
    }, 1500);
    return () => clearTimeout(splashTimer);
  }, []);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // App Opening Delay for Skeleton
  useEffect(() => {
    if (loading) return;

    if (user) {
      setIsAppOpening(false);
    }
  }, [user, loading]);

  // Support Modal Listener
  useEffect(() => {
    const handleOpenSupport = () => setIsSupportOpen(true);
    window.addEventListener('open-support', handleOpenSupport);
    return () => window.removeEventListener('open-support', handleOpenSupport);
  }, []);

  // Real-time Data Subscriptions
  useEffect(() => {
    if (!user || !profile) {
      setTransactions([]);
      setProducts([]);
      setCustomers([]);
      return;
    }

    const unsubTxs = dataService.subscribeTransactions(user.uid, setTransactions);
    const unsubProducts = dataService.subscribeProducts(user.uid, setProducts);
    const unsubCustomers = dataService.subscribeCustomers(user.uid, setCustomers);
    const unsubRawMaterials = dataService.subscribeRawMaterials(user.uid, setRawMaterials);

    return () => {
      unsubTxs();
      unsubProducts();
      unsubCustomers();
      unsubRawMaterials();
    };
  }, [user, profile]);

  const { todayTxs, todaySales, todayExpenses, todayCOGS, totalPendingCredit } = React.useMemo(() => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const txs = transactions.filter(tx => tx && tx.date && typeof tx.date === 'string' && tx.date.startsWith(today));
      const sales = txs.filter(tx => tx.type === 'sale').reduce((sum, tx) => sum + (tx.amount || 0), 0);
      const expenses = txs.filter(tx => tx.type === 'expense').reduce((sum, tx) => sum + (tx.amount || 0), 0);
      const cogs = txs.filter(tx => tx.type === 'sale').reduce((sum, tx) => {
        const itemsCOGS = tx.items?.reduce((itemSum, item) => itemSum + (item.costPrice || 0) * item.quantity, 0) || 0;
        return sum + itemsCOGS;
      }, 0);
      const pendingCredit = transactions
        .filter(tx => tx && tx.type === 'sale' && tx.paymentMethod === 'credit' && tx.status === 'pending')
        .reduce((sum, tx) => sum + (tx.amount || 0), 0);
      return { todayTxs: txs, todaySales: sales, todayExpenses: expenses, todayCOGS: cogs, totalPendingCredit: pendingCredit };
    } catch (err) {
      console.error("Memo calculation error:", err);
      return { todayTxs: [], todaySales: 0, todayExpenses: 0, todayCOGS: 0, totalPendingCredit: 0 };
    }
  }, [transactions]);

  const recentTransactions = React.useMemo(() => todayTxs.slice(0, 5), [todayTxs]);

  // Initialize history push to catch back button
  useEffect(() => {
    window.history.pushState(null, '');
  }, []);

  // Smart Back Navigation Logic
  const handleBackNavigation = React.useCallback(() => {
    if (isQRModalOpen) {
      setIsQRModalOpen(false);
      setCurrentSale(null);
      return;
    }

    if (navigationStack.length > 0) {
      const newStack = [...navigationStack];
      const prevTab = newStack.pop();
      setNavigationStack(newStack);
      if (prevTab) setActiveTab(prevTab);
    } else if (activeTab !== 'home') {
      setActiveTab('home');
    } else {
      const now = Date.now();
      if (now - lastBackPressTime < 2000) {
        setIsExitModalOpen(true);
        setShowExitToast(false);
      } else {
        setLastBackPressTime(now);
        setShowExitToast(true);
        setTimeout(() => setShowExitToast(false), 2000);
      }
    }
  }, [navigationStack, activeTab, isQRModalOpen, lastBackPressTime]);

  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      // Prevent default back navigation
      window.history.pushState(null, '');
      handleBackNavigation();
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [handleBackNavigation]);

  const handleTabChange = React.useCallback((newTab: string) => {
    if (newTab === activeTab) return;
    setShowInventoryAddMenu(false);
    setNavigationStack(prev => [...prev, activeTab]);
    setActiveTab(newTab);
    if (newTab !== 'sales') setSalesInitialTab('new');
    if (newTab !== 'expenses') setExpensesInitialTab('new');
    if (newTab !== 'bills') setBillsInitialCategory('sales');
  }, [activeTab]);

  // Scroll to top on tab change
  useEffect(() => {
    window.scrollTo(0, 0);
    // Also scroll any main containers if they exist
    const main = document.querySelector('main');
    if (main) main.scrollTo(0, 0);
  }, [activeTab]);

  const handleLogin = React.useCallback(async (userData: any) => {
    setLoading(true);
    setUser(userData);
    try {
      const userProfile = await dataService.getProfile(userData.uid);
      if (userProfile) {
        setProfile(userProfile);
        if (userProfile.language) setLanguage(userProfile.language);
      } else {
        setProfile(null);
      }
    } catch (err) {
      console.error("Error fetching profile in handleLogin:", err);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleOnboardingComplete = React.useCallback(async (data: any) => {
    if (!user) return;
    try {
      const { ownerName, ...rest } = data;
      const newProfile: UserProfile = {
        uid: user.uid,
        name: ownerName || '',
        ...rest,
        createdAt: new Date().toISOString(),
        role: 'client'
      };
      await dataService.saveProfile(newProfile);
      setProfile(newProfile);
      if (data.language) setLanguage(data.language);
      setToast({ message: 'Profile setup complete!', type: 'success' });
    } catch (err: any) {
      console.error("Onboarding error:", err);
      setToast({ 
        message: err.message?.includes('permission-denied') 
          ? 'Permission denied. Please check database rules.' 
          : 'Failed to save profile. Please try again.', 
        type: 'error' 
      });
    }
  }, [user]);

  const handleUpdateProfile = React.useCallback(async (data: Partial<UserProfile>) => {
    if (!profile) return;
    const updated = { ...profile, ...data };
    await dataService.saveProfile(updated);
    setProfile(updated);
    if (data.language) setLanguage(data.language);
  }, [profile]);

  const handleAddRawMaterial = React.useCallback(async (materialData: Omit<RawMaterial, 'id' | 'userId'>) => {
    if (!user) return;
    const newMaterial: RawMaterial = {
      id: Math.random().toString(36).substr(2, 9),
      userId: user.uid,
      ...materialData,
      createdAt: new Date().toISOString()
    };
    await dataService.saveRawMaterial(newMaterial);
    setToast({ message: 'Raw material added', type: 'success' });
  }, [user]);

  const handleUpdateRawMaterial = React.useCallback(async (material: RawMaterial) => {
    await dataService.saveRawMaterial(material);
    setToast({ message: 'Raw material updated', type: 'success' });
  }, []);

  const handleDeleteRawMaterial = React.useCallback(async (id: string) => {
    if (!user) return;
    await dataService.deleteRawMaterial(user.uid, id);
    setToast({ message: 'Raw material deleted', type: 'success' });
  }, [user]);

  const handleLanguageChange = React.useCallback(async (lang: Language) => {
    setLanguage(lang);
    if (profile) {
      const updated = { ...profile, language: lang };
      await dataService.saveProfile(updated);
      setProfile(updated);
    }
  }, [profile]);

  const generateInvoice = React.useCallback((tx: Transaction) => {
    if (!profile) return;
    const doc = new jsPDF();
    const primaryColor = '#059669'; // Emerald 600
    
    // Header
    doc.setFillColor(primaryColor);
    doc.rect(0, 0, 210, 40, 'F');
    
    doc.setTextColor('#FFFFFF');
    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    doc.text(profile.shopName, 20, 25);
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(profile.address, 20, 32);
    doc.text(`Mobile: ${profile.mobile}`, 150, 32);

    // Invoice Info
    doc.setTextColor('#1f2937');
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text('INVOICE', 20, 60);
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Invoice No: ${tx.id.toUpperCase()}`, 20, 70);
    doc.text(`Date: ${new Date(tx.date).toLocaleDateString()}`, 20, 75);
    doc.text(`Payment: ${tx.paymentMethod?.toUpperCase() || 'CASH'}`, 20, 80);

    if (tx.customerName) {
      doc.setFont('helvetica', 'bold');
      doc.text('Bill To:', 140, 60);
      doc.setFont('helvetica', 'normal');
      doc.text(tx.customerName, 140, 65);
    }

    // Table Header
    doc.setFillColor('#f3f4f6');
    doc.rect(20, 90, 170, 10, 'F');
    doc.setFont('helvetica', 'bold');
    doc.text('Item Description', 25, 96.5);
    doc.text('Qty', 120, 96.5);
    doc.text('Price', 145, 96.5);
    doc.text('Total', 175, 96.5);

    // Items
    let y = 110;
    doc.setFont('helvetica', 'normal');
    if (tx.items && tx.items.length > 0) {
      tx.items.forEach(item => {
        doc.text(item.name, 25, y);
        doc.text(`${item.quantity} ${item.unit || ''}`, 120, y);
        doc.text(item.price.toLocaleString(), 145, y);
        doc.text((item.price * item.quantity).toLocaleString(), 175, y);
        y += 10;
      });
    } else {
      doc.text(tx.note || 'General Sale', 25, y);
      doc.text('1', 120, y);
      doc.text(tx.amount.toLocaleString(), 145, y);
      doc.text(tx.amount.toLocaleString(), 175, y);
      y += 10;
    }

    // Totals
    y += 10;
    doc.line(20, y, 190, y);
    y += 10;
    
    const subtotal = tx.items?.reduce((sum, i) => sum + (i.price * i.quantity), 0) || tx.amount + (tx.discount || 0) - (tx.gstAmount || 0);
    
    doc.text('Subtotal:', 140, y);
    doc.text(`Rs. ${subtotal.toLocaleString()}`, 175, y);

    if (tx.gstAmount) {
      y += 8;
      doc.text(`GST (${tx.gstPercentage}%):`, 140, y);
      doc.text(`+ Rs. ${tx.gstAmount.toLocaleString()}`, 175, y);
    }
    
    if (tx.discount) {
      y += 8;
      doc.setTextColor('#dc2626');
      doc.text('Discount:', 140, y);
      doc.text(`- Rs. ${tx.discount.toLocaleString()}`, 175, y);
      doc.setTextColor('#1f2937');
    }

    y += 10;
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Grand Total:', 130, y);
    doc.text(`Rs. ${tx.amount.toLocaleString()}`, 170, y);

    // Warranty & Notes
    y += 20;
    if (tx.warrantyMonths) {
      doc.setFontSize(10);
      doc.setFillColor('#ecfdf5');
      doc.rect(20, y, 170, 10, 'F');
      doc.setTextColor('#059669');
      doc.text(`WARRANTY: ${tx.warrantyMonths} Months Warranty Included`, 25, y + 6.5);
      y += 15;
    }

    if (tx.note && tx.items && tx.items.length > 0) {
      doc.setFontSize(10);
      doc.setTextColor('#4b5563');
      doc.setFont('helvetica', 'bold');
      doc.text('Notes:', 20, y);
      doc.setFont('helvetica', 'normal');
      doc.text(tx.note, 20, y + 5, { maxWidth: 170 });
      y += 15;
    }

    // Signature
    doc.setTextColor('#1f2937');
    if (profile.signature && profile.signature.startsWith('data:image')) {
      y += 20;
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text('Authorized by', 105, y, { align: 'center' });
      try {
        doc.addImage(profile.signature, 'PNG', 85, y + 2, 40, 20);
      } catch (e) {
        console.error("Failed to add signature to PDF", e);
      }
    }

    // Footer
    doc.setFontSize(10);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor('#9ca3af');
    doc.text('Thank you for shopping with us!', 105, 250, { align: 'center' });
    
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(primaryColor);
    doc.text('Powered by Smart Dukaan', 105, 260, { align: 'center' });

    try {
      doc.save(`invoice_${tx.id}.pdf`);
    } catch (saveErr) {
      console.error("Failed to save PDF:", saveErr);
      setToast({ message: "Failed to download PDF. Please try again.", type: 'error' });
    }
  }, [profile]);

  const printToThermalPrinter = React.useCallback(async (tx: Transaction) => {
    if (!profile) return;
    
    if (!usbPrinter) {
      setToast({ message: "Please connect a USB Thermal Printer in Settings.", type: 'error' });
      setActiveTab('settings');
      return;
    }

    try {
      const printerService = new USBPrinterService(usbPrinter);
      const receiptData = USBPrinterService.generateReceipt(tx, profile);
      await printerService.print(receiptData);
      setToast({ message: "Printing successful!", type: 'success' });
    } catch (err) {
      console.error("Printing failed:", err);
      setToast({ message: "Printing failed. Check printer connection.", type: 'error' });
    }
  }, [profile, usbPrinter]);

  const shareInvoiceViaWhatsApp = React.useCallback(async (tx: Transaction) => {
    if (!profile) return;
    
    try {
      const text = `*Invoice from ${profile.shopName}*\n` +
                   `Invoice #: ${tx.id.toUpperCase()}\n` +
                   `Date: ${new Date(tx.date).toLocaleDateString()}\n` +
                   `Amount: *Rs. ${tx.amount.toLocaleString()}*\n\n` +
                   `Items:\n` +
                   (tx.items?.map(i => `- ${i.name}: ${i.quantity} x ${i.price}`).join('\n') || 'General Sale') +
                   `\n\nThank you for shopping with us!`;

      const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
      
      // Try navigator.share first if supported (for image sharing)
      const element = document.getElementById(`digital-invoice-${tx.id}`);
      if (element && navigator.share && typeof navigator.canShare === 'function') {
        try {
          const originalStyle = element.style.cssText;
          element.style.cssText = "position: fixed; left: 0; top: 0; visibility: visible; z-index: 9999; background: white; width: 400px;";
          const dataUrl = await htmlToImage.toPng(element, { backgroundColor: '#ffffff', pixelRatio: 2 });
          element.style.cssText = originalStyle;

          const res = await fetch(dataUrl);
          const blob = await res.blob();
          const file = new File([blob], `invoice_${tx.id}.png`, { type: 'image/png' });

          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              files: [file],
              title: `Invoice from ${profile.shopName}`,
              text: text
            });
            return;
          }
        } catch (shareErr) {
          console.warn("Navigator share failed, falling back to link", shareErr);
        }
      }

      // Fallback to direct WhatsApp link
      window.open(whatsappUrl, '_blank');
    } catch (err) {
      console.error("Sharing failed:", err);
      setToast({ message: "Sharing failed. Please try again.", type: 'error' });
    }
  }, [profile]);

  const handleAddProduct = React.useCallback(async (data: Omit<Product, 'id' | 'userId'>) => {
    if (!user) return;
    const newProduct: Product = {
      id: Math.random().toString(36).substr(2, 9),
      userId: user.uid,
      ...data
    };
    await dataService.saveProduct(newProduct);
  }, [user]);

  const handleDeleteProduct = React.useCallback(async (id: string) => {
    if (!user) return;
    await dataService.deleteProduct(user.uid, id);
  }, [user]);

  const handleUpdateProduct = React.useCallback(async (product: Product) => {
    await dataService.saveProduct(product);
  }, []);

  const confirmSale = React.useCallback(async (tx: Transaction) => {
    console.log("Confirming Sale - Transaction Data:", tx);
    if (!user) {
      console.error("Confirm Sale Error: No user logged in");
      return;
    }
    try {
      await dataService.addTransaction(tx);
      console.log("Transaction saved successfully to RTDB");
      
      // Update stock
      if (tx.items) {
        console.log("Updating stock for items:", tx.items.length);
        for (const item of tx.items) {
          const product = products.find(p => p.id === item.productId);
          if (product) {
            console.log(`Updating stock for product ${product.name}: ${product.stock} -> ${product.stock - item.quantity}`);
            await dataService.saveProduct({
              ...product,
              stock: Math.max(0, product.stock - item.quantity)
            });
          } else {
            console.warn(`Product not found for ID: ${item.productId}`);
          }
        }
      }
      
      // Generate invoice
      console.log("Generating invoice...");
      // Removed automatic download on sale creation as per user request
      // generateInvoice(tx);
      setIsQRModalOpen(false);
      setCurrentSale(null);
      setToast({
        message: t.saleConfirmed,
        type: 'success'
      });
    } catch (error) {
      console.error('Failed to confirm sale:', error);
      setToast({
        message: 'Failed to save sale. Please check your connection.',
        type: 'error'
      });
      throw error; // Re-throw to be caught by handleQRPaymentDone or confirmAndProcessSale
    }
  }, [user, products, generateInvoice, t.saleConfirmed]);

  const handleAddSale = React.useCallback(async (data: { 
    amount: number; 
    customerName: string; 
    customerMobile?: string;
    note: string; 
    items: TransactionItem[]; 
    discount: number;
    gstPercentage?: number;
    gstAmount?: number;
    warrantyMonths?: number;
    paymentMethod: PaymentMethod;
    source?: 'app' | 'device';
  }) => {
    if (!user) return;
    
    try {
      const newTx: Transaction = {
        id: Math.random().toString(36).substr(2, 9),
        userId: user.uid,
        type: 'sale',
        amount: data.amount,
        date: new Date().toISOString(),
        customerName: data.customerName || `Customer ${data.customerMobile?.slice(-4) || ''}`,
        customerMobile: data.customerMobile,
        note: data.note,
        items: data.items,
        discount: data.discount,
        gstPercentage: data.gstPercentage,
        gstAmount: data.gstAmount,
        warrantyMonths: data.warrantyMonths,
        paymentMethod: data.paymentMethod,
        source: data.source || 'app',
        status: data.paymentMethod === 'credit' ? 'pending' : 'completed'
      };

      if (data.customerName || data.customerMobile) {
        const existingCustomer = customers.find(c => 
          (data.customerMobile && c.mobile === data.customerMobile) || 
          (data.customerName && c.name.toLowerCase() === data.customerName.toLowerCase())
        );

        if (existingCustomer) {
          await dataService.saveCustomer({
            ...existingCustomer,
            name: data.customerName || existingCustomer.name,
            mobile: data.customerMobile || existingCustomer.mobile,
            totalSpent: existingCustomer.totalSpent + data.amount,
            creditAmount: (existingCustomer.creditAmount || 0) + (data.paymentMethod === 'credit' ? data.amount : 0),
            lastVisit: new Date().toISOString()
          });
        } else {
          const nextNumericId = customers.length > 0 
            ? Math.max(...customers.map(c => c.numericId || 0)) + 1 
            : 1;

          const newCustomer: Customer = {
            id: Math.random().toString(36).substr(2, 9),
            userId: user.uid,
            numericId: nextNumericId,
            name: data.customerName || `Customer ${data.customerMobile?.slice(-4) || ''}`,
            mobile: data.customerMobile || '',
            totalSpent: data.amount,
            creditAmount: data.paymentMethod === 'credit' ? data.amount : 0,
            lastVisit: new Date().toISOString(),
            joinDate: new Date().toISOString()
          };
          await dataService.saveCustomer(newCustomer);
        }
      }

      if (data.paymentMethod === 'online') {
        setCurrentSale(newTx);
        setIsQRModalOpen(true);
      } else {
        await confirmSale(newTx);
      }
    } catch (error) {
      console.error('Failed to process sale:', error);
      setToast({
        message: 'Failed to process sale. Please try again.',
        type: 'error'
      });
    }
  }, [user, customers, confirmSale]);

  // Calculator Integration
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (typeof event.data === 'string' && event.data.startsWith('SALE:')) {
        const amountStr = event.data.split(':')[1];
        const amount = parseFloat(amountStr);
        if (!isNaN(amount) && amount > 0) {
          handleAddSale({
            amount,
            customerName: '',
            note: 'Calculator Sale',
            items: [],
            discount: 0,
            paymentMethod: 'online',
            source: 'device'
          });
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [handleAddSale]);

  const handleAddExpense = React.useCallback(async (data: { 
    amount: number; 
    category: string; 
    note: string;
    isRecurring?: boolean;
    frequency?: 'weekly' | 'monthly' | 'yearly';
  }) => {
    if (!user) return;
    
    let nextRecurringDate: string | undefined;
    if (data.isRecurring && data.frequency) {
      const d = new Date();
      if (data.frequency === 'weekly') d.setDate(d.getDate() + 7);
      else if (data.frequency === 'monthly') d.setMonth(d.getMonth() + 1);
      else if (data.frequency === 'yearly') d.setFullYear(d.getFullYear() + 1);
      nextRecurringDate = d.toISOString();
    }

    const newTx: Transaction = {
      id: Math.random().toString(36).substr(2, 9),
      userId: user.uid,
      type: 'expense',
      amount: data.amount,
      date: new Date().toISOString(),
      category: data.category,
      note: data.note,
      source: 'app',
      isRecurring: data.isRecurring,
      frequency: data.frequency,
      nextRecurringDate
    };
    await dataService.addTransaction(newTx);
    setToast({ message: 'Expense added successfully', type: 'success' });
  }, [user]);

  const handleReturnItem = React.useCallback(async (transactionId: string, itemIndex: number) => {
    const tx = transactions.find(t => t.id === transactionId);
    if (!tx || !tx.items) return;

    const item = tx.items[itemIndex];
    if (item.isReturned) return;

    const itemTotal = item.price * item.quantity;
    
    // Update stock
    const product = products.find(p => p.id === item.productId);
    if (product) {
      await dataService.saveProduct({ ...product, stock: product.stock + item.quantity });
    }

    // Update customer
    if (tx.customerMobile) {
      const customer = customers.find(c => c.mobile === tx.customerMobile);
      if (customer) {
        await dataService.saveCustomer({
          ...customer,
          totalSpent: customer.totalSpent - itemTotal,
          creditAmount: tx.paymentMethod === 'credit' ? Math.max(0, customer.creditAmount - itemTotal) : customer.creditAmount
        });
      }
    }

    const newItems = [...(tx.items || [])];
    newItems[itemIndex] = { ...newItems[itemIndex], isReturned: true };
    await dataService.updateTransaction({
      ...tx,
      amount: tx.amount - itemTotal,
      items: newItems
    });
  }, [transactions, products, customers]);

  const handleReturnSale = React.useCallback(async (transactionId: string) => {
    const tx = transactions.find(t => t.id === transactionId);
    if (!tx || tx.isReturned) return;

    // Update stock for all items
    if (tx.items) {
      for (const item of tx.items) {
        if (!item.isReturned) {
          const product = products.find(p => p.id === item.productId);
          if (product) {
            await dataService.saveProduct({ ...product, stock: product.stock + item.quantity });
          }
        }
      }
    }

    // Update customer
    if (tx.customerMobile || tx.customerId) {
      const customer = customers.find(c => (tx.customerId && c.id === tx.customerId) || (tx.customerMobile && c.mobile === tx.customerMobile));
      if (customer) {
        await dataService.saveCustomer({
          ...customer,
          totalSpent: Math.max(0, customer.totalSpent - tx.amount),
          creditAmount: tx.paymentMethod === 'credit' ? Math.max(0, (customer.creditAmount || 0) - tx.amount) : customer.creditAmount
        });
      }
    }

    await dataService.updateTransaction({
      ...tx,
      isReturned: true,
      items: tx.items?.map(item => ({ ...item, isReturned: true }))
    });
  }, [transactions, products, customers]);

  const handleCollectCredit = React.useCallback(async (customerMobile: string, amount: number, method: 'cash' | 'online') => {
    if (!user) return;

    const collectionTx: Transaction = {
      id: Math.random().toString(36).substr(2, 9),
      userId: user.uid,
      type: 'credit_collection',
      amount: amount,
      date: new Date().toISOString(),
      customerMobile: customerMobile,
      paymentMethod: method,
      status: 'completed',
      note: `Credit Collection - ${method.toUpperCase()}`
    };

    await dataService.addTransaction(collectionTx);

    // Update pending transactions
    const pendingTxs = transactions.filter(tx => tx.customerMobile === customerMobile && tx.status === 'pending');
    for (const tx of pendingTxs) {
      await dataService.updateTransaction({
        ...tx,
        status: 'collected',
        collectedDate: new Date().toISOString(),
        collectedMethod: method
      });
    }

    const customer = customers.find(c => c.mobile === customerMobile);
    if (customer) {
      await dataService.saveCustomer({ ...customer, creditAmount: Math.max(0, (customer.creditAmount || 0) - amount) });
    }
  }, [user, transactions, customers]);

  const handleAddCustomer = React.useCallback(async (customerData: Partial<Customer>) => {
    if (!user) return;
    try {
      if (customerData.id) {
        // Update existing customer
        const existing = customers.find(c => c.id === customerData.id);
        if (existing) {
          const updatedCustomer: Customer = {
            ...existing,
            name: customerData.name || existing.name,
            mobile: customerData.mobile || existing.mobile,
            type: customerData.type || existing.type,
          };
          await dataService.saveCustomer(updatedCustomer);
          setToast({ message: 'Customer updated successfully', type: 'success' });
          return;
        }
      }

      const nextNumericId = customers.length > 0 
        ? Math.max(...customers.map(c => c.numericId || 0)) + 1 
        : 1;

      const newCustomer: Customer = {
        id: Math.random().toString(36).substr(2, 9),
        userId: user.uid,
        numericId: nextNumericId,
        name: customerData.name || '',
        mobile: customerData.mobile || '',
        type: customerData.type || 'customer',
        totalSpent: 0,
        creditAmount: 0,
        lastVisit: new Date().toISOString()
      };
      await dataService.saveCustomer(newCustomer);
      setToast({ message: 'Customer added successfully', type: 'success' });
    } catch (err) {
      setToast({ message: 'Failed to save customer', type: 'error' });
    }
  }, [user, customers]);

  const handleVoiceConfirm = React.useCallback(async (entries: ParsedVoiceEntry[]) => {
    if (!user) return;
    
    for (const entry of entries) {
      if (entry.type === 'cashIn') {
        const newTx: Transaction = {
          id: Math.random().toString(36).substr(2, 9),
          userId: user.uid,
          type: 'sale',
          amount: entry.amount || 0,
          date: new Date().toISOString(),
          note: `[Voice Cash In] ${entry.note}`,
          paymentMethod: 'cash',
          status: 'completed'
        };
        await dataService.addTransaction(newTx);
      } else if (entry.type === 'restock') {
        if (entry.productId) {
          const product = products.find(p => p.id === entry.productId);
          if (product) {
            await dataService.saveProduct({
              ...product,
              stock: (product.stock || 0) + entry.quantity
            });
            setToast({ message: `Restocked ${entry.quantity} ${product.name}`, type: 'success' });
          }
        } else if (entry.productName) {
          setActiveTab('inventory');
          setShowInventoryAddMenu(true);
          setToast({ message: `Product "${entry.productName}" not found. Please add it to inventory first.`, type: 'error' });
        }
      } else if (entry.type === 'sale') {
        if (entry.productId) {
          const product = products.find(p => p.id === entry.productId);
          if (product) {
            // Check stock limit
            if (product.stock < entry.quantity) {
              setToast({ message: `Stock limit crossed for ${product.name}. Available: ${product.stock}`, type: 'error' });
              continue;
            }

            const newTx: Transaction = {
              id: Math.random().toString(36).substr(2, 9),
              userId: user.uid,
              type: 'sale',
              amount: entry.amount || (product.price * entry.quantity),
              date: new Date().toISOString(),
              note: `[Voice Sale] ${entry.note}`,
              paymentMethod: 'cash',
              status: 'completed',
              items: [{
                productId: entry.productId,
                name: product.name,
                quantity: entry.quantity,
                price: product.price,
                unit: product.unit || 'piece'
              }]
            };
            await dataService.addTransaction(newTx);

            // Update stock
            await dataService.saveProduct({
              ...product,
              stock: Math.max(0, product.stock - entry.quantity)
            });
            setToast({ message: `Sold ${entry.quantity} ${product.name}`, type: 'success' });
          }
        } else if (entry.productName) {
          setActiveTab('inventory');
          setShowInventoryAddMenu(true);
          setToast({ message: `Product "${entry.productName}" not found. Cannot create sale.`, type: 'error' });
        }
      } else if (entry.type === 'expense') {
        const newTx: Transaction = {
          id: Math.random().toString(36).substr(2, 9),
          userId: user.uid,
          type: 'expense',
          amount: entry.amount || 0,
          date: new Date().toISOString(),
          note: `[Voice Expense] ${entry.note}`,
          paymentMethod: 'cash',
          status: 'completed'
        };
        await dataService.addTransaction(newTx);
        setToast({ message: `Expense of ₹${entry.amount} recorded`, type: 'success' });
      }
    }
    setIsVoiceInputOpen(false);
  }, [user, products]);

  const handleBarcodeScan = React.useCallback(async (barcode: string) => {
    const scannedBarcode = String(barcode).trim();
    if (barcodeScannerContext === 'inventory_form') {
      window.dispatchEvent(new CustomEvent('barcode-scanned', { detail: scannedBarcode }));
      setIsBarcodeScannerOpen(false);
    } else {
      const product = products.find(p => 
        (p.barcode && String(p.barcode).trim() === scannedBarcode) || 
        (p.id && String(p.id).trim() === scannedBarcode) ||
        (p.qrCode && String(p.qrCode).trim() === scannedBarcode)
      );
      if (product) {
        // EXISTING PRODUCT: Increment stock by 1
        const updatedProduct = { ...product, stock: (product.stock || 0) + 1 };
        await handleUpdateProduct(updatedProduct);
        
        // Show "Stock Updated (+1)" toast
        setToast({
          message: `${product.name}: ${t.stockUpdated} (+1)`,
          type: 'success'
        });
        // Keep scanner open for more scans if it's an existing product
      } else {
        // NEW PRODUCT: Show error toast and keep scanner open or close it
        setToast({
          message: t.productNotFound,
          type: 'error'
        });
      }
    }
    setBarcodeScannerContext('general');
  }, [products, barcodeScannerContext, handleUpdateProduct, t, setActiveTab]);

  const handleQRPaymentDone = React.useCallback(async () => {
    if (!isQRModalOpen) return;

    if (!currentSale) {
      // This is a generic QR from Quick Actions
      setIsQRModalOpen(false);
      return;
    }

    try {
      await confirmSale(currentSale);
    } catch (error) {
      console.error('QR Payment confirmation failed:', error);
      // Error is handled in confirmSale via toast
      throw error; // Re-throw for QRModal to handle
    }
  }, [isQRModalOpen, currentSale, confirmSale]);

  const handleLogout = React.useCallback(async () => {
    setUser(null);
    setProfile(null);
    setTransactions([]);
    setProducts([]);
    setCustomers([]);
    setToast({ message: 'Logged out successfully', type: 'success' });
  }, []);

  // Recurring Expenses Processing
  useEffect(() => {
    if (!user || transactions.length === 0) return;

    const processRecurring = async () => {
      const now = new Date();
      const recurringExpenses = transactions.filter(tx => 
        tx.type === 'expense' && 
        tx.isRecurring && 
        tx.nextRecurringDate && 
        new Date(tx.nextRecurringDate) <= now
      );

      if (recurringExpenses.length === 0) return;

      for (const tx of recurringExpenses) {
        const nextD = new Date(tx.nextRecurringDate!);
        if (tx.frequency === 'weekly') nextD.setDate(nextD.getDate() + 7);
        else if (tx.frequency === 'monthly') nextD.setMonth(nextD.getMonth() + 1);
        else if (tx.frequency === 'yearly') nextD.setFullYear(nextD.getFullYear() + 1);
        
        const newTx: Transaction = {
          ...tx,
          id: Math.random().toString(36).substr(2, 9),
          date: tx.nextRecurringDate!,
          nextRecurringDate: nextD.toISOString(),
          createdAt: new Date().toISOString()
        };

        // Save new instance
        await dataService.addTransaction(newTx);

        // Update original to not be the recurring template anymore
        await dataService.addTransaction({
          ...tx,
          isRecurring: false,
          nextRecurringDate: undefined
        });
      }
      setToast({ message: 'Recurring expenses updated', type: 'success' });
    };

    const timer = setTimeout(processRecurring, 2000); // Delay processing to ensure state is settled
    return () => clearTimeout(timer);
  }, [user, transactions.length]);

  const handleResetData = React.useCallback(async () => {
    if (!user) return;
    try {
      await dataService.resetData(user.uid);
      setProfile(null);
      setTransactions([]);
      setProducts([]);
      setCustomers([]);
      setToast({ message: 'Data reset successfully', type: 'success' });
      // Reload to re-initialize default profile or go to onboarding
      window.location.reload();
    } catch (err) {
      setToast({ message: 'Failed to reset data', type: 'error' });
    }
  }, [user]);

  const salesHistory = React.useMemo(() => transactions.filter(tx => tx.type === 'sale'), [transactions]);
  const expenseHistory = React.useMemo(() => transactions.filter(tx => tx.type === 'expense'), [transactions]);

  const handleVoiceEntry = React.useCallback(() => {
    if (activeTab === 'inventory') {
      setShowInventoryAddMenu(prev => !prev);
      return;
    }
    const hasSeenTutorial = localStorage.getItem('hasSeenVoiceTutorial');
    if (!hasSeenTutorial) {
      setIsVoiceTutorialOpen(true);
    } else {
      setIsVoiceInputOpen(true);
    }
  }, [activeTab]);

  if (showSplash) {
    return <SplashScreen onFinish={() => setShowSplash(false)} />;
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-50">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-emerald-600 border-t-transparent"></div>
          <p className="text-sm font-medium text-zinc-500">Verifying your account...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Auth onSuccess={handleLogin} language={language} />;
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-zinc-50">
        <AnimatePresence>
          {toast && (
            <div className="fixed top-4 left-1/2 z-[100] -translate-x-1/2">
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className={cn(
                  "rounded-full px-6 py-3 font-bold text-white shadow-lg backdrop-blur-md",
                  toast.type === 'success' ? "bg-emerald-600/90" : "bg-rose-600/90"
                )}
              >
                {toast.message}
              </motion.div>
            </div>
          )}
        </AnimatePresence>
        <Onboarding 
          onComplete={handleOnboardingComplete} 
        />
      </div>
    );
  }

  if (isAppOpening && activeTab === 'home') {
    return <SkeletonLoader />;
  }

  return (
    <>
      <Layout 
      activeTab={activeTab} 
      onTabChange={handleTabChange} 
      onVoiceEntry={handleVoiceEntry}
      language={language}
      showInventoryAddMenu={showInventoryAddMenu}
      onCloseAddMenu={() => setShowInventoryAddMenu(false)}
      hideNav={['bills', 'sales', 'expenses', 'printer', 'raw_materials', 'bluetooth_connection', 'printer_connection'].includes(activeTab)}
    >
      <div className="motion-gpu">
        <AnimatePresence>
          {toast && (
            <div className="fixed top-4 left-1/2 z-[100] -translate-x-1/2">
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className={cn(
                  "rounded-full px-6 py-3 font-bold text-white shadow-lg backdrop-blur-md",
                  toast.type === 'success' ? "bg-emerald-600/90" : "bg-rose-600/90"
                )}
              >
                {toast.message}
              </motion.div>
            </div>
          )}
        </AnimatePresence>
        {activeTab === 'home' && (
          <Dashboard
            language={language}
            todaySales={todaySales}
            todayExpenses={todayExpenses}
            todayCOGS={todayCOGS}
            totalPendingCredit={totalPendingCredit}
            onNewSale={() => handleTabChange('sales')}
            onAddExpense={() => handleTabChange('expenses')}
            onViewReports={() => handleTabChange('reports')}
            onGenerateQR={() => setIsQRModalOpen(true)}
            onViewInventory={() => handleTabChange('inventory')}
            onViewSalesHistory={() => {
              setSalesInitialTab('history');
              handleTabChange('sales');
            }}
            onViewExpensesHistory={() => {
              setExpensesInitialTab('history');
              handleTabChange('expenses');
            }}
            onViewBills={(category) => {
              if (category) setBillsInitialCategory(category);
              handleTabChange('bills');
            }}
            onVoiceEntry={handleVoiceEntry}
            recentTransactions={recentTransactions}
            products={products}
            shopName={profile.shopName}
            dailySalesGoal={profile.dailySalesGoal}
          />
        )}
        {activeTab === 'sales' && (
          <Sales 
            language={language}
            products={products}
            customers={customers}
            onAddSale={handleAddSale} 
            onDownloadInvoice={generateInvoice}
            onShareInvoice={shareInvoiceViaWhatsApp}
            onPrintInvoice={printToThermalPrinter}
            onProductNotFound={(barcode) => {
              setInventoryInitialBarcode(barcode);
              setActiveTab('inventory');
              setShowInventoryAddMenu(true);
            }}
            salesHistory={salesHistory} 
            userProfile={profile}
            connectedDevice={bluetoothDevice}
            connectedPrinter={usbPrinter}
            initialTab={salesInitialTab}
            onBack={() => handleBackNavigation()}
          />
        )}
        {activeTab === 'inventory' && (
          <Inventory
            language={language}
            products={products}
            onAddProduct={handleAddProduct}
            onDeleteProduct={handleDeleteProduct}
            onUpdateProduct={handleUpdateProduct}
            showAddMenu={showInventoryAddMenu}
            initialBarcode={inventoryInitialBarcode}
            onCloseAddMenu={() => {
              setShowInventoryAddMenu(false);
              setInventoryInitialBarcode(null);
            }}
            onBarcodeScan={() => {
              setBarcodeScannerContext('inventory_form');
              setIsBarcodeScannerOpen(true);
            }}
            setToast={setToast}
          />
        )}
        {activeTab === 'customers' && (
          <Customers
            language={language}
            customers={customers}
            transactions={transactions}
            totalPendingCredit={totalPendingCredit}
            onCollectCredit={handleCollectCredit}
            onReturnItem={handleReturnItem}
            onReturnSale={handleReturnSale}
            onAddCustomer={handleAddCustomer}
            onAddSale={handleAddSale}
            upiId={profile.upiId}
            shopName={profile.shopName}
            onBack={() => handleBackNavigation()}
          />
        )}
        {activeTab === 'expenses' && (
          <Expenses 
            language={language}
            onAddExpense={handleAddExpense} 
            expenseHistory={expenseHistory} 
            initialTab={expensesInitialTab}
            onBack={() => handleBackNavigation()}
          />
        )}
        {activeTab === 'bills' && (
          <Bills
            language={language}
            transactions={transactions}
            userProfile={profile}
            onDownloadInvoice={generateInvoice}
            onShareInvoice={shareInvoiceViaWhatsApp}
            onPrintInvoice={printToThermalPrinter}
            initialCategory={billsInitialCategory}
            onBack={() => handleBackNavigation()}
          />
        )}
        {activeTab === 'reports' && (
          <Reports 
            transactions={transactions} 
            language={language} 
            usbPrinter={usbPrinter}
            userProfile={profile}
            onDownloadInvoice={generateInvoice}
            onShareInvoice={shareInvoiceViaWhatsApp}
            onPrintInvoice={printToThermalPrinter}
          />
        )}
        {activeTab === 'settings' && (
          <Settings 
            language={language}
            onLanguageChange={handleLanguageChange}
            userProfile={profile} 
            onLogout={handleLogout} 
            onResetData={handleResetData}
            onUpdateProfile={handleUpdateProfile}
            onDeviceConnected={(device) => {
              setBluetoothDevice(device);
              // If connected, we stay in printer setup or go back
            }}
            connectedDevice={bluetoothDevice}
            onPrinterConnected={(device) => {
              setUsbPrinter(device);
              if (device) setActiveTab('printer_connection');
            }}
            connectedPrinter={usbPrinter}
            onTabChange={handleTabChange}
          />
        )}
        {activeTab === 'raw_materials' && (
          <RawMaterials
            materials={rawMaterials}
            onAddMaterial={handleAddRawMaterial}
            onDeleteMaterial={handleDeleteRawMaterial}
            onUpdateMaterial={handleUpdateRawMaterial}
            language={language}
            onBack={() => handleBackNavigation()}
          />
        )}
        {activeTab === 'printer_connection' && (
          <PrinterSetup
            onBack={() => handleBackNavigation()}
            usbPrinter={usbPrinter}
            setUsbPrinter={setUsbPrinter}
            bluetoothDevice={bluetoothDevice}
            setBluetoothDevice={setBluetoothDevice}
          />
        )}
      </div>
    </Layout>

    <QRModal
      isOpen={isQRModalOpen}
      onClose={() => {
        setIsQRModalOpen(false);
        setCurrentSale(null);
      }}
      amount={currentSale?.amount || 0}
      upiId={profile.upiId}
      shopName={profile.shopName}
      onPaymentDone={handleQRPaymentDone}
      language={language}
    />

    <ExitModal 
      isOpen={isExitModalOpen}
      onClose={() => setIsExitModalOpen(false)}
      onConfirm={() => window.close()}
      language={language}
    />

    <AnimatePresence>
      {isVoiceTutorialOpen && (
        <VoiceTutorial
          language={language}
          onClose={() => setIsVoiceTutorialOpen(false)}
          onFinish={() => {
            localStorage.setItem('hasSeenVoiceTutorial', 'true');
            setIsVoiceTutorialOpen(false);
            setIsVoiceInputOpen(true);
          }}
        />
      )}
      {isVoiceInputOpen && (
        <VoiceInput
          language={language}
          products={products}
          initialTranscript={voiceInitialTranscript}
          onClose={() => {
            setIsVoiceInputOpen(false);
            setVoiceInitialTranscript('');
          }}
          onConfirm={(entries) => {
            handleVoiceConfirm(entries);
            setVoiceInitialTranscript('');
          }}
        />
      )}
      {isBarcodeScannerOpen && (
        <BarcodeScanner
          language={language}
          onClose={() => setIsBarcodeScannerOpen(false)}
          onScan={handleBarcodeScan}
        />
      )}
    </AnimatePresence>

    {/* Support Modal */}
    <AnimatePresence>
      {isSupportOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSupportOpen(false)}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-[320px] overflow-hidden rounded-[32px] bg-white p-6 shadow-2xl"
          >
            <div className="mb-6 flex items-start justify-between">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                  <Headset size={24} strokeWidth={1.5} />
                </div>
                <div>
                  <h2 className="text-base font-black text-zinc-900 leading-tight">{t.supportOptions}</h2>
                  <p className="text-xs font-medium text-zinc-500">{t.howCanWeHelp}</p>
                </div>
              </div>
              <button
                onClick={() => setIsSupportOpen(false)}
                className="rounded-full p-2 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-3">
              <button
                onClick={() => {
                  window.open('https://wa.me/919876543210', '_blank');
                  setIsSupportOpen(false);
                }}
                className="group flex w-full items-center gap-4 rounded-2xl bg-zinc-50 p-4 transition-all hover:bg-emerald-50 active:scale-[0.98]"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 group-hover:bg-emerald-200 transition-colors">
                  <MessageSquare size={20} />
                </div>
                <div className="flex-1 text-left">
                  <h3 className="text-sm font-bold text-zinc-900">{t.startLiveChat}</h3>
                  <p className="text-[10px] font-medium text-zinc-500">{t.chatWithSupport}</p>
                </div>
                <ChevronRight size={16} className="text-zinc-300 group-hover:text-emerald-400 transition-colors" />
              </button>

              <button
                onClick={() => {
                  setIsSupportOpen(false);
                }}
                className="group flex w-full items-center gap-4 rounded-2xl bg-zinc-50 p-4 transition-all hover:bg-blue-50 active:scale-[0.98]"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-600 group-hover:bg-blue-200 transition-colors">
                  <HelpCircle size={20} />
                </div>
                <div className="flex-1 text-left">
                  <h3 className="text-sm font-bold text-zinc-900">{t.viewFaqs}</h3>
                  <p className="text-[10px] font-bold text-zinc-500">{t.findAnswers}</p>
                </div>
                <ChevronRight size={16} className="text-zinc-300 group-hover:text-blue-400 transition-colors" />
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>

    {/* Toast notification */}
    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 50, scale: 0.9 }}
          className={cn(
            "fixed bottom-24 left-1/2 z-[150] -translate-x-1/2 flex items-center gap-3 rounded-2xl px-6 py-4 shadow-2xl backdrop-blur-md min-w-[300px]",
            toast.type === 'success' ? "bg-emerald-600/95 text-white" : "bg-rose-600/95 text-white"
          )}
        >
          {toast.type === 'success' ? <ShieldCheck size={20} /> : <AlertCircle size={20} />}
          <span className="text-sm font-bold tracking-tight">{toast.message}</span>
        </motion.div>
      )}
    </AnimatePresence>

    <AnimatePresence>
      {showExitToast && (
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 50 }}
          className="fixed bottom-24 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-zinc-800 px-6 py-3 text-sm font-medium text-white shadow-xl"
        >
          Press back again to exit
        </motion.div>
      )}
    </AnimatePresence>

    {/* Hidden Invoices for sharing/printing */}
    <div className="fixed -left-[9999px] top-0 opacity-0 pointer-events-none">
      {transactions.filter(tx => tx.type === 'sale').map((tx, idx) => (
        <div key={`hidden-invoice-${tx.id}-${idx}`}>
          <ThermalInvoicePreview transaction={tx} profile={profile} />
          <DigitalInvoice transaction={tx} profile={profile} />
        </div>
      ))}
    </div>
  </>
);
}
