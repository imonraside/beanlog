import React from 'react';
import { ChevronLeft, Calculator, PenTool, Palette, Trash2 } from 'lucide-react';
import { RadarChart } from '../Charts';
import { calcAvg } from '../utils';

export const TastingEditView = ({
    tastingForm,
    setTastingForm,
    setShowScorePopup,
    setPickerTarget,
    setShowFlavorPicker,
    tastingDescRef,
    tastingMemoRef,
    editTastingIdx,
    handleDeleteTasting,
    handleSaveTasting,
    isSaving,
    goBack
}) => {
    return (
        <div className="flex flex-col h-full bg-white dark:bg-slate-900">
            <header className="p-4 border-b dark:border-slate-800 flex justify-between items-center sticky top-0 z-10 bg-white dark:bg-slate-900">
                <button onClick={goBack} className="p-2"><ChevronLeft/></button>
                <h1 className="font-black dark:text-white">평가 작성</h1>
                <button onClick={handleSaveTasting} disabled={isSaving} className="bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-5 py-2 rounded-full text-xs font-bold disabled:bg-slate-300 dark:disabled:bg-slate-700">
                    {isSaving ? '저장...' : '완료'}
                </button>
            </header>
            <main className="flex-1 overflow-y-auto p-6 space-y-8 pb-64">
                <input type="date" className="w-full bg-slate-50 dark:bg-slate-800 dark:text-white p-3 rounded-2xl text-center font-bold outline-none" value={tastingForm.date} onChange={e => setTastingForm({...tastingForm, date: e.target.value})}/>
                
                <div className="flex items-center justify-between">
                    <div className="text-center flex-1 flex flex-col items-center">
                        <div className="relative">
                            <div className="inline-flex items-center justify-center w-24 h-24 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-3xl text-4xl font-black shadow-xl mb-2">
                                {tastingForm.isManualTotal ? (
                                    <input type="number" className="w-full bg-transparent text-center text-white dark:text-slate-900 outline-none" value={tastingForm.totalScore || ""} onChange={(e) => setTastingForm(prev => ({ ...prev, totalScore: e.target.value }))} placeholder="0.0"/>
                                ) : (
                                    calcAvg(tastingForm.scores)
                                )}
                            </div>
                            <button onClick={() => setTastingForm(prev => { const nextMode = !prev.isManualTotal; return { ...prev, isManualTotal: nextMode, totalScore: nextMode ? calcAvg(prev.scores) : undefined }; })} className="absolute -right-2 -top-2 bg-white dark:bg-slate-800 text-slate-900 dark:text-white p-1.5 rounded-full shadow-md border dark:border-slate-700">
                                {tastingForm.isManualTotal ? <Calculator size={12}/> : <PenTool size={12}/>}
                            </button>
                        </div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase">{tastingForm.isManualTotal ? "Manual Score" : "Total Score"}</p>
                    </div>
                    <div className="flex-1 flex justify-center cursor-pointer relative active:scale-95 transition-transform" onClick={() => setShowScorePopup(true)}>
                        <RadarChart scores={tastingForm.scores} maxScore={tastingForm.isIntensity ? 5 : 10} />
                    </div>
                </div>
                
                <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Keywords</label>
                    <div className="relative">
                        <input className="w-full bg-amber-50 dark:bg-amber-900/20 p-4 pr-12 rounded-xl text-sm font-bold text-amber-900 dark:text-amber-400 outline-none placeholder-amber-900/30" placeholder="산미, 단맛 (콤마 구분)" value={tastingForm.notes} onChange={e => setTastingForm({...tastingForm, notes: e.target.value})}/>
                        <button onClick={() => { setPickerTarget('tasting'); setShowFlavorPicker(true); }} className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-white dark:bg-slate-800 rounded-lg shadow-sm text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900/30"><Palette size={16}/></button>
                    </div>
                </div>
                
                <textarea 
                    ref={tastingDescRef} 
                    className="w-full bg-amber-50 dark:bg-amber-900/20 p-4 rounded-2xl min-h-[6rem] text-sm font-medium text-amber-900 dark:text-amber-400 outline-none resize-none overflow-hidden" 
                    placeholder="맛에 대한 자세한 평가" 
                    value={tastingForm.desc} 
                    onChange={e => setTastingForm({...tastingForm, desc: e.target.value})} 
                    onFocus={(e) => setTimeout(() => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300)}
                />
                <textarea 
                    ref={tastingMemoRef} 
                    className="w-full bg-slate-50 dark:bg-slate-800 dark:text-white p-4 rounded-2xl min-h-[8rem] text-sm outline-none resize-none overflow-hidden" 
                    placeholder="레시피 / 메모" 
                    value={tastingForm.memo} 
                    onChange={e => setTastingForm({...tastingForm, memo: e.target.value})} 
                    onFocus={(e) => setTimeout(() => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300)}
                />
                
                {editTastingIdx !== null && (
                    <button onClick={handleDeleteTasting} className="w-full py-4 text-red-500 font-bold bg-red-50 dark:bg-red-900/20 rounded-2xl flex items-center justify-center gap-2 mt-4">
                        <Trash2 size={16}/> 이 기록 삭제
                    </button>
                )}
            </main>
        </div>
    );
};
