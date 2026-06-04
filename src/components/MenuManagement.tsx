import React, { useState, useEffect, useRef } from 'react';
import { Plus, Trash2, Edit2, Image as ImageIcon, Search, Filter, GripVertical, Check, X, Camera } from 'lucide-react';
import { AuditLogger } from '../utils/AuditLogger';
import { useAuth } from '../context/AuthContext';
import { collection, onSnapshot, doc, setDoc, deleteDoc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';

const MENU_STORAGE_KEY = 'admin_menu_items';
const CATEGORY_STORAGE_KEY = 'admin_menu_categories';

interface MenuVariant {
  id: string;
  name: string;
  price: number;
}

interface MenuItem {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  variants: MenuVariant[];
  photoURL?: string;
  status: 'Available' | 'Sold Out' | 'Hidden';
  featured: boolean;
}

interface Category {
  id: string;
  name: string;
  order: number;
}

export default function MenuManagement() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'items' | 'categories'>('items');
  const [items, setItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  
  // Filtering & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Modals
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);

  // Form State
  const [formData, setFormData] = useState<Partial<MenuItem> & { photoFile?: File, photoPreview?: string }>({
    name: '',
    description: '',
    category: '',
    price: 0,
    variants: [],
    status: 'Available',
    featured: false,
    photoURL: ''
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Category State
  const [newCatName, setNewCatName] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editingCatName, setEditingCatName] = useState('');

  useEffect(() => {
    const unsubItems = onSnapshot(collection(db, 'menu/items/data'), (snap) => {
      setItems(snap.docs.map(d => ({ id: d.id, ...d.data() } as MenuItem)));
    }, (err) => console.error("Failed to load menu items", err));

    const unsubCats = onSnapshot(collection(db, 'menu/categories/data'), (snap) => {
      const cats = snap.docs.map(d => ({ id: d.id, ...d.data() } as Category));
      setCategories(cats.sort((a, b) => a.order - b.order));
    }, (err) => console.error("Failed to load categories", err));

    // Migration
    const migrateData = async () => {
      const storedCats = localStorage.getItem(CATEGORY_STORAGE_KEY);
      const storedItems = localStorage.getItem(MENU_STORAGE_KEY);
      
      if (storedCats) {
        try {
          const parsedCats: Category[] = JSON.parse(storedCats);
          for (const cat of parsedCats) {
            await setDoc(doc(db, 'menu/categories/data', cat.id), cat);
          }
          localStorage.removeItem(CATEGORY_STORAGE_KEY);
        } catch (e) {
          console.error("Migration error cats", e);
        }
      }

      if (storedItems) {
        try {
          // Temporarily use any since the old type had photoBase64
          const parsedItems: any[] = JSON.parse(storedItems);
          for (const item of parsedItems) {
            let finalItem = { ...item };
            
            // Save base64 directly to finalItem.photoURL if it exists
            if (finalItem.photoBase64 && finalItem.photoBase64.startsWith('data:image')) {
              finalItem.photoURL = finalItem.photoBase64;
            }
            delete finalItem.photoBase64;
            await setDoc(doc(db, 'menu/items/data', item.id), finalItem);
          }
          localStorage.removeItem(MENU_STORAGE_KEY);
        } catch (e) {
          console.error("Migration error items", e);
        }
      }
    };

    migrateData();

    return () => {
      unsubItems();
      unsubCats();
    };
  }, []);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        // Downscale image to avoid Firestore 1MB document limit
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 800;
          const MAX_HEIGHT = 800;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.7);
          setFormData(prev => ({ ...prev, photoPreview: compressedDataUrl, photoFile: file }));
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const openAddModal = () => {
    setEditingItem(null);
    setFormData({
      name: '',
      description: '',
      category: categories[0]?.id || '',
      price: 0,
      variants: [],
      status: 'Available',
      featured: false,
      photoURL: '',
      photoPreview: undefined,
      photoFile: undefined
    });
    setIsItemModalOpen(true);
  };

  const openEditModal = (item: MenuItem) => {
    setEditingItem(item);
    setFormData(item);
    setIsItemModalOpen(true);
  };

  const saveItem = async () => {
    if (!formData.name || !formData.category || formData.price === undefined) {
      alert('Please fill out required fields (Name, Category, Price).');
      return;
    }

    try {
      let finalPhotoURL = formData.photoURL;
      const itemId = editingItem ? editingItem.id : `menu-item-${Date.now()}`;

      if (formData.photoPreview) {
        finalPhotoURL = formData.photoPreview; // Save the base64 directly to Firestore
      }

      const itemData: any = {
        name: formData.name,
        description: formData.description || '',
        category: formData.category,
        price: formData.price,
        variants: formData.variants || [],
        status: formData.status || 'Available',
        featured: formData.featured || false,
        photoURL: finalPhotoURL || ''
      };

      await setDoc(doc(db, 'menu/items/data', itemId), itemData);
      
      if (editingItem) {
        AuditLogger.record('RECORD_UPDATED', user?.email || 'system', `Menu Items (ID: ${itemId})`, 'SUCCESS', `Updated menu item: ${formData.name}`);
      } else {
        AuditLogger.record('RECORD_UPDATED', user?.email || 'system', 'Menu Items', 'SUCCESS', `Added new menu item: ${itemData.name}`);
      }
      setIsItemModalOpen(false);
    } catch (error: any) {
      alert("Failed to save item: " + error.message);
    }
  };

  const deleteItem = async (id: string, name: string) => {
    if (window.confirm('Are you sure you want to delete this menu item?')) {
      try {
        await deleteDoc(doc(db, 'menu/items/data', id));
        AuditLogger.record('RECORD_DELETED', user?.email || 'system', `Menu Items (ID: ${id})`, 'SUCCESS', `Deleted menu item: ${name}`);
      } catch (error: any) {
        alert("Failed to delete item: " + error.message);
      }
    }
  };

  // Category functions
  const addCategory = async () => {
    if (!newCatName.trim()) return;
    try {
      const newCatId = `cat-${Date.now()}`;
      const newCat: Category = {
        id: newCatId,
        name: newCatName.trim(),
        order: categories.length + 1
      };
      await setDoc(doc(db, 'menu/categories/data', newCatId), newCat);
      AuditLogger.record('RECORD_UPDATED', user?.email || 'system', 'Menu Categories', 'SUCCESS', `Added new category: ${newCat.name}`);
      setNewCatName('');
    } catch (error: any) {
      alert("Failed to add category: " + error.message);
    }
  };

  const deleteCategory = async (id: string, name: string) => {
    if (items.some(i => i.category === id)) {
      alert('Cannot delete category because it contains items. Reassign those items first.');
      return;
    }
    if (window.confirm('Are you sure you want to delete this category?')) {
      try {
        await deleteDoc(doc(db, 'menu/categories/data', id));
        AuditLogger.record('RECORD_DELETED', user?.email || 'system', `Menu Categories (ID: ${id})`, 'SUCCESS', `Deleted category: ${name}`);
      } catch (error: any) {
        alert("Failed to delete category: " + error.message);
      }
    }
  };

  const saveCategoryEdit = async (id: string) => {
    try {
      await updateDoc(doc(db, 'menu/categories/data', id), { name: editingCatName });
      AuditLogger.record('RECORD_UPDATED', user?.email || 'system', `Menu Categories (ID: ${id})`, 'SUCCESS', `Renamed category to: ${editingCatName}`);
      setEditingCatId(null);
    } catch (error: any) {
      alert("Failed to update category: " + error.message);
    }
  };

  const moveCategory = async (index: number, direction: 'up' | 'down') => {
    if ((direction === 'up' && index === 0) || (direction === 'down' && index === categories.length - 1)) return;
    
    const newCats = [...categories];
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    
    const tempOrder = newCats[index].order;
    newCats[index].order = newCats[swapIndex].order;
    newCats[swapIndex].order = tempOrder;
    
    try {
      for (const cat of newCats) {
        await updateDoc(doc(db, 'menu/categories/data', cat.id), { order: cat.order });
      }
      AuditLogger.record('RECORD_UPDATED', user?.email || 'system', 'Menu Categories', 'SUCCESS', `Reordered categories`);
    } catch (error: any) {
      alert("Failed to reorder: " + error.message);
    }
  };

  const filteredItems = items.filter(item => {
    if (searchQuery && !item.name.toLowerCase().includes(searchQuery.toLowerCase()) && !item.description.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
    if (statusFilter !== 'All' && item.status !== statusFilter) return false;
    return true;
  });

  const getCategoryName = (id: string) => categories.find(c => c.id === id)?.name || 'Unknown Category';

  return (
    <div className="bg-white rounded-[3rem] p-10 shadow-sm border border-slate-50 flex flex-col min-h-[800px]">
      <div className="flex justify-between items-center mb-10 shrink-0">
        <div>
          <h3 className="text-2xl font-black text-slate-900 tracking-tighter">Menu Management</h3>
          <p className="text-slate-400 font-medium text-sm">Curate your offerings and categories</p>
        </div>
        
        <div className="flex gap-4">
          <div className="flex bg-slate-50 p-1 rounded-xl">
            <button 
              onClick={() => setActiveTab('items')}
              className={`px-4 py-2 text-sm font-black rounded-lg transition-all ${activeTab === 'items' ? 'bg-white shadow text-royal-blue' : 'text-slate-400 hover:text-slate-600'}`}
            >
              Menu Items
            </button>
            <button 
              onClick={() => setActiveTab('categories')}
              className={`px-4 py-2 text-sm font-black rounded-lg transition-all ${activeTab === 'categories' ? 'bg-white shadow text-royal-blue' : 'text-slate-400 hover:text-slate-600'}`}
            >
              Categories
            </button>
          </div>
          
          {activeTab === 'items' && (
            <button onClick={openAddModal} className="flex items-center gap-2 px-6 py-3 bg-royal-blue text-white rounded-2xl text-sm font-black shadow-xl shadow-royal-blue/20">
              <Plus className="w-4 h-4" /> Add Item
            </button>
          )}
        </div>
      </div>

      {activeTab === 'items' && (
        <div className="flex-1 flex flex-col space-y-6">
          <div className="flex gap-4 items-center">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search items..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border-none rounded-2xl pl-12 pr-6 py-3 focus:ring-2 focus:ring-royal-blue/20 outline-none font-bold text-slate-700"
              />
            </div>
            
            <div className="relative">
              <Filter className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="bg-slate-50 border-none rounded-2xl pl-10 pr-10 py-3 font-bold text-slate-600 outline-none appearance-none cursor-pointer"
              >
                <option value="All">All Categories</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-50 border-none rounded-2xl px-6 py-3 font-bold text-slate-600 outline-none cursor-pointer"
            >
              <option value="All">All Statuses</option>
              <option value="Available">Available</option>
              <option value="Sold Out">Sold Out</option>
              <option value="Hidden">Hidden</option>
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 overflow-y-auto pb-10">
            {filteredItems.map(item => (
              <div key={item.id} className="bg-white border border-slate-100 p-6 rounded-3xl hover:shadow-xl hover:border-royal-blue/20 transition-all flex flex-col h-full group">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
                      {item.photoURL ? (
                        <img src={item.photoURL} alt={item.name} className="w-full h-full object-cover" />
                      ) : (
                        <ImageIcon className="w-6 h-6 text-slate-300" />
                      )}
                    </div>
                    <div>
                      <h4 className="font-black text-slate-900 text-lg leading-tight line-clamp-1">{item.name}</h4>
                      <p className="text-xs font-black uppercase tracking-widest text-slate-400 mt-1">{getCategoryName(item.category)}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                      item.status === 'Available' ? 'bg-emerald-100 text-emerald-600' :
                      item.status === 'Sold Out' ? 'bg-red-100 text-red-600' : 'bg-slate-100 text-slate-500'
                    }`}>
                      {item.status}
                    </span>
                    {item.featured && (
                      <span className="bg-majestic-gold/10 text-majestic-gold px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">
                        Featured
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-sm font-medium text-slate-500 mb-6 line-clamp-2 min-h-[40px]">{item.description}</p>

                <div className="mt-auto pt-6 border-t border-slate-50 flex items-center justify-between">
                  <div>
                    <span className="text-xl font-black text-slate-900">${item.price.toFixed(2)}</span>
                    {item.variants?.length > 0 && (
                      <span className="text-xs font-bold text-slate-400 ml-2">({item.variants.length} variants)</span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => openEditModal(item)} className="p-2 text-slate-400 hover:text-royal-blue hover:bg-royal-blue/10 rounded-xl transition-all">
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button onClick={() => deleteItem(item.id, item.name)} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            
            {filteredItems.length === 0 && (
              <div className="col-span-full py-20 text-center flex flex-col items-center">
                <div className="w-20 h-20 bg-slate-50 flex items-center justify-center rounded-3xl mb-4">
                  <Search className="w-8 h-8 text-slate-300" />
                </div>
                <h4 className="text-lg font-black text-slate-900">No items found</h4>
                <p className="text-slate-400 font-medium mb-6">Try adjusting your filters or search query.</p>
                {items.length === 0 && (
                  <button 
                    onClick={async () => {
                      const { MENU_DATA } = await import('../constants');
                      const defaultCats = [
                        { id: 'cat-nepali', name: 'Nepali', order: 1 },
                        { id: 'cat-continental', name: 'Continental', order: 2 },
                        { id: 'cat-desserts', name: 'Desserts', order: 3 },
                        { id: 'cat-drinks', name: 'Drinks', order: 4 }
                      ];
                      for (const cat of defaultCats) {
                        if (!categories.find(c => c.name === cat.name)) {
                          await setDoc(doc(db, 'menu/categories/data', cat.id), cat);
                        }
                      }
                      for (const item of MENU_DATA) {
                        const targetCat = defaultCats.find(c => c.name === item.category)?.id || defaultCats[0].id;
                        await setDoc(doc(db, 'menu/items/data', item.id), { ...item, category: targetCat, photoURL: item.image });
                      }
                      alert('Demo data loaded successfully!');
                    }}
                    className="px-6 py-3 bg-slate-900 text-white rounded-xl text-sm font-black"
                  >
                    Load Initial Demo Data
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'categories' && (
        <div className="max-w-3xl mx-auto w-full space-y-6">
          <div className="bg-slate-50 p-6 rounded-3xl flex items-center gap-4 border border-slate-100">
            <input 
              type="text" 
              placeholder="New Category Name..." 
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addCategory()}
              className="flex-1 bg-white border-none rounded-2xl px-6 py-4 outline-none font-bold text-slate-700 shadow-sm"
            />
            <button onClick={addCategory} className="px-8 py-4 bg-royal-blue text-white rounded-2xl font-black shadow-xl shadow-royal-blue/20 hover:-translate-y-1 transition-all">
              Add Category
            </button>
          </div>

          <div className="space-y-3">
            {categories.map((cat, index) => (
              <div key={cat.id} className="flex items-center gap-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm group hover:border-royal-blue/20 transition-all">
                <div className="flex flex-col gap-1 text-slate-300 px-2 cursor-ns-resize">
                  <button onClick={() => moveCategory(index, 'up')} disabled={index === 0} className="hover:text-royal-blue disabled:opacity-30"><GripVertical className="w-4 h-4" /></button>
                </div>
                
                <div className="flex-1">
                  {editingCatId === cat.id ? (
                    <input 
                      autoFocus
                      type="text"
                      value={editingCatName}
                      onChange={(e) => setEditingCatName(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && saveCategoryEdit(cat.id)}
                      className="w-full bg-slate-50 rounded-xl px-4 py-2 font-black text-slate-900 outline-none"
                    />
                  ) : (
                    <div className="flex items-center gap-3">
                      <span className="font-black text-slate-900 text-lg">{cat.name}</span>
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-400 rounded text-[10px] font-black uppercase tracking-widest">{items.filter(i => i.category === cat.id).length} items</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 pr-2">
                  {editingCatId === cat.id ? (
                    <>
                      <button onClick={() => saveCategoryEdit(cat.id)} className="p-2 text-emerald-500 hover:bg-emerald-50 rounded-xl transition-all"><Check className="w-5 h-5" /></button>
                      <button onClick={() => setEditingCatId(null)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-xl transition-all"><X className="w-5 h-5" /></button>
                    </>
                  ) : (
                    <>
                      <button 
                        onClick={() => { setEditingCatId(cat.id); setEditingCatName(cat.name); }} 
                        className="p-2 text-slate-400 hover:text-royal-blue hover:bg-royal-blue/10 rounded-xl transition-all"
                      >
                        <Edit2 className="w-5 h-5" />
                      </button>
                      <button 
                        onClick={() => deleteCategory(cat.id, cat.name)} 
                        className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Item Modal */}
      {isItemModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-6 z-50">
          <div className="bg-white rounded-[3rem] w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center shrink-0">
              <h3 className="text-2xl font-black text-slate-900 tracking-tighter">{editingItem ? 'Edit Menu Item' : 'New Menu Item'}</h3>
              <button onClick={() => setIsItemModalOpen(false)} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-xl transition-all">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-8 overflow-y-auto flex-1 space-y-6">
              <div className="flex gap-6">
                {/* Photo Upload area */}
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="w-32 h-32 rounded-3xl border-2 border-dashed border-slate-200 bg-slate-50 flex flex-col items-center justify-center cursor-pointer hover:border-royal-blue hover:bg-royal-blue/5 transition-all relative overflow-hidden group shrink-0"
                >
                  {(formData.photoPreview || formData.photoURL) ? (
                    <img src={formData.photoPreview || formData.photoURL} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <>
                      <Camera className="w-8 h-8 text-slate-300 mb-2 group-hover:text-royal-blue transition-colors" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 group-hover:text-royal-blue transition-colors">Upload</span>
                    </>
                  )}
                  <input type="file" accept="image/*" ref={fileInputRef} onChange={handlePhotoUpload} className="hidden" />
                </div>
                
                <div className="flex-1 space-y-4">
                  <div>
                    <label className="text-xs font-black uppercase tracking-widest text-slate-400 block mb-2">Item Name</label>
                    <input 
                      type="text" 
                      value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})}
                      className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 font-bold text-slate-900 outline-none focus:ring-2 focus:ring-royal-blue/20"
                      placeholder="e.g. Wagyu Ribeye"
                    />
                  </div>
                  <div className="flex gap-4">
                    <div className="flex-1">
                      <label className="text-xs font-black uppercase tracking-widest text-slate-400 block mb-2">Category</label>
                      <select 
                        value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})}
                        className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 font-bold text-slate-900 outline-none focus:ring-2 focus:ring-royal-blue/20 cursor-pointer"
                      >
                        <option value="" disabled>Select Category</option>
                        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </div>
                    <div className="w-1/3">
                      <label className="text-xs font-black uppercase tracking-widest text-slate-400 block mb-2">Price ($)</label>
                      <input 
                        type="number" min="0" step="0.01"
                        value={formData.price} onChange={e => setFormData({...formData, price: parseFloat(e.target.value) || 0})}
                        className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 font-bold text-slate-900 outline-none focus:ring-2 focus:ring-royal-blue/20"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-black uppercase tracking-widest text-slate-400 block mb-2">Description</label>
                <textarea 
                  value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})}
                  rows={3}
                  className="w-full bg-slate-50 border-none rounded-xl px-4 py-3 font-medium text-slate-900 outline-none focus:ring-2 focus:ring-royal-blue/20 resize-none"
                  placeholder="Sumptuous description of the item..."
                />
              </div>

              <div className="flex gap-8 items-center bg-slate-50 p-6 rounded-2xl">
                <div className="flex-1">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-400 block mb-2">Status</label>
                  <div className="flex gap-2">
                    {['Available', 'Sold Out', 'Hidden'].map(status => (
                      <button
                        key={status}
                        onClick={() => setFormData({...formData, status: status as MenuItem['status']})}
                        className={`px-4 py-2 rounded-xl text-xs font-black transition-all border-2 ${
                          formData.status === status 
                            ? 'border-royal-blue bg-white text-royal-blue' 
                            : 'border-transparent text-slate-500 hover:bg-slate-100'
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="w-px h-10 bg-slate-200" />
                <div className="flex-1 flex items-center justify-center">
                  <label className="flex items-center gap-3 cursor-pointer group">
                    <input 
                      type="checkbox" 
                      className="hidden" 
                      checked={formData.featured}
                      onChange={e => setFormData({...formData, featured: e.target.checked})}
                    />
                    <div className={`w-12 h-6 rounded-full transition-all relative ${formData.featured ? 'bg-majestic-gold' : 'bg-slate-200'}`}>
                      <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-all ${formData.featured ? 'left-7' : 'left-1'}`} />
                    </div>
                    <span className="font-black text-sm text-slate-600 group-hover:text-slate-900">Featured Item</span>
                  </label>
                </div>
              </div>

              {/* Variants Section - Simplified for this implementation */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="text-xs font-black uppercase tracking-widest text-slate-400">Variants & Options (Optional)</label>
                  <button 
                    onClick={() => setFormData({
                      ...formData, 
                      variants: [...(formData.variants || []), { id: `var-${Date.now()}`, name: '', price: 0 }]
                    })}
                    className="text-xs font-black text-royal-blue hover:underline"
                  >
                    + Add Variant
                  </button>
                </div>
                
                {formData.variants && formData.variants.length > 0 ? (
                  <div className="space-y-3">
                    {formData.variants.map((v, i) => (
                      <div key={v.id} className="flex gap-3 items-center bg-slate-50 p-2 rounded-xl">
                        <input 
                          type="text" placeholder="e.g. Large, Extra Sauce" 
                          value={v.name}
                          onChange={(e) => {
                            const newVars = [...formData.variants!];
                            newVars[i].name = e.target.value;
                            setFormData({...formData, variants: newVars});
                          }}
                          className="flex-1 bg-white border-none rounded-lg px-3 py-2 text-sm font-bold outline-none"
                        />
                        <div className="w-24 relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-bold">$</span>
                          <input 
                            type="number" min="0" step="0.01" value={v.price}
                            onChange={(e) => {
                              const newVars = [...formData.variants!];
                              newVars[i].price = parseFloat(e.target.value) || 0;
                              setFormData({...formData, variants: newVars});
                            }}
                            className="w-full bg-white border-none rounded-lg pl-6 pr-3 py-2 text-sm font-bold outline-none"
                          />
                        </div>
                        <button 
                          onClick={() => {
                            const newVars = formData.variants!.filter(va => va.id !== v.id);
                            setFormData({...formData, variants: newVars});
                          }}
                          className="p-2 text-slate-400 hover:text-red-500 rounded-lg transition-all"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 border-2 border-dashed border-slate-100 rounded-2xl bg-slate-50/50">
                    <p className="text-xs font-bold text-slate-400">No variants added. Base price will be applied.</p>
                  </div>
                )}
              </div>
            </div>

            <div className="p-6 border-t border-slate-100 flex justify-end gap-3 shrink-0 bg-slate-50/50">
              <button 
                onClick={() => setIsItemModalOpen(false)}
                className="px-6 py-3 bg-white text-slate-600 rounded-xl font-black shadow-sm hover:shadow transition-all"
              >
                Cancel
              </button>
              <button 
                onClick={saveItem}
                className="px-8 py-3 bg-royal-blue text-white rounded-xl font-black shadow-lg shadow-royal-blue/20 hover:-translate-y-0.5 transition-all"
              >
                {editingItem ? 'Save Changes' : 'Create Item'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
