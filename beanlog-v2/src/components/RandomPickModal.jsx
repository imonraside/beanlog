import React from 'react';
import { Sparkles, X } from 'lucide-react';

export const RandomPickModal = ({ isOpen, randomBean, onClose, onDetailClick }) => {
    if (!isOpen || !randomBean) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/40 dark:bg-black/70 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]" onClick={onClose}>
            <div className="w-full max-w-xs bg-white dark:bg-slate-900 rounded-3xl shadow-2xl relative overflow-hidden animate-[scaleIn_0.2s_ease-out]" style={{ animation: 'pop 0.3s cubic-bezier(0.16, 1, 0.3, 1)' }} onClick={e => e.stopPropagation()}>
                <div className="bg-amber-50 dark:bg-amber-900/20 p-4 flex justify-between items-center border-b border-amber-100 dark:border-amber-900/30">
                    <div className="flex items-center gap-1.5 text-amber-600">
                        <Sparkles size={16} fill="currentColor" />
                        <span className="text-xs font-bold uppercase tracking-wider">Today's Pick</span>
                    </div>
                    <button onClick={onClose} className="bg-white dark:bg-slate-800 text-slate-400 p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"><X size={16}/></button>
                </div>
                <div className="p-6 pt-5 text-center flex flex-col items-center gap-1">
                    <h2 className="text-xl font-black text-slate-900 dark:text-white leading-tight mb-1 break-keep word-keep">{randomBean.name}</h2>
                    <div className="flex flex-wrap justify-center gap-1.5 mb-4">
                        {randomBean.country && <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded text-[10px] font-bold border border-slate-200 dark:border-slate-700">{randomBean.country}</span>}
                        {randomBean.roastingLevel && <span className="px-2 py-0.5 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 rounded text-[10px] font-bold border border-amber-100 dark:border-amber-900/30">{randomBean.roastingLevel}</span>}
                    </div>
                    {randomBean.notes && (<p className="text-xs text-slate-400 mb-6 line-clamp-1">"{randomBean.notes}"</p>)}
                    <button onClick={onDetailClick} className="px-6 py-2.5 bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-slate-200 text-white dark:text-slate-900 rounded-xl text-xs font-bold transition-all active:scale-95 shadow-lg shadow-slate-200 dark:shadow-none">상세 정보 보기</button>
                </div>
            </div>
        </div>
    );
};
