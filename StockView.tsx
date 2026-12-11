import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Edit3,
  Package,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { Product } from '../types/business';
import { formatNaira, generateId } from '../utils/format';

interface StockViewProps {
  products: Product[];
  onAddProduct: (product: Product) => void;
  onUpdateProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
  onRestockProduct: (productId: string, addQty: number, newCost?: number, newSelling?: number) => void;
  restockTarget: Product | null;
  onClearRestockTarget: () => void;
}

const DEFAULT_CATEGORIES = [
  'Provisions',
  'Beverages',
  'Grains & Food',
  'Household',
  'Electronics',
  'Cosmetics',
  'Building Materials',
  'General',
];

export const StockView: React.FC<StockViewProps> = ({
  products,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onRestockProduct,
  restockTarget,
  onClearRestockTarget,
}) => {
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'low' | 'out'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  // Add / Edit Product Modal State
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('General');
  const [costPrice, setCostPrice] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [lowStockThreshold, setLowStockThreshold] = useState('5');
  const [formError, setFormError] = useState('');

  // Restock Modal State
  const [activeRestockProduct, setActiveRestockProduct] = useState<Product | null>(null);
  const [restockQty, setRestockQty] = useState('');
  const [restockCost, setRestockCost] = useState('');
  const [restockSelling, setRestockSelling] = useState('');
  const [restockError, setRestockError] = useState('');

  // Delete Confirmation Modal State
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const effectiveRestockProduct = activeRestockProduct || restockTarget;

  React.useEffect(() => {
    if (restockTarget) {
      setRestockQty('');
      setRestockCost(String(restockTarget.costPrice));
      setRestockSelling(String(restockTarget.sellingPrice));
      setRestockError('');
    }
  }, [restockTarget]);

  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category).filter(Boolean));
    return ['All', ...Array.from(set).sort()];
  }, [products]);

  const lowStockCount = useMemo(
    () => products.filter((p) => p.quantity <= p.lowStockThreshold).length,
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => {
        if (filterMode === 'low' && p.quantity > p.lowStockThreshold) return false;
        if (filterMode === 'out' && p.quantity > 0) return false;
        if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
        if (q && !p.name.toLowerCase().includes(q) && !p.category.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [products, search, filterMode, selectedCategory]);

  const totalStockValue = useMemo(
    () => products.reduce((sum, p) => sum + p.costPrice * p.quantity, 0),
    [products]
  );

  const openAddModal = () => {
    setEditingProduct(null);
    setName('');
    setCategory('General');
    setCostPrice('');
    setSellingPrice('');
    setQuantity('');
    setLowStockThreshold('5');
    setFormError('');
    setFormOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setName(product.name);
    setCategory(product.category);
    setCostPrice(String(product.costPrice));
    setSellingPrice(String(product.sellingPrice));
    setQuantity(String(product.quantity));
    setLowStockThreshold(String(product.lowStockThreshold));
    setFormError('');
    setFormOpen(true);
  };

  const openRestockModal = (product: Product) => {
    setActiveRestockProduct(product);
    setRestockQty('');
    setRestockCost(String(product.costPrice));
    setRestockSelling(String(product.sellingPrice));
    setRestockError('');
  };

  const closeRestockModal = () => {
    setActiveRestockProduct(null);
    onClearRestockTarget();
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanCat = category.trim() || 'General';
    const cost = Number(costPrice);
    const sell = Number(sellingPrice);
    const qty = Number(quantity);
    const threshold = Math.max(0, Number(lowStockThreshold) || 5);

    if (!cleanName) {
      setFormError('Product name is required.');
      return;
    }
    if (Number.isNaN(cost) || cost < 0) {
      setFormError('Enter a valid cost price.');
      return;
    }
    if (Number.isNaN(sell) || sell <= 0) {
      setFormError('Enter a valid selling price greater than 0.');
      return;
    }
    if (Number.isNaN(qty) || qty < 0 || !Number.isInteger(qty)) {
      setFormError('Enter a valid whole number quantity.');
      return;
    }

    const now = new Date().toISOString();
    if (editingProduct) {
      onUpdateProduct({
        ...editingProduct,
        name: cleanName,
        category: cleanCat,
        costPrice: cost,
        sellingPrice: sell,
        quantity: qty,
        lowStockThreshold: threshold,
        updatedAt: now,
      });
    } else {
      onAddProduct({
        id: generateId('prod'),
        name: cleanName,
        category: cleanCat,
        costPrice: cost,
        sellingPrice: sell,
        quantity: qty,
        lowStockThreshold: threshold,
        createdAt: now,
        updatedAt: now,
      });
    }
    setFormOpen(false);
  };

  const handleConfirmRestock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveRestockProduct) return;
    const addQty = Number(restockQty);
    const newCost = restockCost === '' ? undefined : Number(restockCost);
    const newSelling = restockSelling === '' ? undefined : Number(restockSelling);

    if (!Number.isInteger(addQty) || addQty <= 0) {
      setRestockError('Enter a valid whole number quantity to add.');
      return;
    }
    if (newCost !== undefined && (Number.isNaN(newCost) || newCost < 0)) {
      setRestockError('Invalid cost price.');
      return;
    }
    if (newSelling !== undefined && (Number.isNaN(newSelling) || newSelling <= 0)) {
      setRestockError('Invalid selling price.');
      return;
    }

    onRestockProduct(effectiveRestockProduct.id, addQty, newCost, newSelling);
    closeRestockModal();
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500 tabular-nums">
            {products.length} products · Stock cost value {formatNaira(totalStockValue)}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight mt-0.5">
            Stock &amp; Inventory
          </h1>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="min-h-[48px] px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-display font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-5 h-5 shrink-0" />
          <span>Add Product</span>
        </button>
      </div>

      {/* Low Stock Alert Strip */}
      {lowStockCount > 0 && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <p className="font-semibold text-sm text-amber-950">
                Low Stock Alert: {lowStockCount} {lowStockCount === 1 ? 'item needs' : 'items need'} restocking
              </p>
              <p className="text-xs text-amber-800">
                Tap Low Stock below to filter and restock quickly.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setFilterMode(filterMode === 'low' ? 'all' : 'low')}
            className="min-h-[44px] px-4 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            {filterMode === 'low' ? 'Show All' : 'View Low Stock'}
          </button>
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search product name or category..."
              className="w-full h-12 pl-11 pr-4 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            aria-label="Filter by category"
            className="h-12 px-4 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'All' ? 'All Categories' : cat}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
          {[
            { id: 'all', label: `All (${products.length})` },
            { id: 'low', label: `Low Stock (${lowStockCount})` },
            { id: 'out', label: `Out of Stock (${products.filter((p) => p.quantity === 0).length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id as 'all' | 'low' | 'out')}
              className={`flex-1 min-h-[40px] px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                filterMode === tab.id
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Product List */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
          <Package className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h2 className="font-display font-bold text-lg text-[#0B1F3A]">
            {products.length === 0 ? 'No Products in Stock' : 'No Matching Products'}
          </h2>
          <p className="text-sm text-slate-500 mt-1 mb-5">
            {products.length === 0
              ? 'Add your first product with cost price, selling price, and quantity.'
              : 'Try adjusting your search or filter selection.'}
          </p>
          {products.length === 0 && (
            <button
              type="button"
              onClick={openAddModal}
              className="min-h-[48px] px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm cursor-pointer"
            >
              Add First Product
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredProducts.map((product) => {
            const isOut = product.quantity === 0;
            const isLow = product.quantity > 0 && product.quantity <= product.lowStockThreshold;
            const unitProfit = product.sellingPrice - product.costPrice;

            return (
              <div
                key={product.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display font-bold text-base text-[#0B1F3A] truncate">
                        {product.name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {product.category} ·{' '}
                        <span
                          className={`font-semibold ${
                            isOut
                              ? 'text-red-700'
                              : isLow
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          {isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'In Stock'}
                        </span>
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-display text-xl font-bold text-[#0B1F3A] tabular-nums">
                        {product.quantity}
                      </p>
                      <p className="text-[11px] text-slate-500">in stock</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-slate-100 text-xs">
                    <div>
                      <p className="text-slate-500">Cost Price</p>
                      <p className="font-semibold text-slate-900 tabular-nums mt-0.5">
                        {formatNaira(product.costPrice)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Selling Price</p>
                      <p className="font-semibold text-[#0B1F3A] tabular-nums mt-0.5">
                        {formatNaira(product.sellingPrice)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Unit Profit</p>
                      <p
                        className={`font-semibold tabular-nums mt-0.5 ${
                          unitProfit >= 0 ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {formatNaira(unitProfit)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => openRestockModal(product)}
                    className="flex-1 min-h-[44px] px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4 shrink-0" />
                    <span>Restock</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(product)}
                    aria-label={`Edit ${product.name}`}
                    className="min-h-[44px] px-3.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4 shrink-0" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(product)}
                    aria-label={`Delete ${product.name}`}
                    className="min-w-[44px] min-h-[44px] rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Product Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingProduct ? 'Edit Product' : 'Add Product'}
        >
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="px-5 py-4 bg-[#0B1F3A] text-white flex items-center justify-between">
              <h2 className="font-display font-bold text-base">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Close modal"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-5 space-y-4 overflow-y-auto">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Product Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Peak Milk Tin 170g"
                  className="w-full h-12 px-4 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Category
                </label>
                <input
                  type="text"
                  list="product-categories"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Select or type category"
                  className="w-full h-12 px-4 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
                <datalist id="product-categories">
                  {Array.from(new Set([...DEFAULT_CATEGORIES, ...products.map((p) => p.category)])).map(
                    (cat) => (
                      <option key={cat} value={cat} />
                    )
                  )}
                </datalist>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    Cost Price (₦)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
                    placeholder="0"
                    className="w-full h-12 px-4 rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    Selling Price (₦)
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    required
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(e.target.value)}
                    placeholder="0"
                    className="w-full h-12 px-4 rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    Quantity in Stock
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="0"
                    className="w-full h-12 px-4 rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">
                    Low Stock Alert At
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={lowStockThreshold}
                    onChange={(e) => setLowStockThreshold(e.target.value)}
                    placeholder="5"
                    className="w-full h-12 px-4 rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              {formError && (
                <p className="text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                  {formError}
                </p>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="flex-1 min-h-[48px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[48px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm cursor-pointer"
                >
                  {editingProduct ? 'Save Changes' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Restock Modal */}
      {effectiveRestockProduct && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Restock Product"
        >
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl shadow-xl overflow-hidden">
            <div className="px-5 py-4 bg-[#0B1F3A] text-white flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-base">Restock Product</h2>
                <p className="text-xs text-slate-300">{effectiveRestockProduct.name}</p>
              </div>
              <button
                type="button"
                onClick={closeRestockModal}
                aria-label="Close restock modal"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmRestock} className="p-5 space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-center justify-between text-sm">
                <span className="text-slate-600">Current Stock</span>
                <span className="font-display font-bold text-[#0B1F3A] tabular-nums">
                  {effectiveRestockProduct.quantity} units
                </span>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">
                  Quantity to Add
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  autoFocus
                  value={restockQty}
                  onChange={(e) => setRestockQty(e.target.value)}
                  placeholder="Enter quantity received"
                  className="w-full h-12 px-4 rounded-xl border border-slate-300 text-base tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Cost Price (₦)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={restockCost}
                    onChange={(e) => setRestockCost(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Selling Price (₦)
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    value={restockSelling}
                    onChange={(e) => setRestockSelling(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              {restockError && (
                <p className="text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                  {restockError}
                </p>
              )}

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={closeRestockModal}
                  className="flex-1 min-h-[48px] rounded-xl border border-slate-300 bg-white text-slate-700 font-semibold text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[48px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm cursor-pointer"
                >
                  Add Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Delete Product"
        >
          <div className="bg-white w-full max-w-sm rounded-2xl p-5 shadow-xl space-y-4">
            <h2 className="font-display font-bold text-lg text-[#0B1F3A]">
              Delete Product?
            </h2>
            <p className="text-sm text-slate-600">
              Are you sure you want to remove <strong>{deleteTarget.name}</strong> from your stock? Past sales records will remain intact.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 min-h-[48px] rounded-xl border border-slate-300 bg-white text-slate-700 font-semibold text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteProduct(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="flex-1 min-h-[48px] rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-sm cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
