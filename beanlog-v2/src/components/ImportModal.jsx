import React from 'react';

export const ImportModal = ({ isOpen, onClose, importUrl, setImportUrl, onImport }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-[70] bg-black/50 dark:bg-black/70 flex items-center justify-center p-4 animate-in fade-in" onClick={onClose}>
            <div className="bg-white dark:bg-slate-900 w-full max-w-xs rounded-2xl p-6 shadow-xl animate-pop space-y-4" onClick={e => e.stopPropagation()}>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">공유 링크로 원두 추가</h3>
                <input 
                    className="w-full bg-slate-100 dark:bg-slate-800 dark:text-white p-3 rounded-xl text-sm font-bold outline-none" 
                    placeholder="https://..." 
                    value={importUrl} 
                    onChange={(e) => setImportUrl(e.target.value)} 
                />
                <div className="flex gap-2">
                    <button onClick={onClose} className="flex-1 py-3 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-xl font-bold">취소</button>
                    <button onClick={onImport} className="flex-1 py-3 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-xl font-bold">불러오기</button>
                </div>
            </div>
        </div>
    );
};
