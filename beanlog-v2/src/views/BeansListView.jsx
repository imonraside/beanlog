import React from 'react';
import { 
    Search, X, Check, ShoppingBag, Plus, Link, ArrowUpDown, Sparkles, Coffee, 
    Image as ImageIcon, FileText, Tag, Share2, Star, HeartHandshake, Package2, Snowflake
} from 'lucide-react';
import { CustomBeanIcon } from '../Icons';
import { INITIAL_BEAN } from '../constants';
import { parseTags, getBestTastingNote, getRoastAge, getMaxScore } from '../utils';

export const BeansListView = ({
    sortedBeans,
    searchTerm,
    setSearchTerm,
    showSearchBar,
    setShowSearchBar,
    filterMode,
    setFilterMode,
    listNoteMode,
    setListNoteMode,
    sortMode,
    setSortMode,
    showSortMenu,
    setShowSortMenu,
    showAddMenu,
    setShowAddMenu,
    beanMenuIdx,
    setBeanMenuIdx,
    openShopList,
    pickRandomBean,
    updateView,
    setShowImportInput,
    setBeanForm,
    setTempOcrImage,
    handleBeanTouchStart,
    handleBeanTouchEnd,
    isLongPress,
    openShareModal,
    openLabelModal,
    handleBeanTextShare,
    handleAppShare,
    showToastMsg,
    mainRef,
    VIEW,
    NOTE_MODE,
    SORT_MODE,
    SORT_LABELS
}) => {
    return (
        <>
            <header className="p-5 pb-3 pt-4 bg-white dark:bg-slate-900 border-b dark:border-slate-800 sticky top-0 z-10 bg-white/90 dark:bg-slate-900/90 backdrop-blur space-y-3">
                <div className="flex justify-between items-center">
                    <div>
                        <h1 className="text-2xl font-black font-brand flex items-center gap-1 dark:text-white">BeanLog <CustomBeanIcon size={24} className="text-[#4b2c20] dark:text-amber-500"/></h1>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest font-brand">Coffee bean archive</p>
                    </div>
                    <div className="flex gap-2">
                        <button onClick={() => { if(showSearchBar) setSearchTerm(""); setShowSearchBar(!showSearchBar); }} className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all active:scale-95 ${showSearchBar ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-transparent shadow-md' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'}`}><Search size={18}/></button>
                        <button onClick={openShopList} className="w-10 h-10 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-full flex items-center justify-center border border-slate-200 dark:border-slate-700 active:scale-95 transition-transform"><ShoppingBag size={18}/></button>
                        <button onClick={pickRandomBean} className="w-10 h-10 bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 rounded-full flex items-center justify-center border border-amber-100 dark:border-amber-900/30 active:scale-95 transition-transform"><Sparkles size={18}/></button>
                        <div className="relative">
                            <button onClick={() => setShowAddMenu(!showAddMenu)} className={`w-10 h-10 rounded-full flex items-center justify-center active:scale-95 transition-all ${showAddMenu ? 'bg-slate-900 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'}`}>
                                <Plus size={20}/>
                            </button>
                            {showAddMenu && (
                                <>
                                    <div className="fixed inset-0 z-20" onClick={() => setShowAddMenu(false)}></div>
                                    <div className="absolute right-0 top-full mt-2 w-40 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border dark:border-slate-700 p-2 z-30 flex flex-col gap-1 animate-in slide-in-from-top-2">
                                        <button onClick={() => { setShowAddMenu(false); setBeanForm({ ...INITIAL_BEAN }); setTempOcrImage(null); updateView(VIEW.EDIT_BEAN); }} className="text-left px-3 py-3 rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300">
                                            <Plus size={16}/> 직접 추가
                                        </button>
                                        <button onClick={() => { setShowAddMenu(false); setShowImportInput(true); }} className="text-left px-3 py-3 rounded-xl text-xs font-bold flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300">
                                            <Link size={16}/> 링크로 추가
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
                
                {showSearchBar && (
                    <div className="relative animate-in fade-in slide-in-from-top-2">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input 
                            className="w-full bg-slate-100 dark:bg-slate-800 dark:text-white p-3 pl-10 rounded-2xl text-sm font-bold outline-none" 
                            placeholder="검색 (이름, 지역, 노트, 진포, 냉동 등)..." 
                            value={searchTerm} 
                            onChange={(e) => setSearchTerm(e.target.value)} 
                        />
                        {searchTerm && (
                            <button onClick={() => setSearchTerm("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                                <X size={16} fill="currentColor" className="text-slate-300"/>
                            </button>
                        )}
                    </div>
                )}
                
                <div className="flex gap-2">
                    <div className="flex-1 flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
                        {["ALL", "BEAN", "CUP"].map(mode => (
                            <button 
                                key={mode} 
                                onClick={() => setFilterMode(mode)} 
                                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${filterMode === mode ? 'bg-white dark:bg-slate-600 text-slate-900 dark:text-white shadow-sm' : 'text-slate-400'}`}
                            >
                                {mode === 'ALL' ? '전체' : (mode === 'BEAN' ? '원두' : '한잔')}
                            </button>
                        ))}
                    </div>
                    
                    <button 
                        onClick={() => { 
                            const newMode = listNoteMode === NOTE_MODE.BEAN ? NOTE_MODE.TASTING : NOTE_MODE.BEAN; 
                            setListNoteMode(newMode); 
                            showToastMsg(newMode === NOTE_MODE.BEAN ? "원두 노트 보기" : "시음 노트 보기"); 
                        }} 
                        className="px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center transition-colors hover:bg-slate-200 dark:hover:bg-slate-700"
                    >
                        {listNoteMode === NOTE_MODE.BEAN ? <CustomBeanIcon size={18}/> : <Coffee size={18}/>}
                    </button>
                    
                    <div className="relative">
                        <button 
                            onClick={() => setShowSortMenu(!showSortMenu)} 
                            className={`h-full px-3 rounded-xl flex items-center justify-center transition-colors ${showSortMenu ? 'bg-slate-900 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'}`}
                        >
                            <ArrowUpDown size={16} />
                        </button>
                        {showSortMenu && (
                            <>
                                <div className="fixed inset-0 z-20" onClick={() => setShowSortMenu(false)}></div>
                                <div className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl border dark:border-slate-700 p-2 z-30 flex flex-col gap-1 animate-in slide-in-from-top-2">
                                    <div className="px-3 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b dark:border-slate-700 mb-1">Sort By</div>
                                    {[SORT_MODE.CREATED_DESC, SORT_MODE.PURCHASE_DESC, SORT_MODE.ROAST_DESC, SORT_MODE.SCORE_DESC, SORT_MODE.STATUS_ASC].map(mode => (
                                        <button 
                                            key={mode} 
                                            onClick={() => { setSortMode(mode); setShowSortMenu(false); }} 
                                            className={`text-left px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between ${sortMode === mode ? 'bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white' : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
                                        >
                                            <span>{SORT_LABELS[mode]}</span> {sortMode === mode && <Check size={14}/>}
                                        </button>
                                    ))}
                                </div>
                            </>
                        )}
                    </div>
                </div>
                
                {sortMode !== SORT_MODE.CREATED_DESC && (
                    <div className="flex justify-end">
                        <span className="text-[10px] font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded flex items-center gap-1">{SORT_LABELS[sortMode]} 정렬 중 <ArrowUpDown size={10}/></span>
                    </div>
                )}
            </header>
            
            <main className="flex-1 p-4 space-y-4 overflow-y-auto pb-24" ref={mainRef}>
                {sortedBeans.length === 0 ? (
                    <div className="py-20 text-center opacity-40 font-bold">{searchTerm ? "검색 결과 없음" : "기록이 없습니다"}</div>
                ) : (
                    sortedBeans.map(bean => {
                        const isFree = bean.weight && parseFloat(bean.weight) > 0 && bean.price && parseFloat(bean.price) === 0;
                        const isVacuum = !bean.isFinished && bean.storageState === 'VACUUM';
                        const isFrozen = !bean.isFinished && bean.storageState === 'FROZEN';
                        return (
                        <div 
                            key={bean.id} 
                            className="bg-white dark:bg-slate-900 p-4 rounded-3xl shadow-sm border dark:border-slate-800 flex items-start gap-4 active:scale-95 transition-transform relative overflow-hidden select-none" 
                            onTouchStart={() => handleBeanTouchStart(bean.id)} 
                            onTouchEnd={handleBeanTouchEnd} 
                            onMouseDown={() => handleBeanTouchStart(bean.id)} 
                            onMouseUp={handleBeanTouchEnd} 
                            onMouseLeave={handleBeanTouchEnd} 
                            onContextMenu={(e) => { e.preventDefault(); setBeanMenuIdx(bean.id); }} 
                            onClick={() => { if (isLongPress.current) return; if (beanMenuIdx !== null) { setBeanMenuIdx(null); return; } updateView(VIEW.DETAIL, bean.id); }}
                        >
                            <div className="flex flex-col items-center gap-1.5 shrink-0">
                                <div className={`w-16 h-16 rounded-xl bg-slate-100 dark:bg-slate-800 overflow-hidden relative flex items-center justify-center ${bean.isFinished ? 'text-slate-300 dark:text-slate-600' : 'text-amber-800 dark:text-amber-500'}`}>
                                    {bean.mainImage ? <img src={bean.mainImage} className="w-full h-full object-cover"/> : <CustomBeanIcon size={32}/>}
                                </div>
                                <div className="flex items-center gap-1">
                                    {bean.tastings.length > 0 && (
                                        <span className="bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 px-1.5 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-0.5 border border-amber-100 dark:border-amber-900/30">
                                            <Star size={8} fill="currentColor"/> {getMaxScore(bean.tastings)}
                                        </span>
                                    )}
                                    <div className="relative flex items-center justify-center">
                                        {bean.isFinished ? (
                                            <CustomBeanIcon size={14} className="text-slate-300 dark:text-slate-600"/>
                                        ) : (
                                            bean.weight ? <CustomBeanIcon size={14} className="text-amber-700 dark:text-amber-500"/> : <Coffee size={14} className="text-slate-700 dark:text-slate-400"/>
                                        )}
                                        {isFree && (
                                            <div className={`absolute -bottom-1 -right-1.5 drop-shadow-sm ${bean.isFinished ? 'text-slate-300 dark:text-slate-600' : 'text-orange-500'}`}>
                                                <HeartHandshake size={8} strokeWidth={2.5} />
                                            </div>
                                        )}
                                        {isVacuum && (
                                            <div className="absolute -top-1.5 -right-2 text-slate-500 dark:text-slate-400 drop-shadow-sm">
                                                <Package2 size={8} strokeWidth={2.5} />
                                            </div>
                                        )}
                                        {isFrozen && (
                                            <div className="absolute -top-1.5 -right-2 text-blue-500 dark:text-blue-400 drop-shadow-sm">
                                                <Snowflake size={8} strokeWidth={2.5} />
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div className="flex-1 min-w-0 space-y-1">
                                <h3 className="font-black text-lg break-words leading-tight text-slate-900 dark:text-slate-100">{bean.name}</h3>
                                <div className="text-xs text-slate-500 dark:text-slate-400 font-medium whitespace-normal leading-relaxed break-words">
                                    <span className="font-bold text-slate-700 dark:text-slate-300">{bean.shop || "-"}</span>
                                    <span className="mx-1">·</span>{bean.roastingLevel || "-"}
                                    <span className="mx-1">·</span>{bean.purchaseDate || "-"}
                                    {bean.weight && bean.roastingDate && !bean.isFinished && (
                                        <>
                                            <span className="mx-1">·</span>
                                            <span className="text-amber-600 dark:text-amber-500 font-bold">{getRoastAge(bean.roastingDate)}</span>
                                        </>
                                    )}
                                </div>
                                <div className="text-slate-400 text-xs mt-1 leading-tight line-clamp-2">
                                    {parseTags(listNoteMode === NOTE_MODE.TASTING ? (getBestTastingNote(bean.tastings) || bean.notes) : bean.notes).join(', ')}
                                </div>
                            </div>
                            
                            {beanMenuIdx === bean.id && (
                                <div className="absolute inset-0 bg-slate-900/95 z-20 flex items-center justify-center gap-4 sm:gap-6 animate-in fade-in" onClick={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}>
                                    <button onClick={(e) => { e.stopPropagation(); openShareModal({ bean }); setBeanMenuIdx(null); }} className="flex flex-col items-center text-white gap-1">
                                        <div className="p-2 bg-slate-800 rounded-full"><ImageIcon size={20}/></div>
                                        <span className="text-[10px] font-bold">이미지</span>
                                    </button>
                                    <button onClick={(e) => { e.stopPropagation(); handleBeanTextShare(bean); }} className="flex flex-col items-center text-white gap-1">
                                        <div className="p-2 bg-slate-800 rounded-full"><FileText size={20}/></div>
                                        <span className="text-[10px] font-bold">텍스트</span>
                                    </button>
                                    <button onClick={(e) => { e.stopPropagation(); openLabelModal(bean); setBeanMenuIdx(null); }} className="flex flex-col items-center text-white gap-1">
                                        <div className="p-2 bg-slate-800 rounded-full"><Tag size={20}/></div>
                                        <span className="text-[10px] font-bold">라벨</span>
                                    </button>
                                    <button onClick={(e) => { e.stopPropagation(); handleAppShare(); }} className="flex flex-col items-center text-white gap-1">
                                        <div className="p-2 bg-slate-800 rounded-full"><Share2 size={20}/></div>
                                        <span className="text-[10px] font-bold">앱 공유</span>
                                    </button>
                                    <button onClick={(e) => { e.stopPropagation(); setBeanMenuIdx(null); }} className="absolute top-0 right-0 p-4 text-slate-500 hover:text-slate-300">
                                        <X size={20}/>
                                    </button>
                                </div>
                            )}
                        </div>
                        );
                    })
                )}
            </main>
        </>
    );
};
