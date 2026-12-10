import React from 'react';
import { 
    ChevronLeft, Camera, FileText, CheckCircle2, RefreshCw, Zap, X, ShoppingBag, Palette, Trash2
} from 'lucide-react';
import { formatTime } from '../utils';

export const BeanEditView = ({
    beanForm,
    setBeanForm,
    tempOcrImage,
    onSelectFile,
    runOCR,
    isProcessing,
    ocrElapsedSec,
    isSaving,
    handleSaveBean,
    goBack,
    addBlendInfo,
    removeBlendInfo,
    updateBlendInfo,
    handleShopChange,
    showShopSuggestions,
    setShowShopSuggestions,
    combinedShops,
    setPickerTarget,
    setShowFlavorPicker,
    beanFlavorDescRef,
    beanMemoRef,
    selectedId,
    handleDelete
}) => {
    return (
        <div className="flex flex-col h-full bg-white dark:bg-slate-900">
            <header className="p-4 pt-4 border-b dark:border-slate-800 flex justify-between items-center sticky top-0 z-10 bg-white dark:bg-slate-900">
                <button onClick={goBack} className="p-2"><ChevronLeft/></button>
                <h1 className="font-black dark:text-white">원두 입력</h1>
                <button onClick={handleSaveBean} disabled={isSaving} className="bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-2 rounded-full text-xs font-bold disabled:bg-slate-300 dark:disabled:bg-slate-700">
                    {isSaving ? '저장...' : '완료'}
                </button>
            </header>
            <main className="flex-1 overflow-y-auto p-6 space-y-6 pb-64">
                <div className="flex gap-4">
                    <label className="flex-1 aspect-square bg-slate-100 dark:bg-slate-800 rounded-2xl flex flex-col items-center justify-center border-2 border-dashed dark:border-slate-700 relative overflow-hidden active:scale-95 transition-transform">
                        {beanForm.mainImage ? (
                            <img src={beanForm.mainImage} className="w-full h-full object-cover"/>
                        ) : (
                            <>
                                <Camera size={24} className="text-slate-400"/>
                                <span className="text-[10px] font-bold text-slate-400 mt-1">대표사진</span>
                            </>
                        )}
                        <input type="file" className="hidden" accept="image/*" onChange={(e) => onSelectFile(e, 'main')} />
                    </label>
                    <label className="flex-1 aspect-square bg-blue-50 dark:bg-blue-900/20 rounded-2xl flex flex-col items-center justify-center border-2 border-dashed border-blue-200 dark:border-blue-900/30 relative overflow-hidden active:scale-95 transition-transform">
                        {tempOcrImage ? (
                            <>
                                <img src={tempOcrImage} className="w-full h-full object-cover opacity-50"/>
                                <CheckCircle2 className="absolute text-blue-600" size={24}/>
                            </>
                        ) : (
                            <>
                                <FileText size={24} className="text-blue-400"/>
                                <span className="text-[10px] font-bold text-blue-400 mt-1">OCR 분석용</span>
                            </>
                        )}
                        <input type="file" className="hidden" accept="image/*" onChange={(e) => onSelectFile(e, 'ocr')} />
                    </label>
                </div>
                
                <button onClick={runOCR} disabled={isProcessing} className="w-full py-3 bg-blue-100 dark:bg-blue-900/40 text-blue-900 dark:text-blue-300 font-bold rounded-2xl flex items-center justify-center gap-2">
                    {isProcessing ? <RefreshCw className="animate-spin" size={16}/> : <Zap size={16}/>} 
                    {isProcessing ? <span>분석 중... <span className="tabular-nums opacity-70">{formatTime(ocrElapsedSec || 0)}</span></span> : "AI 정보 자동 입력"}
                </button>
                
                <div className="space-y-4">
                    <input 
                        className="w-full text-2xl font-black border-b dark:border-slate-800 py-2 outline-none bg-transparent dark:text-white" 
                        placeholder="원두 이름 (필수)" 
                        value={beanForm.name} 
                        onChange={e => setBeanForm({...beanForm, name: e.target.value})}
                    />
                    <div className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-800 rounded-xl">
                        <input type="checkbox" checked={beanForm.isBlend} onChange={e => setBeanForm({...beanForm, isBlend: e.target.checked})} className="w-5 h-5 accent-slate-900"/>
                        <label className="text-sm font-bold text-slate-700 dark:text-slate-300">블렌드 원두 (Blend)</label>
                    </div>
                    {beanForm.isBlend ? (
                        <div className="space-y-3 bg-slate-50 dark:bg-slate-800 p-4 rounded-xl">
                            <div className="flex justify-between items-center">
                                <h3 className="text-xs font-bold text-slate-400 uppercase">블렌딩 정보</h3>
                                <button onClick={addBlendInfo} className="text-xs font-bold text-blue-500">+ 추가</button>
                            </div>
                            {(beanForm.blendInfo || []).map((info, idx) => (
                                <div key={idx} className="relative border-t border-slate-200 dark:border-slate-700 pt-3 mt-3 first:border-t-0 first:pt-0 first:mt-0">
                                    <div className="space-y-2">
                                        <div className="flex gap-2">
                                            <input className="flex-1 bg-white dark:bg-slate-900 dark:text-white p-2 rounded-lg text-sm font-bold outline-none border border-slate-200 dark:border-slate-700" placeholder="국가" value={info.country} onChange={e => updateBlendInfo(idx, 'country', e.target.value)} />
                                            <input className="w-24 bg-white dark:bg-slate-900 dark:text-white p-2 rounded-lg text-sm font-bold outline-none border border-slate-200 dark:border-slate-700" placeholder="비율 (%)" value={info.ratio} onChange={e => updateBlendInfo(idx, 'ratio', e.target.value)} />
                                        </div>
                                        <input className="w-full bg-white dark:bg-slate-900 dark:text-white p-2 rounded-lg text-sm font-bold outline-none border border-slate-200 dark:border-slate-700" placeholder="품종" value={info.variety} onChange={e => updateBlendInfo(idx, 'variety', e.target.value)} />
                                    </div>
                                    <button onClick={() => removeBlendInfo(idx)} className="absolute top-3 right-0 p-1 text-slate-400 hover:text-red-500"><X size={14}/></button>
                                </div>
                            ))}
                            {(!beanForm.blendInfo || beanForm.blendInfo.length === 0) && <div className="text-center text-xs text-slate-400 py-2">블렌딩 정보를 추가해주세요.</div>}
                            <input className="w-full bg-white dark:bg-slate-900 dark:text-white p-3 rounded-xl text-sm font-bold outline-none border border-slate-200 dark:border-slate-700 mt-2" placeholder="로스팅 포인트" value={beanForm.roastingLevel} onChange={e => setBeanForm({...beanForm, roastingLevel: e.target.value})}/>
                        </div>
                    ) : (
                        <>
                            <div className="grid grid-cols-2 gap-3">
                                <input className="bg-slate-50 dark:bg-slate-800 dark:text-white p-3 rounded-xl text-sm font-bold outline-none" placeholder="나라 (Country)" value={beanForm.country} onChange={e => setBeanForm({...beanForm, country: e.target.value})}/>
                                <input className="bg-slate-50 dark:bg-slate-800 dark:text-white p-3 rounded-xl text-sm font-bold outline-none" placeholder="지역 (Region)" value={beanForm.region} onChange={e => setBeanForm({...beanForm, region: e.target.value})}/>
                                <input className="bg-slate-50 dark:bg-slate-800 dark:text-white p-3 rounded-xl text-sm font-bold outline-none" placeholder="품종" value={beanForm.variety} onChange={e => setBeanForm({...beanForm, variety: e.target.value})}/>
                                <input className="bg-slate-50 dark:bg-slate-800 dark:text-white p-3 rounded-xl text-sm font-bold outline-none" placeholder="가공 방식" value={beanForm.processing} onChange={e => setBeanForm({...beanForm, processing: e.target.value})}/>
                                <input className="bg-slate-50 dark:bg-slate-800 dark:text-white p-3 rounded-xl text-sm font-bold outline-none" placeholder="고도 (m)" value={beanForm.altitude} onChange={e => setBeanForm({...beanForm, altitude: e.target.value})}/>
                                <input className="bg-slate-50 dark:bg-slate-800 dark:text-white p-3 rounded-xl text-sm font-bold outline-none" placeholder="로스팅 포인트" value={beanForm.roastingLevel} onChange={e => setBeanForm({...beanForm, roastingLevel: e.target.value})}/>
                            </div>
                            <input className="w-full bg-slate-50 dark:bg-slate-800 dark:text-white p-3 rounded-xl text-sm font-bold outline-none" placeholder="생산자/농장" value={beanForm.producer} onChange={e => setBeanForm({...beanForm, producer: e.target.value})}/>
                        </>
                    )}
                    
                    <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-xl flex flex-col justify-center">
                        <label className="text-[10px] font-bold text-slate-400 uppercase mb-1">로스팅 날짜</label>
                        <input type="date" className="bg-transparent font-bold outline-none w-full dark:text-white" value={beanForm.roastingDate} onChange={e => setBeanForm({...beanForm, roastingDate: e.target.value})}/>
                    </div>
                    
                    <div className="space-y-3 pt-2">
                        <h3 className="text-xs font-bold text-slate-400 uppercase">구매 정보</h3>
                        <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-xl flex flex-col justify-center">
                            <label className="text-[10px] font-bold text-slate-400 uppercase mb-1">구매일 (Purchase Date)</label>
                            <input type="date" className="bg-transparent font-bold outline-none w-full dark:text-white" value={beanForm.purchaseDate} onChange={e => setBeanForm({...beanForm, purchaseDate: e.target.value})}/>
                        </div>
                        <div className="space-y-1 relative z-20">
                            <label className="text-xs font-bold text-slate-500 dark:text-slate-400 ml-1">구매처 (Shop)</label>
                            <div className="relative">
                                <ShoppingBag className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18}/>
                                <input className="w-full bg-slate-100 dark:bg-slate-800 dark:text-white p-3 pl-10 rounded-xl text-sm font-bold outline-none" placeholder="예: Momos Coffee" value={beanForm.shop} onChange={handleShopChange} onFocus={() => setShowShopSuggestions(true)} onBlur={() => setTimeout(() => setShowShopSuggestions(false), 200)} autoComplete="off" />
                                {showShopSuggestions && (
                                    <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-100 dark:border-slate-700 max-h-40 overflow-y-auto z-30">
                                        {[...new Set(combinedShops.map(s => s.name).filter(Boolean))].filter(s => s.toLowerCase().includes((beanForm.shop || "").toLowerCase())).map((shop, i) => (
                                            <button key={i} className="w-full text-left px-4 py-3 text-sm font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 border-b border-slate-50 dark:border-slate-700 last:border-0" onClick={() => handleShopChange({ target: { value: shop } })}>{shop}</button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                        <input className="w-full bg-slate-50 dark:bg-slate-800 dark:text-white p-3 rounded-xl text-sm font-bold outline-none" placeholder="구매 URL (http://...)" value={beanForm.purchaseUrl} onChange={e => setBeanForm({...beanForm, purchaseUrl: e.target.value})}/>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="col-span-2"></div>
                            <input className="bg-slate-50 dark:bg-slate-800 dark:text-white p-3 rounded-xl text-sm font-bold outline-none" placeholder="용량 (g)" value={beanForm.weight} onChange={e => setBeanForm({...beanForm, weight: e.target.value})}/>
                            <input className="bg-slate-50 dark:bg-slate-800 dark:text-white p-3 rounded-xl text-sm font-bold outline-none" placeholder="가격 (원)" value={beanForm.price} onChange={e => setBeanForm({...beanForm, price: e.target.value})}/>
                        </div>
                        <input className="w-full bg-slate-50 dark:bg-slate-800 dark:text-white p-3 rounded-xl text-sm font-bold outline-none" placeholder="한 잔 가격 (카페)" value={beanForm.pricePerCup} onChange={e => setBeanForm({...beanForm, pricePerCup: e.target.value})}/>
                    </div>
                    
                    <div className="space-y-2">
                        <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Flavor Keywords</label>
                        <div className="relative">
                            <input className="w-full bg-amber-50 dark:bg-amber-900/20 p-4 pr-12 rounded-xl text-sm font-bold text-amber-900 dark:text-amber-400 outline-none placeholder-amber-900/30" placeholder="베리, 초콜릿 (콤마 구분)" value={beanForm.notes} onChange={e => setBeanForm({...beanForm, notes: e.target.value})}/>
                            <button onClick={() => { setPickerTarget('bean'); setShowFlavorPicker(true); }} className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-white dark:bg-slate-800 rounded-lg shadow-sm text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900/30"><Palette size={16}/></button>
                        </div>
                    </div>
                    
                    <textarea 
                        ref={beanFlavorDescRef} 
                        className="w-full bg-amber-50 dark:bg-amber-900/20 p-4 rounded-2xl min-h-[6rem] text-sm font-medium text-amber-900 dark:text-amber-400 outline-none resize-none overflow-hidden" 
                        placeholder="향미에 대한 자세한 설명 (줄글)" 
                        value={beanForm.flavorDesc} 
                        onChange={e => setBeanForm({...beanForm, flavorDesc: e.target.value})} 
                        onFocus={(e) => setTimeout(() => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300)}
                    />
                    <textarea 
                        ref={beanMemoRef} 
                        className="w-full bg-slate-50 dark:bg-slate-800 dark:text-white p-4 rounded-2xl min-h-[6rem] text-sm outline-none resize-none overflow-hidden" 
                        placeholder="메모" 
                        value={beanForm.memo} 
                        onChange={e => setBeanForm({...beanForm, memo: e.target.value})} 
                        onFocus={(e) => setTimeout(() => e.target.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300)}
                    />
                </div>
                
                {selectedId && <button onClick={handleDelete} className="w-full py-4 text-red-500 font-bold bg-red-50 dark:bg-red-900/20 rounded-2xl flex items-center justify-center gap-2"><Trash2 size={18}/> 삭제</button>}
            </main>
        </div>
    );
};
