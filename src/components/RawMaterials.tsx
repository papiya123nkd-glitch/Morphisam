import React, { useState, useMemo } from 'react';
import { 
  Package, 
  Plus, 
  Search, 
  Trash2, 
  Edit2, 
  X, 
  Barcode as BarcodeIcon, 
  Camera, 
  AlertCircle,
  ArrowLeft,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { RawMaterial, Language } from '../types';
import { translations } from '../translations';
import { cn } from '../utils/cn';
import { BarcodeScanner } from './BarcodeScanner';

interface RawMaterialsProps {
  materials: RawMaterial[];
  onAddMaterial: (material: Omit<RawMaterial, 'id' | 'userId'>) => Promise<void>;
  onDeleteMaterial: (id: string) => Promise<void>;
  onUpdateMaterial: (material: RawMaterial) => Promise<void>;
  language: Language;
  onBack: () => void;
}

export const RawMaterials = React.memo(({ 
  materials, 
  onAddMaterial, 
  onDeleteMaterial, 
  onUpdateMaterial, 
  language,
  onBack
}: RawMaterialsProps) => {
  const [isAdding, setIsAdding] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingMaterial, setEditingMaterial] = useState<RawMaterial | null>(null);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isFetchingBarcode, setIsFetchingBarcode] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    quantity: '',
    unit: 'kg',
    stock: '',
    minStock: '',
    barcode: '',
    costPrice: ''
  });

  const t = translations[language];

  const fetchBarcodeDetails = async (rawBarcode: string) => {
    let barcode = rawBarcode.trim();
    setIsFetchingBarcode(true);
    try {
      // Try with raw barcode first
      let response = await fetch(`https://world.openfoodfacts.org/api/v0/product/${barcode}.json`);
      let data = await response.json();
      
      // If not found and it's 12 digits (UPC), try adding a leading zero (EAN-13)
      if (data.status === 0 && barcode.length === 12) {
        barcode = '0' + barcode;
        response = await fetch(`https://world.openfoodfacts.org/api/v0/product/${barcode}.json`);
        data = await response.json();
      }
      
      if (data.status === 1 && data.product) {
        const product = data.product;
        let name = product.product_name || '';
        let quantityStr = product.quantity || '';
        let quantityVal = '';
        let unit = 'kg';

        // Try to extract quantity and unit from quantity string (e.g., "1 kg", "500 g", "1L")
        // Improved regex to handle various formats
        const match = quantityStr.match(/(\d+(?:\.\d+)?)\s*([a-zA-Z]+)/);
        if (match) {
          quantityVal = match[1];
          const rawUnit = match[2].toLowerCase();
          if (rawUnit === 'g' || rawUnit === 'gm' || rawUnit === 'gram' || rawUnit === 'grams') unit = 'gm';
          else if (rawUnit === 'kg' || rawUnit === 'kilogram' || rawUnit === 'kilograms') unit = 'kg';
          else if (rawUnit === 'l' || rawUnit === 'litre' || rawUnit === 'liter' || rawUnit === 'liters') unit = 'litre';
          else if (rawUnit === 'ml' || rawUnit === 'millilitre' || rawUnit === 'milliliter' || rawUnit === 'milliliters') unit = 'ml';
        }

        setFormData(prev => ({
          ...prev,
          name: name || prev.name,
          barcode: barcode,
          quantity: quantityVal || prev.quantity,
          unit: unit || prev.unit,
          stock: prev.stock // User adds stock manually
        }));
      } else {
        setFormData(prev => ({ ...prev, barcode }));
      }
    } catch (error) {
      console.error("Barcode fetch error:", error);
      setFormData(prev => ({ ...prev, barcode }));
    } finally {
      setIsFetchingBarcode(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      name: formData.name,
      quantity: Number(formData.quantity),
      unit: formData.unit,
      stock: Number(formData.stock),
      minStock: formData.minStock ? Number(formData.minStock) : undefined,
      barcode: formData.barcode,
      costPrice: formData.costPrice ? Number(formData.costPrice) : undefined
    };

    if (editingMaterial) {
      await onUpdateMaterial({ ...editingMaterial, ...data });
      setEditingMaterial(null);
    } else {
      await onAddMaterial(data);
    }
    
    setFormData({ name: '', quantity: '', unit: 'kg', stock: '', minStock: '', barcode: '', costPrice: '' });
    setIsAdding(false);
  };

  const handleEdit = (material: RawMaterial) => {
    setEditingMaterial(material);
    setFormData({
      name: material.name,
      quantity: material.quantity.toString(),
      unit: material.unit,
      stock: material.stock.toString(),
      minStock: material.minStock?.toString() || '',
      barcode: material.barcode || '',
      costPrice: material.costPrice?.toString() || ''
    });
    setIsAdding(true);
  };

  const filteredMaterials = materials.filter(m => 
    m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.barcode?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex flex-col min-h-screen bg-zinc-50">
      {/* Header */}
      <div className="bg-white border-b border-zinc-100 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <button onClick={onBack} className="p-2 hover:bg-zinc-100 rounded-full transition-colors">
                <ArrowLeft size={20} />
              </button>
              <h1 className="text-xl font-black text-zinc-900">Raw Material Stock</h1>
            </div>
            <button 
              onClick={() => {
                setEditingMaterial(null);
                setFormData({ name: '', quantity: '', stock: '', unit: 'kg', minStock: '', barcode: '', costPrice: '' });
                setIsAdding(true);
              }}
              className="px-4 py-2 bg-emerald-600 text-white text-sm font-bold rounded-xl shadow-lg shadow-emerald-100 active:scale-95 transition-all"
            >
              Add Material
            </button>
          </div>

          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
            <input
              type="text"
              placeholder="Search raw materials..."
              className="w-full rounded-2xl border border-zinc-100 bg-zinc-50 py-3 pl-12 pr-4 text-sm outline-none focus:border-emerald-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="max-w-5xl mx-auto space-y-3">
          {filteredMaterials.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <Package size={48} className="text-zinc-200 mb-2" />
              <p className="text-sm text-zinc-400 font-medium">No raw materials found</p>
            </div>
          ) : (
            filteredMaterials.map(material => (
              <div key={material.id} className="flex items-center justify-between p-4 rounded-2xl bg-white border border-zinc-100 shadow-sm">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-xl bg-zinc-50 flex items-center justify-center text-zinc-400">
                    <Package size={24} />
                  </div>
                  <div>
                    <h3 className="font-bold text-zinc-900">{material.name}</h3>
                    <div className="flex items-center gap-2 text-xs text-zinc-500">
                      <span className={cn(
                        "font-bold",
                        material.minStock && material.stock <= material.minStock ? "text-rose-500" : "text-emerald-600"
                      )}>
                        Stock: {material.stock} items
                      </span>
                      <span>•</span>
                      <span className="font-bold text-zinc-500">
                        {material.quantity} {material.unit}
                      </span>
                      {material.barcode && (
                        <>
                          <span>•</span>
                          <span className="font-mono">{material.barcode}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleEdit(material)} className="p-2 text-zinc-400 hover:text-emerald-600 transition-colors">
                    <Edit2 size={18} />
                  </button>
                  <button onClick={() => onDeleteMaterial(material.id)} className="p-2 text-zinc-400 hover:text-rose-600 transition-colors">
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="w-full max-w-md bg-white rounded-[32px] p-8 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-xl font-black text-zinc-900">{editingMaterial ? 'Edit Material' : 'Add Material'}</h2>
                <button onClick={() => setIsAdding(false)} className="p-2 text-zinc-400 hover:bg-zinc-100 rounded-full"><X size={20} /></button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <BarcodeIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                      <input
                        type="text"
                        placeholder="Barcode (Optional)"
                        className="w-full rounded-2xl border border-zinc-100 bg-zinc-50 py-3.5 pl-12 pr-4 text-sm outline-none focus:border-emerald-500"
                        value={formData.barcode || ''}
                        onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                      />
                      {isFetchingBarcode && (
                        <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 text-emerald-500 animate-spin" size={18} />
                      )}
                    </div>
                    <button 
                      type="button"
                      onClick={() => setIsScannerOpen(true)}
                      className="p-3.5 bg-emerald-50 text-emerald-600 rounded-2xl border border-emerald-100"
                    >
                      <Camera size={20} />
                    </button>
                  </div>

                  <div>
                    <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Material Name</label>
                    <input
                      required
                      type="text"
                      className="w-full mt-1.5 rounded-2xl border border-zinc-100 bg-zinc-50 py-3.5 px-4 text-sm outline-none focus:border-emerald-500"
                      value={formData.name || ''}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Quantity (Size)</label>
                      <input
                        required
                        type="number"
                        step="any"
                        className="w-full mt-1.5 rounded-2xl border border-zinc-100 bg-zinc-50 py-3.5 px-4 text-sm outline-none focus:border-emerald-500"
                        value={formData.quantity || ''}
                        onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                        placeholder="e.g. 1"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Unit</label>
                      <select
                        className="w-full mt-1.5 rounded-2xl border border-zinc-100 bg-zinc-50 py-3.5 px-4 text-sm outline-none focus:border-emerald-500"
                        value={formData.unit}
                        onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                      >
                        <option value="kg">KG</option>
                        <option value="gm">GM</option>
                        <option value="litre">LITRE</option>
                        <option value="ml">ML</option>
                        <option value="packet">PACKET</option>
                        <option value="piece">PIECE</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Stock (Items)</label>
                      <input
                        required
                        type="number"
                        className="w-full mt-1.5 rounded-2xl border border-zinc-100 bg-zinc-50 py-3.5 px-4 text-sm outline-none focus:border-emerald-500"
                        value={formData.stock || ''}
                        onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                        placeholder="e.g. 10"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Min Stock</label>
                      <input
                        type="number"
                        className="w-full mt-1.5 rounded-2xl border border-zinc-100 bg-zinc-50 py-3.5 px-4 text-sm outline-none focus:border-emerald-500"
                        value={formData.minStock || ''}
                        onChange={(e) => setFormData({ ...formData, minStock: e.target.value })}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Cost Price</label>
                    <input
                      type="number"
                      className="w-full mt-1.5 rounded-2xl border border-zinc-100 bg-zinc-50 py-3.5 px-4 text-sm outline-none focus:border-emerald-500"
                      value={formData.costPrice || ''}
                      onChange={(e) => setFormData({ ...formData, costPrice: e.target.value })}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-4 bg-emerald-600 text-white font-black rounded-2xl shadow-xl shadow-emerald-100 active:scale-95 transition-all mt-4"
                >
                  {editingMaterial ? 'Update Material' : 'Add Material'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isScannerOpen && (
          <BarcodeScanner
            language={language}
            onScan={(code) => {
              fetchBarcodeDetails(code);
              setIsScannerOpen(false);
            }}
            onClose={() => setIsScannerOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
});
