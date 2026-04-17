import React, { useState, useEffect } from 'react';
import { Bluetooth, Usb, ArrowLeft, Printer, CheckCircle2, AlertCircle, RefreshCw, X, ShieldCheck, Power, Settings2, FileText, Wifi, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../utils/cn';
import { USBPrinterService } from '../services/usbPrinterService';

interface PrinterSetupProps {
  onBack: () => void;
  usbPrinter: USBDevice | null;
  setUsbPrinter: (device: USBDevice | null) => void;
  bluetoothDevice: any;
  setBluetoothDevice: (device: any) => void;
}

export const PrinterSetup = ({ 
  onBack, 
  usbPrinter, 
  setUsbPrinter, 
  bluetoothDevice, 
  setBluetoothDevice 
}: PrinterSetupProps) => {
  const [activeMode, setActiveMode] = useState<'usb' | 'bluetooth' | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanningType, setScanningType] = useState<'usb' | 'bluetooth' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isUsbSupported, setIsUsbSupported] = useState(true);
  const [printDensity, setPrintDensity] = useState<'light' | 'normal' | 'dark'>('normal');
  const [paperSize, setPaperSize] = useState<'58mm' | '80mm'>('58mm');
  const [isTestPrinting, setIsTestPrinting] = useState(false);

  useEffect(() => {
    if (!navigator.usb) {
      setIsUsbSupported(false);
    }
  }, []);

  const connectUsbPrinter = async () => {
    setScanningType('usb');
    setIsScanning(true);
    setError(null);
    try {
      if (!navigator.usb) throw new Error("USB not supported in this browser");
      const device = await navigator.usb.requestDevice({ filters: [] });
      
      await device.open();
      if (device.configuration === null) {
        await device.selectConfiguration(1);
      }
      await device.claimInterface(0);
      
      setUsbPrinter(device);
      setActiveMode('usb');
    } catch (err: any) {
      // Don't show error if user cancels or no device selected
      if (err.name === 'NotFoundError' || err.name === 'AbortError' || err.message.includes('No device selected') || err.message.includes('cancelled')) {
        console.log("Connection cancelled by user");
        return;
      }
      console.error("USB Error:", err);
      setError(err.message || "Failed to connect USB printer");
    } finally {
      setIsScanning(false);
      setScanningType(null);
    }
  };

  const connectBluetoothPrinter = async () => {
    setScanningType('bluetooth');
    setIsScanning(true);
    setError(null);
    try {
      const nav = navigator as any;
      if (!nav.bluetooth) throw new Error("Bluetooth not supported in this browser");

      const device = await nav.bluetooth.requestDevice({
        filters: [
          { namePrefix: 'Veer' },
          { namePrefix: 'SEZNIK' },
          { namePrefix: 'Printer' },
          { namePrefix: 'Bluetooth' },
          { name: 'Veer' }
        ],
        optionalServices: ['0000ffe0-0000-1000-8000-00805f9b34fb']
      });

      const server = await device.gatt.connect();
      setBluetoothDevice(device);
      setActiveMode('bluetooth');

      device.addEventListener('gattserverdisconnected', () => {
        setBluetoothDevice(null);
      });
    } catch (err: any) {
      // Don't show error if user cancels
      if (err.name === 'NotFoundError' || err.name === 'AbortError' || err.message.includes('cancelled') || err.message.includes('No device selected')) {
        console.log("Bluetooth selection cancelled by user");
        return;
      }
      console.error("Bluetooth Error:", err);
      setError(err.message || "Failed to connect Bluetooth printer");
    } finally {
      setIsScanning(false);
      setScanningType(null);
    }
  };

  const handleTestPrint = async () => {
    if (!usbPrinter && !bluetoothDevice) return;
    setIsTestPrinting(true);
    try {
      if (usbPrinter) {
        const service = new USBPrinterService(usbPrinter);
        const data = USBPrinterService.generateTestPage();
        await service.print(data);
      } else {
        await new Promise(resolve => setTimeout(resolve, 1000));
        throw new Error("Bluetooth test print integration coming soon!");
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsTestPrinting(false);
    }
  };

  const disconnectAll = async () => {
    if (usbPrinter) {
      try { await usbPrinter.close(); } catch (e) {}
      setUsbPrinter(null);
    }
    if (bluetoothDevice) {
      try { await bluetoothDevice.gatt.disconnect(); } catch (e) {}
      setBluetoothDevice(null);
    }
    setActiveMode(null);
  };

  return (
    <div className="flex flex-col font-sans bg-zinc-50 min-h-full pb-20">
      {/* Premium Header */}
      <div className="bg-white px-6 py-4 flex items-center justify-between border-b border-zinc-100 shadow-sm z-10 sticky top-0">
        <button 
          onClick={onBack}
          className="h-12 w-12 flex items-center justify-center rounded-[18px] bg-zinc-50 text-zinc-900 border border-zinc-100 active:scale-95 transition-all shadow-sm"
        >
          <ArrowLeft size={22} />
        </button>
        <div className="flex-1 text-center">
          <h1 className="text-xl font-black text-zinc-900 uppercase tracking-tighter">Printer Lab</h1>
          <p className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.2em]">Ready to Connect</p>
        </div>
        <button 
          onClick={disconnectAll}
          className="h-12 w-12 flex items-center justify-center rounded-[18px] bg-rose-50 text-rose-500 border border-rose-100 active:scale-95 transition-all shadow-sm"
        >
          <Power size={22} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-8 flex flex-col items-center justify-center">
        {/* Connection Options Grid - NOW IN THE MIDDLE */}
        <div className="w-full max-w-sm grid grid-cols-2 gap-5 mb-8">
          <button
            onClick={connectUsbPrinter}
            disabled={!isUsbSupported || isScanning}
            className={cn(
              "group relative p-8 rounded-[48px] border-2 flex flex-col items-center justify-center gap-5 transition-all duration-500",
              usbPrinter 
                ? "bg-white border-emerald-500 shadow-xl shadow-emerald-100" 
                : "bg-white border-transparent text-zinc-400 shadow-md hover:shadow-lg"
            )}
          >
            <div className={cn(
              "h-16 w-16 rounded-[22px] flex items-center justify-center transition-all",
              usbPrinter ? "bg-emerald-500 text-white" : "bg-zinc-50 text-zinc-400 group-hover:bg-zinc-100"
            )}>
              <Usb size={36} />
            </div>
            <div className="text-center">
              <p className="text-sm font-black text-zinc-900">USB OTG</p>
              <p className="text-[9px] font-black uppercase tracking-widest text-zinc-400 mt-0.5">Wired</p>
            </div>
            {usbPrinter && <div className="absolute top-4 right-4 h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />}
          </button>

          <button
            onClick={connectBluetoothPrinter}
            disabled={isScanning}
            className={cn(
              "group relative p-8 rounded-[48px] border-2 flex flex-col items-center justify-center gap-5 transition-all duration-500",
              bluetoothDevice 
                ? "bg-white border-blue-500 shadow-xl shadow-blue-100" 
                : "bg-white border-transparent text-zinc-400 shadow-md hover:shadow-lg"
            )}
          >
            <div className={cn(
              "h-16 w-16 rounded-[22px] flex items-center justify-center transition-all",
              bluetoothDevice ? "bg-blue-500 text-white" : "bg-zinc-50 text-zinc-400 group-hover:bg-zinc-100"
            )}>
              <Bluetooth size={36} />
            </div>
            <div className="text-center">
              <p className="text-sm font-black text-zinc-900">Wireless</p>
              <p className="text-[9px] font-black uppercase tracking-widest text-zinc-400 mt-0.5">Bluetooth</p>
            </div>
            {bluetoothDevice && <div className="absolute top-4 right-4 h-2 w-2 rounded-full bg-blue-500 animate-pulse" />}
          </button>
        </div>

        {/* Connection Status Card */}
        <div className="w-full max-w-sm bg-white rounded-[40px] p-8 shadow-xl shadow-zinc-200/50 border border-white flex flex-col items-center text-center">
          <div className="relative">
            <motion.div
              animate={(usbPrinter || bluetoothDevice) ? { scale: [1, 1.05, 1] } : isScanning ? { rotate: [0, 5, -5, 0] } : {}}
              transition={{ repeat: Infinity, duration: 4 }}
              className={cn(
                "h-32 w-32 rounded-[48px] flex items-center justify-center transition-all duration-700",
                (usbPrinter || bluetoothDevice) 
                  ? "bg-emerald-500 text-white shadow-2xl shadow-emerald-200" 
                  : "bg-zinc-100 text-zinc-300"
              )}
            >
              <Printer size={64} strokeWidth={2} />
            </motion.div>
            
            <AnimatePresence>
              {(usbPrinter || bluetoothDevice) && (
                <motion.div 
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0, opacity: 0 }}
                  className="absolute -bottom-2 -right-2 h-12 w-12 bg-white text-emerald-500 rounded-full border-[6px] border-emerald-500 flex items-center justify-center shadow-xl"
                >
                  <CheckCircle2 size={24} strokeWidth={3} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          
          <div className="mt-8 space-y-2">
            <h2 className="text-3xl font-black text-zinc-900 tracking-tighter">
              {usbPrinter ? "USB Ready" : bluetoothDevice ? "Wireless" : "Connect"}
            </h2>
            <p className="text-sm font-bold text-zinc-400 max-w-[200px] leading-relaxed">
              {usbPrinter || bluetoothDevice 
                ? "Your Veer printer is live and ready for billing." 
                : "Choose a working method to link your receipt printer."}
            </p>
          </div>

          {(usbPrinter || bluetoothDevice) && (
            <motion.button
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              onClick={handleTestPrint}
              disabled={isTestPrinting}
              className="mt-8 flex items-center gap-3 px-8 py-4 bg-emerald-50 text-emerald-600 rounded-2xl font-black text-xs uppercase tracking-widest border border-emerald-100 active:scale-95 transition-all"
            >
              {isTestPrinting ? <RefreshCw size={18} className="animate-spin" /> : <FileText size={18} />}
              Test Print
            </motion.button>
          )}
        </div>

        {error && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6 p-5 bg-rose-50 border border-rose-100 rounded-[32px] flex gap-4 text-rose-600 items-start"
          >
            <AlertCircle size={24} className="shrink-0 mt-1" />
            <div className="space-y-1">
              <p className="text-sm font-black uppercase tracking-tight">Access Denied</p>
              <p className="text-[11px] font-bold leading-relaxed">{error}</p>
            </div>
          </motion.div>
        )}

        {/* NEW OPTIONS Section */}
        <div className="mt-8 space-y-6">
          <div className="flex items-center gap-2 px-2">
            <Settings2 size={16} className="text-zinc-400" />
            <h3 className="text-[11px] font-black uppercase tracking-widest text-zinc-400">Customization Options</h3>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {/* Density Setting */}
            <div className="bg-white rounded-[32px] p-6 shadow-sm border border-zinc-100 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-2xl bg-indigo-50 text-indigo-500 flex items-center justify-center">
                  <Zap size={24} />
                </div>
                <div>
                  <p className="text-sm font-black text-zinc-900">Print Intensity</p>
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Ink Density</p>
                </div>
              </div>
              <div className="flex bg-zinc-50 p-1 rounded-xl">
                {(['light', 'normal', 'dark'] as const).map((d) => (
                  <button
                    key={d}
                    onClick={() => setPrintDensity(d)}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all",
                      printDensity === d ? "bg-white text-emerald-600 shadow-sm" : "text-zinc-400 hover:text-zinc-600"
                    )}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            {/* Paper Size Setting */}
            <div className="bg-white rounded-[32px] p-6 shadow-sm border border-zinc-100 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-500 flex items-center justify-center">
                  <FileText size={24} />
                </div>
                <div>
                  <p className="text-sm font-black text-zinc-900">Paper Width</p>
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Receipt Size</p>
                </div>
              </div>
              <div className="flex bg-zinc-50 p-1 rounded-xl">
                {(['58mm', '80mm'] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => setPaperSize(s)}
                    className={cn(
                      "px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all",
                      paperSize === s ? "bg-white text-emerald-600 shadow-sm" : "text-zinc-400 hover:text-zinc-600"
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Network/Cloud Placeholder Option */}
            <div className="bg-zinc-100/50 rounded-[32px] p-6 border border-dashed border-zinc-200 opacity-60">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-2xl bg-zinc-200 text-zinc-400 flex items-center justify-center">
                    <Wifi size={24} />
                  </div>
                  <div>
                    <p className="text-sm font-black text-zinc-400">Network Printer</p>
                    <p className="text-[10px] font-bold text-zinc-300 uppercase tracking-widest">Coming Soon</p>
                  </div>
                </div>
                <div className="px-3 py-1.5 rounded-lg bg-zinc-200 text-white text-[8px] font-black uppercase tracking-widest">
                  Disabled
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Checklist */}
        <div className="mt-8 bg-zinc-900 rounded-[40px] p-8 text-white space-y-6">
          <div className="flex items-center gap-3">
            <ShieldCheck size={20} className="text-emerald-400" />
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-zinc-400">Setup Checklist</h3>
          </div>
          
          <div className="grid grid-cols-1 gap-5">
            <div className="flex gap-4 items-start">
              <div className="h-7 w-7 rounded-full bg-zinc-800 flex items-center justify-center text-[10px] font-black shrink-0">1</div>
              <div className="space-y-1">
                <p className="text-xs font-black">Verify Connection</p>
                <p className="text-[10px] text-zinc-400 leading-relaxed font-bold">Ensure OTG is active in your phone's developer settings for USB.</p>
              </div>
            </div>
            <div className="flex gap-4 items-start">
              <div className="h-7 w-7 rounded-full bg-zinc-800 flex items-center justify-center text-[10px] font-black shrink-0">2</div>
              <div className="space-y-1">
                <p className="text-xs font-black">Printer Pairing</p>
                <p className="text-[10px] text-zinc-400 leading-relaxed font-bold">For Bluetooth, pair your phone first with "Veer" in Bluetooth menu.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modern Action Bar */}
      <div className="bg-white px-6 py-6 border-t border-zinc-100 z-10 shadow-[0_-4px_20px_rgba(0,0,0,0.03)]">
        <button
          onClick={onBack}
          className="w-full h-16 bg-zinc-900 text-white font-black rounded-[24px] shadow-2xl shadow-zinc-900/40 active:scale-95 transition-all text-sm uppercase tracking-[0.15em] flex items-center justify-center gap-3"
        >
          {usbPrinter || bluetoothDevice ? "Success - Start Billing" : "Proceed to Sales"}
          <ArrowLeft size={18} className="rotate-180" />
        </button>
      </div>

      <AnimatePresence>
        {isScanning && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] bg-zinc-900/40 backdrop-blur-md flex items-center justify-center"
          >
            <div className="bg-white rounded-[56px] p-12 flex flex-col items-center gap-6 shadow-2xl border-4 border-white">
              <div className="relative">
                <div className="h-24 w-24 rounded-full border-4 border-zinc-50 border-t-emerald-500 animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <RefreshCw size={32} className="text-emerald-500" />
                </div>
              </div>
              <div className="text-center">
                <p className="text-2xl font-black text-zinc-900 tracking-tighter">Searching...</p>
                <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mt-1">
                  {scanningType === 'usb' ? 'Connect via OTG Cable' : 'Don\'t turn off bluetooth'}
                </p>
              </div>
              <button 
                onClick={() => setIsScanning(false)}
                className="mt-4 px-6 py-2 rounded-xl bg-zinc-50 text-zinc-400 text-[10px] font-black uppercase tracking-widest"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
