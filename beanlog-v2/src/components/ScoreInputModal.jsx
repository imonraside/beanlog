import React from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { ScoreButton, ScoreButtonPlus } from '../Buttons';
import { TASTE_ITEMS } from '../constants';

export const ScoreInputModal = ({ 
    isOpen, 
    onClose, 
    tastingForm, 
    setTastingForm, 
    updateScore 
}) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-[70] bg-black/50 dark:bg-black/70 flex items-center justify-center p-4 animate-in fade-in" onClick={onClose}>
            <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-3xl p-6 shadow-xl animate-pop space-y-6" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white">점수 입력</h3>
                        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
                            <button 
                                onClick={() => setTastingForm(prev => ({ ...prev, isIntensity: false }))} 
                                className={`px-3 py-1 text-xs font-bold rounded-md transition-colors ${!tastingForm.isIntensity ? 'bg-white dark:bg-slate-600 text-slate-900 dark:text-white shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'}`}
                            >
                                점수
                            </button>
                            <button 
                                onClick={() => setTastingForm(prev => ({ ...prev, isIntensity: true, isManualTotal: true }))} 
                                className={`px-3 py-1 text-xs font-bold rounded-md transition-colors ${tastingForm.isIntensity ? 'bg-white dark:bg-slate-600 text-slate-900 dark:text-white shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'}`}
                            >
                                세기
                            </button>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-1.5 bg-slate-100 dark:bg-slate-800 rounded-full text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"><X size={18}/></button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                    {TASTE_ITEMS.map(item => (
                        <div key={item.id} className="bg-slate-50 dark:bg-slate-800 p-3 rounded-2xl flex flex-col items-center justify-center gap-2">
                            <span className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">{item.label}</span>
                            {!tastingForm.isIntensity ? (
                                <div className="flex items-center gap-2">
                                    <ScoreButton onClick={() => updateScore(item.id, -0.1)} icon={<Minus size={14} className="text-slate-400"/>} />
                                    <input type="number" value={tastingForm.scores[item.id]} onChange={(e) => setTastingForm(prev => ({ ...prev, scores: { ...prev.scores, [item.id]: e.target.value } }))} className="w-12 text-center font-black text-xl bg-transparent outline-none p-0 m-0 border-0 focus:ring-0 dark:text-white" />
                                    <ScoreButtonPlus onClick={() => updateScore(item.id, +0.1)} icon={<Plus size={14} className="text-white"/>} />
                                </div>
                            ) : (
                                <div className="flex items-center gap-1 w-full h-8 px-1">
                                    {[1, 2, 3, 4, 5].map(level => {
                                        const currentScore = parseFloat(tastingForm.scores[item.id]) || 0;
                                        const isActive = Math.round(currentScore) >= level;
                                        const isCurrent = Math.round(currentScore) === level;
                                        const colors = ['bg-amber-200 dark:bg-amber-900/60', 'bg-amber-300 dark:bg-amber-800/80', 'bg-orange-400 dark:bg-orange-700', 'bg-orange-500 dark:bg-orange-600', 'bg-red-500 dark:bg-red-500'];
                                        return (
                                            <button 
                                                key={level}
                                                onClick={() => setTastingForm(prev => ({ ...prev, scores: { ...prev.scores, [item.id]: level } }))}
                                                className={`flex-1 rounded-md transition-all h-full ${isActive ? colors[level-1] + ' shadow-sm' : 'bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600'} ${isCurrent ? 'scale-110 shadow-md ring-1 ring-black/5 dark:ring-white/10' : ''}`}
                                            />
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
                <button onClick={onClose} className="w-full py-3 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-xl font-bold">확인</button>
            </div>
        </div>
    );
};
