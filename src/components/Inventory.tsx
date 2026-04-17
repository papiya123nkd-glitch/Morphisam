import React, { useState, useRef, useMemo } from 'react';
import { Package, Plus, Search, Trash2, Edit2, X, Barcode as BarcodeIcon, Download, Loader2, Camera, Filter, AlertCircle, Printer } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import JsBarcode from 'jsbarcode';
import { Product, Language } from '../types';
import { translations } from '../translations';
import { cn } from '../utils/cn';
import { BulkProductAdd } from './BulkProductAdd';

interface InventoryProps {
  products: Product[];
  onAddProduct: (product: Omit<Product, 'id' | 'userId'>) => void;
  onDeleteProduct: (id: string) => void;
  onUpdateProduct: (product: Product) => void;
  onBarcodeScan: () => void;
  language: Language;
  showAddMenu?: boolean;
  initialBarcode?: string | null;
  onCloseAddMenu?: () => void;
  setToast?: (toast: { message: string; type: 'success' | 'error' }) => void;
}

export const Inventory = React.memo(({ products, onAddProduct, onDeleteProduct, onUpdateProduct, onBarcodeScan, language, showAddMenu, initialBarcode, onCloseAddMenu, setToast }: InventoryProps) => {
  const [isAdding, setIsAdding] = useState(false);
  const [isBulkAdding, setIsBulkAdding] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    costPrice: '',
    stock: '',
    category: 'General',
    unit: 'packet',
    stockUnit: 'packet',
    barcode: ''
  });

  React.useEffect(() => {
    if (showAddMenu) {
      setIsAdding(true);
      if (initialBarcode) {
        setFormData(prev => ({ ...prev, barcode: initialBarcode }));
      }
    }
  }, [showAddMenu, initialBarcode]);

  const [selectedBarcodeProduct, setSelectedBarcodeProduct] = useState<Product | null>(null);
  const barcodeRef = useRef<SVGSVGElement>(null);

  React.useEffect(() => {
    if (selectedBarcodeProduct && barcodeRef.current) {
      JsBarcode(barcodeRef.current, selectedBarcodeProduct.barcode || selectedBarcodeProduct.id, {
        format: "CODE128",
        width: 2,
        height: 100,
        displayValue: true
      });
    }
  }, [selectedBarcodeProduct]);

  const downloadBarcode = () => {
    if (!barcodeRef.current) return;
    const svgData = new XMLSerializer().serializeToString(barcodeRef.current);
    const canvas = document.createElement("canvas");
    const svgSize = barcodeRef.current.getBBox();
    canvas.width = svgSize.width + 20;
    canvas.height = svgSize.height + 20;
    const ctx = canvas.getContext("2d");
    const img = new Image();
    img.onload = () => {
      if (ctx) {
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 10, 10);
        const pngFile = canvas.toDataURL("image/png");
        const downloadLink = document.createElement("a");
        downloadLink.download = `barcode-${selectedBarcodeProduct?.name}.png`;
        downloadLink.href = pngFile;
        downloadLink.click();
      }
    };
    img.src = "data:image/svg+xml;base64," + btoa(svgData);
  };

  const categories = useMemo(() => {
    const cats = new Set(products.map(p => p.category));
    return ['All', ...Array.from(cats)];
  }, [products]);

  const t = translations[language];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingProduct) {
      onUpdateProduct({
        ...editingProduct,
        name: formData.name,
        price: Math.round(Number(formData.price)),
        costPrice: formData.costPrice ? Math.round(Number(formData.costPrice)) : undefined,
        stock: Math.round(Number(formData.stock)),
        category: formData.category,
        unit: formData.unit,
        stockUnit: formData.stockUnit,
        barcode: formData.barcode
      });
      setEditingProduct(null);
    } else {
      onAddProduct({
        name: formData.name,
        price: Math.round(Number(formData.price)),
        costPrice: formData.costPrice ? Math.round(Number(formData.costPrice)) : undefined,
        stock: Math.round(Number(formData.stock)),
        category: formData.category,
        unit: formData.unit,
        stockUnit: formData.stockUnit,
        barcode: formData.barcode
      });
    }
    setFormData({ name: '', price: '', costPrice: '', stock: '', category: 'General', unit: 'packet', stockUnit: 'packet', barcode: '' });
    setIsAdding(false);
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      price: product.price.toString(),
      costPrice: product.costPrice?.toString() || '',
      stock: product.stock.toString(),
      category: product.category,
      unit: product.unit || 'packet',
      stockUnit: product.stockUnit || product.unit || 'packet',
      barcode: product.barcode || ''
    });
    setIsAdding(true);
  };

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         p.category.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="flex flex-col min-h-screen bg-white">
      {/* Header */}
      <div className="border-b bg-white sticky top-0 z-20">
        <div className="max-w-5xl mx-auto p-4">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-bold text-zinc-900">Inventory</h1>
            <div className="flex gap-2">
              <button 
                onClick={() => setIsBulkAdding(true)}
                className="px-3 py-1.5 text-sm font-medium text-emerald-600 bg-emerald-50 rounded-lg"
              >
                Bulk Add
              </button>
              <button 
                onClick={() => {
                  setIsAdding(true);
                  setEditingProduct(null);
                  setFormData({ name: '', price: '', costPrice: '', stock: '', category: 'General', unit: 'packet', stockUnit: 'packet', barcode: '' });
                }}
                className="px-3 py-1.5 text-sm font-medium text-white bg-emerald-600 rounded-lg"
              >
                Add Product
              </button>
            </div>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
            <input
              type="text"
              placeholder="Search products..."
              className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-2 pl-10 pr-4 text-sm outline-none focus:border-emerald-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Categories */}
      <div className="border-b bg-white">
        <div className="max-w-5xl mx-auto p-4 flex gap-2 overflow-x-auto scrollbar-hide">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                "whitespace-nowrap rounded-full px-4 py-1 text-sm font-medium transition-colors",
                selectedCategory === cat 
                  ? "bg-emerald-600 text-white" 
                  : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Product List */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto p-4 space-y-3">
          {filteredProducts.map((product, idx) => (
          <div key={`${product.id}-${idx}`} className="flex items-center justify-between p-3 rounded-xl border border-zinc-100 bg-white shadow-sm">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-lg bg-zinc-50 flex items-center justify-center text-zinc-400">
                <Package size={24} />
              </div>
              <div>
                <h3 className="font-bold text-zinc-900">{product.name}</h3>
                <div className="flex items-center gap-2 text-xs text-zinc-500">
                  <span>{product.category}</span>
                  <span>•</span>
                  <span className={cn(product.stock <= 5 ? "text-rose-500 font-bold" : "")}>
                    Stock: {product.stock} {product.unit}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <span className="font-bold text-emerald-600">₹{product.price}</span>
              <div className="flex gap-2">
                <button 
                  onClick={() => setSelectedBarcodeProduct(product)}
                  className="p-1.5 text-zinc-400 hover:text-indigo-600"
                  title="View Barcode"
                >
                  <BarcodeIcon size={16} />
                </button>
                <button onClick={() => handleEdit(product)} className="p-1.5 text-zinc-400 hover:text-emerald-600">
                  <Edit2 size={16} />
                </button>
                <button onClick={() => onDeleteProduct(product.id)} className="p-1.5 text-zinc-400 hover:text-rose-600">
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          </div>
        ))}
        </div>
      </div>

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-md bg-white rounded-2xl p-6 shadow-xl"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-bold">{editingProduct ? 'Edit Product' : 'Add Product'}</h2>
                <button onClick={() => setIsAdding(false)} className="text-zinc-400"><X size={20} /></button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-zinc-500 uppercase">Product Name</label>
                  <input
                    required
                    type="text"
                    className="w-full mt-1 rounded-lg border border-zinc-200 p-2.5 text-sm outline-none focus:border-emerald-500"
                    value={formData.name || ''}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-zinc-500 uppercase">Price (₹)</label>
                    <input
                      required
                      type="number"
                      className="w-full mt-1 rounded-lg border border-zinc-200 p-2.5 text-sm outline-none focus:border-emerald-500"
                      value={formData.price || ''}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-zinc-500 uppercase">Stock</label>
                    <input
                      required
                      type="number"
                      className="w-full mt-1 rounded-lg border border-zinc-200 p-2.5 text-sm outline-none focus:border-emerald-500"
                      value={formData.stock || ''}
                      onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-zinc-500 uppercase">Category</label>
                  <select
                    className="w-full mt-1 rounded-lg border border-zinc-200 p-2.5 text-sm outline-none focus:border-emerald-500"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  >
                    <option value="General">General</option>
                    <option value="Grocery">Grocery</option>
                    <option value="Electronics">Electronics</option>
                    <option value="Clothing">Clothing</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700 transition-colors"
                >
                  {editingProduct ? 'Update Product' : 'Add Product'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Barcode Modal */}
      <AnimatePresence>
        {selectedBarcodeProduct && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-6 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="w-full max-w-sm rounded-[32px] bg-white p-8 shadow-2xl"
            >
              <div className="text-center space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-black text-zinc-900">Product Barcode</h3>
                  <button onClick={() => setSelectedBarcodeProduct(null)} className="text-zinc-400"><X size={24} /></button>
                </div>
                
                <div className="bg-white p-4 rounded-2xl border border-zinc-100 flex justify-center">
                  <svg ref={barcodeRef}></svg>
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-bold text-zinc-900">{selectedBarcodeProduct.name}</p>
                  <p className="text-xs text-zinc-500">ID: {selectedBarcodeProduct.id}</p>
                </div>

                <div className="grid gap-3 pt-2">
                  <button
                    onClick={downloadBarcode}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-4 font-black text-white shadow-xl shadow-emerald-100 active:scale-95 transition-all"
                  >
                    <Download size={20} />
                    Download Barcode
                  </button>
                  <button
                    onClick={() => window.print()}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-zinc-100 py-4 font-bold text-zinc-500 active:scale-95 transition-all"
                  >
                    <Printer size={20} />
                    Print Barcode
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {isBulkAdding && (
        <BulkProductAdd 
          language={language}
          setToast={setToast}
          onClose={() => setIsBulkAdding(false)}
          onSave={(newProducts) => {
            newProducts.forEach(p => onAddProduct(p));
            setIsBulkAdding(false);
          }}
        />
      )}
    </div>
  );
});
