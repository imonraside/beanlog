import React, { useState, useRef, useEffect } from 'react';
import { 
    ChevronLeft, Package2, Snowflake, MapPin, Tag, Layers, User, Mountain, Flame, Calendar, 
    Quote, ShoppingBag, ExternalLink, HeartHandshake, Image as ImageIcon, FileText, Trash2, X
} from 'lucide-react';
import { CustomBeanIcon } from '../Icons';
import { INITIAL_TASTING, getLocalDateString } from '../constants';
import { getFlagEmoji, getRoastAge, parseTags, calcPricePer100g, getDisplayScore } from '../utils';

export const BeanDetailView = ({
    activeBean,
    beans,
    setBeans,
    goBack,
    setBeanForm,
    setTempOcrImage,
    updateView,
    isActiveBeanFree,
    openLink,
    idb,
    STORAGE_KEY,
    setTastingForm,
    setEditTastingIdx,
    handleTouchStart,
    handleTouchEnd,
    isLongPress,
    tastingMenuIdx,
    setTastingMenuIdx,
    openShareModal,
    handleTextShare,
    handleDeleteTastingItem,
    VIEW,
    mainRef,
    showToastMsg
}) => {
    const [draftRemaining, setDraftRemaining] = useState(null);
    const draftRemainingRef = useRef(null);
    const saveTimerRef = useRef(null);
    const beansRef = useRef(beans);
    const savingRef = useRef(null);

    useEffect(() => {
        beansRef.current = beans;
    }, [beans]);

    useEffect(() => {
        return () => {
            if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
        };
    }, []);

    const persistedRemaining = activeBean.remainingWeight !== undefined ? activeBean.remainingWeight : activeBean.weight;
    const displayedRemaining = (draftRemaining && String(draftRemaining.beanId) === String(activeBean.id))
        ? draftRemaining.value
        : persistedRemaining;

    const clearDraftIfMatches = (pending) => {
        const draft = draftRemainingRef.current;
        if (draft && String(draft.beanId) === String(activeBean.id) && draft.value === pending) {
            draftRemainingRef.current = null;
            setDraftRemaining(null);
        }
    };

    const commitRemainingWeight = async (overrideVal) => {
        if (saveTimerRef.current) {
            clearTimeout(saveTimerRef.current);
            saveTimerRef.current = null;
        }
        const draft = draftRemainingRef.current;
        const draftValue = (draft && String(draft.beanId) === String(activeBean.id)) ? draft.value : null;
        const pending = draftValue !== null ? draftValue : overrideVal;
        if (pending === null || pending === undefined) return;
        // 같은 값의 중복 커밋(pointerup/blur 등 연속 발화) 방지
        if (savingRef.current === pending) return;

        const targetBean = beansRef.current.find(b => String(b.id) === String(activeBean.id));
        if (!targetBean) {
            clearDraftIfMatches(pending);
            return;
        }

        const isFinished = pending === 0;
        const currentSaved = targetBean.remainingWeight !== undefined ? Number(targetBean.remainingWeight) : Number(targetBean.weight);
        if (pending === currentSaved && targetBean.isFinished === isFinished) {
            clearDraftIfMatches(pending);
            return;
        }

        const updatedBeans = beansRef.current.map(b =>
            String(b.id) === String(targetBean.id)
                ? { ...b, remainingWeight: pending, isFinished }
                : b
        );
        savingRef.current = pending;
        try {
            if (await idb.set(`${STORAGE_KEY}_data`, updatedBeans)) {
                setBeans(updatedBeans);
                // 부모 상태가 새 값을 반영한 뒤에만 드래프트 해제.
                // 대기 중 더 움직였다면 새 드래프트는 보존된다.
                clearDraftIfMatches(pending);
            } else {
                // 실패 시에만 롤백
                clearDraftIfMatches(pending);
                showToastMsg?.("저장에 실패했습니다.");
            }
        } finally {
            if (savingRef.current === pending) savingRef.current = null;
        }
    };

    const handleRemainingChange = (e) => {
        const remaining = parseInt(e.target.value, 10);
        draftRemainingRef.current = { beanId: activeBean.id, value: remaining };
        setDraftRemaining({ beanId: activeBean.id, value: remaining });
        if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
        saveTimerRef.current = setTimeout(() => {
            commitRemainingWeight(remaining);
        }, 250);
    };

    return (
        <div className="flex flex-col h-full bg-white dark:bg-slate-900">
            <header className="p-4 pt-4 border-b dark:border-slate-800 flex justify-between items-center sticky top-0 z-10 bg-white dark:bg-slate-900">
                <button onClick={async () => { await commitRemainingWeight(); goBack(); }} className="p-2"><ChevronLeft/></button>
                <span className="font-bold text-xs uppercase tracking-widest text-slate-400">Detail</span>
                <button onClick={() => {
                    const draft = draftRemainingRef.current;
                    const pending = (draft && String(draft.beanId) === String(activeBean.id)) ? draft.value : null;
                    if (pending !== null && pending !== undefined) {
                        commitRemainingWeight(pending);
                        setBeanForm({ ...activeBean, remainingWeight: pending, isFinished: pending === 0 });
                    } else {
                        setBeanForm({ ...activeBean });
                    }
                    setTempOcrImage(null);
                    updateView(VIEW.EDIT_BEAN, activeBean.id);
                }} className="text-sm font-bold underline px-2">수정</button>
            </header>
            
            <main className="flex-1 overflow-y-auto pb-24" ref={mainRef}>
                <div className="p-6 pb-0">
                    <div className="flex items-center gap-2 mb-4">
                        <h1 className="text-3xl font-black leading-tight break-words dark:text-white">{activeBean.name}</h1>
                        {activeBean.isFinished && <span className="bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[10px] font-bold px-2 py-0.5 rounded h-fit whitespace-nowrap">SOLD OUT</span>}
                        {!activeBean.isFinished && activeBean.storageState === 'VACUUM' && <span className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-bold px-2 py-0.5 rounded h-fit whitespace-nowrap flex items-center gap-1 border border-slate-200 dark:border-slate-700"><Package2 size={8}/> 진포</span>}
                        {!activeBean.isFinished && activeBean.storageState === 'FROZEN' && <span className="bg-blue-50 dark:bg-blue-900/20 text-blue-500 dark:text-blue-400 text-[10px] font-bold px-2 py-0.5 rounded h-fit whitespace-nowrap flex items-center gap-1 border border-blue-100 dark:border-blue-900/30"><Snowflake size={8}/> 냉동</span>}
                    </div>
                    <div className="flex gap-4 items-start">
                        <div className="w-1/2 aspect-square bg-slate-100 dark:bg-slate-800 relative rounded-2xl overflow-hidden shadow-sm shrink-0">
                            {activeBean.mainImage ? (
                                <img src={activeBean.mainImage} className="w-full h-full object-cover"/>
                            ) : (
                                <div className={`absolute inset-0 flex items-center justify-center ${activeBean.isFinished ? 'text-slate-300 dark:text-slate-600' : 'text-amber-800 dark:text-amber-500'}`}>
                                    <CustomBeanIcon size={96}/>
                                </div>
                            )}
                        </div>
                        <div className="w-1/2 flex flex-wrap content-start gap-1.5">
                            {activeBean.isBlend && activeBean.blendInfo && activeBean.blendInfo.length > 0 ? (
                                <div className="w-full space-y-1">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase mb-1 block">Blend Info</span>
                                    {activeBean.blendInfo.map((info, i) => (
                                        <div key={i} className="flex flex-col text-[11px] bg-slate-50 dark:bg-slate-800 px-2 py-1.5 rounded border border-slate-100 dark:border-slate-700">
                                            <div className="flex items-center justify-between gap-1">
                                                {info.country && <span className="font-bold dark:text-slate-200">{getFlagEmoji(info.country)} {info.country}</span>}
                                                {info.ratio && <span className="font-mono text-amber-600 dark:text-amber-500 font-bold ml-auto">{info.ratio}%</span>}
                                            </div>
                                            {info.variety && <span className="text-slate-500 dark:text-slate-400 mt-0.5 leading-tight break-words">{info.variety}</span>}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <>
                                    {activeBean.country && <span className="bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-2 py-1 rounded text-[10px] font-bold flex items-center gap-1">{getFlagEmoji(activeBean.country) ? <span className="text-[11px] leading-none">{getFlagEmoji(activeBean.country)}</span> : <MapPin size={10} />} {activeBean.country}</span>}
                                    {activeBean.region && <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2 py-1 rounded text-[10px] font-bold border border-slate-200 dark:border-slate-700 flex items-center gap-1"><MapPin size={10} /> {activeBean.region}</span>}
                                    {activeBean.variety && <span className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-1 rounded text-[10px] font-bold border border-slate-200 dark:border-slate-700 flex items-center gap-1"><Tag size={10} /> {activeBean.variety}</span>}
                                    {activeBean.processing && <span className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-1 rounded text-[10px] font-bold border border-slate-200 dark:border-slate-700 flex items-center gap-1"><Layers size={10} /> {activeBean.processing}</span>}
                                    {activeBean.producer && <span className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-1 rounded text-[10px] font-bold border border-slate-200 dark:border-slate-700 flex items-center gap-1"><User size={10} /> {activeBean.producer}</span>}
                                    {activeBean.altitude && <span className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-2 py-1 rounded text-[10px] font-bold border border-slate-200 dark:border-slate-700 flex items-center gap-1"><Mountain size={10} /> {activeBean.altitude}</span>}
                                </>
                            )}
                            {activeBean.roastingLevel && <span className="bg-amber-100 dark:bg-amber-900/20 text-amber-900 dark:text-amber-400 px-2 py-1 rounded text-[10px] font-bold border border-amber-200 dark:border-amber-900/30 flex items-center gap-1"><Flame size={10} /> {activeBean.roastingLevel}</span>}
                            {activeBean.weight && activeBean.roastingDate && <span className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-2 py-1 rounded text-[10px] font-bold border border-slate-200 dark:border-slate-700 flex items-center gap-1"><Calendar size={10} className="text-slate-400"/> {activeBean.roastingDate}</span>}
                            {activeBean.weight && activeBean.roastingDate && !activeBean.isFinished && <span className="bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 px-2 py-1 rounded text-[10px] font-bold border border-amber-100 dark:border-amber-900/30 flex items-center gap-1">Roast {getRoastAge(activeBean.roastingDate)}</span>}
                        </div>
                    </div>
                </div>
                
                <div className="p-6 space-y-6">
                    {(activeBean.notes || activeBean.flavorDesc) && (
                        <div className="bg-amber-50 dark:bg-amber-900/20 p-5 rounded-2xl border border-amber-100 dark:border-amber-900/30 relative">
                            <Quote size={20} className="absolute top-4 right-4 text-amber-200 dark:text-amber-800 opacity-50" />
                            <span className="text-[10px] font-bold text-amber-500 uppercase block mb-3">Flavor Notes</span>
                            <div className="flex flex-wrap gap-2 mb-3">
                                {parseTags(activeBean.notes).map((note, idx) => (
                                    <span key={idx} className="bg-white dark:bg-slate-800 text-amber-800 dark:text-amber-400 px-3 py-1.5 rounded-full text-xs font-bold border border-amber-100 dark:border-amber-900/30 shadow-sm">{note}</span>
                                ))}
                            </div>
                            {activeBean.flavorDesc && <p className="text-amber-900 dark:text-amber-200 text-sm font-medium italic leading-relaxed border-t border-amber-200 dark:border-amber-900/30 pt-3 mt-2">{activeBean.flavorDesc}</p>}
                        </div>
                    )}
                    
                    <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 rounded-3xl shadow-sm space-y-3">
                        <div className="flex justify-between items-center">
                            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1"><ShoppingBag size={12}/> Purchase Info</h3>
                            {activeBean.purchaseUrl && (
                                <button onClick={() => openLink(activeBean.purchaseUrl)} className="text-[10px] font-bold text-blue-500 bg-blue-50 dark:bg-blue-900/20 px-2 py-1 rounded-lg flex items-center gap-1">
                                    구매처 방문 <ExternalLink size={10}/>
                                </button>
                            )}
                        </div>
                        <div className="flex justify-between items-center text-sm font-medium dark:text-slate-300">
                            <span>구매처</span> <span className="font-bold dark:text-white">{activeBean.shop || '-'}</span>
                        </div>
                        <div className="flex justify-between items-center text-sm font-medium dark:text-slate-300">
                            <span>구매일</span> <span className="font-bold dark:text-white">{activeBean.purchaseDate || '-'}</span>
                        </div>
                        {isActiveBeanFree ? (
                            <div className="flex justify-between items-center text-sm font-medium dark:text-slate-300">
                                <span>가격 ({activeBean.weight}g)</span> 
                                <span className="font-bold text-orange-500 flex items-center gap-1"><HeartHandshake size={12}/> 나눔/샘플</span>
                            </div>
                        ) : activeBean.weight && activeBean.price && (
                            <div className="flex justify-between items-center text-sm font-medium dark:text-slate-300">
                                <span>가격 ({activeBean.weight}g)</span> 
                                <div className="text-right">
                                    <span className="font-bold block dark:text-white">{Number(activeBean.price).toLocaleString()}원</span>
                                    <span className="text-[10px] text-slate-400">100g당 {calcPricePer100g(activeBean.price, activeBean.weight)}원</span>
                                </div>
                            </div>
                        )}
                        {activeBean.pricePerCup && (
                            <div className="flex justify-between items-center text-sm font-medium pt-2 border-t border-dashed dark:border-slate-800 dark:text-slate-300">
                                <span>한 잔 가격</span> 
                                <span className="font-bold text-amber-700 dark:text-amber-500">{Number(activeBean.pricePerCup).toLocaleString()}원</span>
                            </div>
                        )}
                        {!activeBean.isFinished && (
                            <div className="pt-3 mt-1 border-t border-dashed dark:border-slate-800 flex gap-2">
                                {['NORMAL', 'VACUUM', 'FROZEN'].map(state => {
                                    const isActive = (!activeBean.storageState && state === 'NORMAL') || activeBean.storageState === state;
                                    return (
                                        <button 
                                            key={state}
                                            onClick={async () => {
                                                const updatedBeans = beans.map(b => b.id === activeBean.id ? { ...b, storageState: state } : b);
                                                if (await idb.set(`${STORAGE_KEY}_data`, updatedBeans)) {
                                                    setBeans(updatedBeans);
                                                } else {
                                                    showToastMsg?.("저장에 실패했습니다.");
                                                }
                                            }}
                                            className={`flex-1 py-2 text-[11px] font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 ${isActive ? 'bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-900 shadow-md' : 'bg-slate-50 dark:bg-slate-800/50 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                                        >
                                            {state === 'NORMAL' && '일반 상태'}
                                            {state === 'VACUUM' && <><Package2 size={12}/> 진공 포장</>}
                                            {state === 'FROZEN' && <><Snowflake size={12}/> 냉동 보관</>}
                                        </button>
                                    )
                                })}
                            </div>
                        )}
                    </div>
                    
                    {activeBean.weight && (
                        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 rounded-3xl shadow-sm space-y-3">
                            <div className="flex justify-between items-center text-xs font-bold mb-1">
                                <span className="text-slate-500 dark:text-slate-400">남은 원두</span>
                                <span className="text-amber-600 dark:text-amber-500">
                                    {displayedRemaining}g <span className="text-slate-300 dark:text-slate-600">/ {activeBean.weight}g</span>
                                </span>
                            </div>
                            <input
                                type="range"
                                min="0"
                                max={activeBean.weight}
                                value={displayedRemaining}
                                onChange={handleRemainingChange}
                                onPointerUp={() => commitRemainingWeight()}
                                onKeyUp={() => commitRemainingWeight()}
                                onBlur={() => commitRemainingWeight()}
                                className="w-full accent-amber-600 h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer"
                            />
                        </div>
                    )}

                    {activeBean.memo && (
                        <div className="bg-slate-50 dark:bg-slate-800 p-5 rounded-2xl border dark:border-slate-700 text-slate-600 dark:text-slate-300 text-sm whitespace-pre-wrap">
                            {activeBean.memo}
                        </div>
                    )}
                    
                    <div className="pt-6 border-t dark:border-slate-800">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="font-black text-xl dark:text-white">시음 기록</h2>
                            <div className="flex gap-2">
                                <button 
                                    onClick={async () => { 
                                        if (saveTimerRef.current) {
                                            clearTimeout(saveTimerRef.current);
                                            saveTimerRef.current = null;
                                        }
                                        draftRemainingRef.current = null;
                                        setDraftRemaining(null);
                                        const updatedBeans = beans.map(b => {
                                            if (String(b.id) === String(activeBean.id)) {
                                                const newIsFinished = !b.isFinished;
                                                return {
                                                    ...b,
                                                    isFinished: newIsFinished,
                                                    remainingWeight: newIsFinished ? 0 : (b.remainingWeight === 0 ? b.weight : b.remainingWeight)
                                                };
                                            }
                                            return b;
                                        }); 
                                        if (await idb.set(`${STORAGE_KEY}_data`, updatedBeans)) {
                                            setBeans(updatedBeans);
                                        } else {
                                            showToastMsg?.("저장에 실패했습니다.");
                                        } 
                                    }} 
                                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${activeBean.isFinished ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-transparent' : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'}`}
                                >
                                    {activeBean.isFinished ? "원두 소진됨" : "원두 보유 중"}
                                </button>
                                <button 
                                    onClick={() => { 
                                        setTastingForm({ ...INITIAL_TASTING, date: getLocalDateString() }); 
                                        setEditTastingIdx(null); 
                                        updateView(VIEW.EDIT_TASTING, activeBean.id); 
                                    }} 
                                    className="bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-3 py-1.5 rounded-full text-xs font-bold"
                                >
                                    + 추가
                                </button>
                            </div>
                        </div>
                        
                        {activeBean.tastings.length === 0 ? (
                            <p className="text-center text-slate-400 text-xs py-4">기록이 없습니다.</p>
                        ) : (
                            <div className="space-y-3">
                                {activeBean.tastings.map((t, idx) => (
                                    <div 
                                        key={idx} 
                                        className="bg-slate-50 dark:bg-slate-800 p-4 rounded-2xl border dark:border-slate-700 flex items-center gap-4 active:scale-95 cursor-pointer relative overflow-hidden select-none" 
                                        onTouchStart={() => handleTouchStart(idx)} 
                                        onTouchEnd={handleTouchEnd} 
                                        onMouseDown={() => handleTouchStart(idx)} 
                                        onMouseUp={handleTouchEnd} 
                                        onMouseLeave={handleTouchEnd} 
                                        onContextMenu={(e) => { e.preventDefault(); setTastingMenuIdx(idx); }} 
                                        onClick={() => { if (isLongPress.current) return; if (tastingMenuIdx !== null) { setTastingMenuIdx(null); return; } setTastingForm(t); setEditTastingIdx(idx); updateView(VIEW.EDIT_TASTING, activeBean.id); }}
                                    >
                                        <div className="w-12 h-12 bg-white dark:bg-slate-900 rounded-xl flex items-center justify-center font-black border dark:border-slate-700 text-sm dark:text-white shrink-0">
                                            {getDisplayScore(t)}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="font-bold text-sm mb-1 dark:text-white">{t.date}</p>
                                            <div className="flex flex-wrap gap-1">
                                                {t.notes ? parseTags(t.notes).map((n, i) => <span key={i} className="text-[10px] bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300 px-1.5 py-0.5 rounded border dark:border-slate-600">{n}</span>) : <span className="text-xs text-slate-300">노트 없음</span>}
                                            </div>
                                        </div>
                                        
                                        {tastingMenuIdx === idx && (
                                            <div className="absolute inset-0 bg-slate-900/95 z-20 flex items-center justify-center gap-6 animate-in fade-in" onClick={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}>
                                                <button onClick={(e) => { e.stopPropagation(); openShareModal({ bean: activeBean, tasting: t }); setTastingMenuIdx(null); }} className="flex flex-col items-center text-white gap-1">
                                                    <div className="p-2 bg-slate-800 rounded-full"><ImageIcon size={20}/></div>
                                                    <span className="text-[10px] font-bold">이미지 공유</span>
                                                </button>
                                                <button onClick={(e) => { e.stopPropagation(); handleTextShare(activeBean, t); }} className="flex flex-col items-center text-white gap-1">
                                                    <div className="p-2 bg-slate-800 rounded-full"><FileText size={20}/></div>
                                                    <span className="text-[10px] font-bold">텍스트 공유</span>
                                                </button>
                                                <button onClick={(e) => { e.stopPropagation(); handleDeleteTastingItem(idx); }} className="flex flex-col items-center text-red-400 gap-1">
                                                    <div className="p-2 bg-red-900/20 rounded-full"><Trash2 size={20}/></div>
                                                    <span className="text-[10px] font-bold">삭제</span>
                                                </button>
                                                <button onClick={(e) => { e.stopPropagation(); setTastingMenuIdx(null); }} className="absolute top-0 right-0 p-4 text-slate-500 hover:text-slate-300">
                                                    <X size={20}/>
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
};
