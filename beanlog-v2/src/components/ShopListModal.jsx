import React from 'react';
import { ShoppingBag, Plus, X, ExternalLink, Trash2 } from 'lucide-react';

export const ShopListModal = ({ 
    isOpen, 
    onClose, 
    combinedShops, 
    openLink, 
    onDeleteShop,
    showAddShopModal,
    setShowAddShopModal,
    newShop,
    setNewShop,
    onAddShop
}) => {
    if (!isOpen) return null;
    return (
        <>
            <div className="fixed inset-0 z-[70] bg-black/50 dark:bg-black/70 flex items-end" onClick={onClose}>
                <div className="w-full bg-white dark:bg-slate-900 rounded-t-3xl h-[60%] p-5 flex flex-col animate-slide-up" onClick={e => e.stopPropagation()}>
                    <div className="flex justify-between items-center mb-4">
                        <h2 className="font-bold text-lg dark:text-white flex items-center gap-2"><ShoppingBag size={20}/> 구매처 목록</h2>
                        <div className="flex items-center gap-2">
                            <button onClick={() => setShowAddShopModal(true)} className="px-3 py-1.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-full text-xs font-bold flex items-center gap-1"><Plus size={14}/> 추가</button>
                            <button onClick={onClose} className="p-1.5 bg-slate-100 dark:bg-slate-800 rounded-full text-slate-400"><X size={18}/></button>
                        </div>
                    </div>
                    <div className="flex-1 overflow-y-auto space-y-2 pb-10">
                        {combinedShops.length === 0 ? (
                            <div className="text-center py-10 text-slate-400 text-sm">등록된 구매처가 없습니다.</div>
                        ) : (
                            combinedShops.map(shop => (
                                <div key={shop.id || shop.name} className="bg-slate-50 dark:bg-slate-800 p-3 rounded-xl flex justify-between items-center">
                                    <div className="flex-1 min-w-0">
                                        <h3 className="font-bold dark:text-white truncate">{shop.name}</h3>
                                        {shop.url && <p className="text-xs text-slate-400 truncate">{shop.url}</p>}
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0 ml-2">
                                        {shop.url && <button onClick={() => openLink(shop.url)} className="p-2 bg-white dark:bg-slate-700 rounded-full text-blue-500"><ExternalLink size={16}/></button>}
                                        {shop.isManaged && <button onClick={(e) => onDeleteShop(shop.id, e)} className="p-2 bg-white dark:bg-slate-700 rounded-full text-red-400"><Trash2 size={16}/></button>}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {showAddShopModal && (
                <div className="fixed inset-0 z-[80] bg-black/60 flex items-center justify-center p-4" onClick={() => setShowAddShopModal(false)}>
                    <div className="bg-white dark:bg-slate-900 w-full max-w-xs rounded-2xl p-6 shadow-xl animate-pop space-y-4" onClick={e => e.stopPropagation()}>
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white">새 구매처 추가</h3>
                        <input 
                            className="w-full bg-slate-100 dark:bg-slate-800 dark:text-white p-3 rounded-xl text-sm font-bold outline-none" 
                            placeholder="구매처 이름" 
                            value={newShop.name} 
                            onChange={(e) => setNewShop({...newShop, name: e.target.value})} 
                        />
                        <input 
                            className="w-full bg-slate-100 dark:bg-slate-800 dark:text-white p-3 rounded-xl text-sm font-bold outline-none" 
                            placeholder="웹사이트 URL (선택)" 
                            value={newShop.url} 
                            onChange={(e) => setNewShop({...newShop, url: e.target.value})} 
                        />
                        <div className="flex gap-2 pt-2">
                            <button onClick={() => setShowAddShopModal(false)} className="flex-1 py-3 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-xl font-bold">취소</button>
                            <button onClick={onAddShop} className="flex-1 py-3 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-xl font-bold">추가</button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};
