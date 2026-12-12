import React, { useState, useEffect, useMemo, useRef, useLayoutEffect } from 'react';
import { GoogleGenAI } from '@google/genai';
import { ImageCropper } from './ImageCropper';
import { FlavorPicker } from './FlavorPicker';
import { ShareModal } from './ShareModal';
import { STORAGE_KEY, INITIAL_BEAN, INITIAL_TASTING, TAB, SHOP_STORAGE_KEY } from './constants';
import { 
    idb, getMaxScoreVal, parseTags, 
    generateShareText, generateBeanShareText,
    parseOcrResponseText, sanitizeOcrBeanData, sanitizeBeanForSave
} from './utils';

// Components
import { ImportModal } from './components/ImportModal';
import { ShopListModal } from './components/ShopListModal';
import { RandomPickModal } from './components/RandomPickModal';
import { ScoreInputModal } from './components/ScoreInputModal';
import { LabelModal } from './components/LabelModal';

// Views
import { BeansListView } from './views/BeansListView';
import { BeanDetailView } from './views/BeanDetailView';
import { BeanEditView } from './views/BeanEditView';
import { TastingEditView } from './views/TastingEditView';

const VIEW = { 
    LIST: 'LIST', 
    DETAIL: 'DETAIL', 
    EDIT_BEAN: 'EDIT_BEAN', 
    EDIT_TASTING: 'EDIT_TASTING' 
};
const NOTE_MODE = { 
    BEAN: 'BEAN', 
    TASTING: 'TASTING' 
};
const SORT_MODE = { 
    CREATED_DESC: 'CREATED_DESC', 
    PURCHASE_DESC: 'PURCHASE_DESC', 
    ROAST_DESC: 'ROAST_DESC', 
    SCORE_DESC: 'SCORE_DESC', 
    STATUS_ASC: 'STATUS_ASC' 
};
const SORT_LABELS = { 
    [SORT_MODE.CREATED_DESC]: '최근 입력순', 
    [SORT_MODE.PURCHASE_DESC]: '최근 구매일순', 
    [SORT_MODE.ROAST_DESC]: '최근 로스팅순', 
    [SORT_MODE.SCORE_DESC]: '평점 높은순', 
    [SORT_MODE.STATUS_ASC]: '남은 원두 먼저' 
};

export const BeansTab = ({ active, globalApiKey, navProps, onNavConsumed, navKey }) => {
    // ── State ─────────────────────────────────────────────────
    const [view, setView] = useState(VIEW.LIST);
    const [beans, setBeans] = useState([]);
    const [selectedId, setSelectedId] = useState(null);
    const [editTastingIdx, setEditTastingIdx] = useState(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [showSearchBar, setShowSearchBar] = useState(false);
    const [filterMode, setFilterMode] = useState("ALL");
    const [listNoteMode, setListNoteMode] = useState(NOTE_MODE.BEAN);
    const [sortMode, setSortMode] = useState(SORT_MODE.CREATED_DESC);
    const [showSortMenu, setShowSortMenu] = useState(false);
    const [shareData, setShareData] = useState(null);
    const [showImportInput, setShowImportInput] = useState(false);
    const [importUrl, setImportUrl] = useState("");
    const [showAddMenu, setShowAddMenu] = useState(false);
    const [beanMenuIdx, setBeanMenuIdx] = useState(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [ocrElapsedSec, setOcrElapsedSec] = useState(0);
    const [isSaving, setIsSaving] = useState(false);
    const [toast, setToast] = useState(null);
    const [showFlavorPicker, setShowFlavorPicker] = useState(false);
    const [pickerTarget, setPickerTarget] = useState(null);
    const [beanForm, setBeanForm] = useState({ ...INITIAL_BEAN });
    const [tastingForm, setTastingForm] = useState({ ...INITIAL_TASTING });
    const [tempOcrImage, setTempOcrImage] = useState(null);
    const [cropImage, setCropImage] = useState(null);
    const [cropTargetField, setCropTargetField] = useState(null);
    const [cropRatio, setCropRatio] = useState(NaN);
    const [showRandomPopup, setShowRandomPopup] = useState(false);
    const [randomBean, setRandomBean] = useState(null);
    const [tastingMenuIdx, setTastingMenuIdx] = useState(null);
    const [showShopSuggestions, setShowShopSuggestions] = useState(false);
    const [showScorePopup, setShowScorePopup] = useState(false);
    const [showLabelModal, setShowLabelModal] = useState(false);
    const [labelTemplate, setLabelTemplate] = useState("[원두명]\n[구매처] [로스팅일_짧게] 15g\n[원두노트]");
    const [labelTargetBean, setLabelTargetBean] = useState(null);
    const [shops, setShops] = useState([]);
    const [showShopList, setShowShopList] = useState(false);
    const [showAddShopModal, setShowAddShopModal] = useState(false);
    const [newShop, setNewShop] = useState({ name: "", url: "" });

    // ── Refs ──────────────────────────────────────────────────
    const longPressTimer = useRef(null);
    const isLongPress = useRef(false);
    const tastingDescRef = useRef(null);
    const tastingMemoRef = useRef(null);
    const beanFlavorDescRef = useRef(null);
    const beanMemoRef = useRef(null);
    const mainRef = useRef(null);
    const scrollMap = useRef({});
    const ocrStartedAtRef = useRef(null);

    // ── Blend Info Helpers ────────────────────────────────────
    const addBlendInfo = () => setBeanForm(prev => ({ 
        ...prev, 
        blendInfo: [...(Array.isArray(prev.blendInfo) ? prev.blendInfo : []), { country: "", variety: "", ratio: "" }] 
    }));
    
    const removeBlendInfo = (idx) => setBeanForm(prev => ({ 
        ...prev, 
        blendInfo: (Array.isArray(prev.blendInfo) ? prev.blendInfo : []).filter((_, i) => i !== idx) 
    }));
    
    const updateBlendInfo = (idx, field, val) => setBeanForm(prev => ({ 
        ...prev, 
        blendInfo: (Array.isArray(prev.blendInfo) ? prev.blendInfo : []).map((item, i) => i === idx ? { ...item, [field]: val } : item) 
    }));

    // ── Auto-resize Textareas ─────────────────────────────────
    useLayoutEffect(() => {
        if (active && view === VIEW.EDIT_TASTING) {
            const scrollContainer = mainRef.current;
            const scrollTop = scrollContainer ? scrollContainer.scrollTop : 0;
            if (tastingDescRef.current) {
                tastingDescRef.current.style.height = 'auto';
                tastingDescRef.current.style.height = tastingDescRef.current.scrollHeight + 'px';
            }
            if (tastingMemoRef.current) {
                tastingMemoRef.current.style.height = 'auto';
                tastingMemoRef.current.style.height = tastingMemoRef.current.scrollHeight + 'px';
            }
            if (scrollContainer) scrollContainer.scrollTop = scrollTop;
        }
    }, [active, view, tastingForm.desc, tastingForm.memo]);

    useLayoutEffect(() => {
        if (active && view === VIEW.EDIT_BEAN) {
            const scrollContainer = mainRef.current;
            const scrollTop = scrollContainer ? scrollContainer.scrollTop : 0;
            if (beanFlavorDescRef.current) {
                beanFlavorDescRef.current.style.height = 'auto';
                beanFlavorDescRef.current.style.height = beanFlavorDescRef.current.scrollHeight + 'px';
            }
            if (beanMemoRef.current) {
                beanMemoRef.current.style.height = 'auto';
                beanMemoRef.current.style.height = beanMemoRef.current.scrollHeight + 'px';
            }
            if (scrollContainer) scrollContainer.scrollTop = scrollTop;
        }
    }, [active, view, beanForm.flavorDesc, beanForm.memo]);

    // ── Scroll Management ─────────────────────────────────────
    const saveScrollPosition = (currentView, currentId) => { 
        if (mainRef.current) { 
            const key = currentView === VIEW.DETAIL ? `DETAIL-${currentId}` : currentView; 
            scrollMap.current[key] = mainRef.current.scrollTop; 
        } 
    };

    useLayoutEffect(() => { 
        if (active && mainRef.current) { 
            requestAnimationFrame(() => { 
                const key = view === VIEW.DETAIL ? `DETAIL-${selectedId}` : view; 
                mainRef.current.scrollTop = scrollMap.current[key] || 0; 
            }); 
        } 
    }, [view, selectedId]);

    // ── Navigation Helpers ────────────────────────────────────
    const updateView = (newView, id = null) => { 
        saveScrollPosition(view, selectedId); 
        window.history.pushState({ view: newView, id, tab: TAB.BEANS }, ''); 
        setView(newView); 
        setSelectedId(id); 
    };

    const replaceView = (newView, id = null) => { 
        saveScrollPosition(view, selectedId); 
        window.history.replaceState({ view: newView, id, tab: TAB.BEANS }, ''); 
        setView(newView); 
        setSelectedId(id); 
    };

    const goBack = () => window.history.back();

    // ── Random Pick ───────────────────────────────────────────
    const pickRandomBean = () => { 
        const availableBeans = beans.filter(b => !b.isFinished && b.weight && parseFloat(b.weight) > 0); 
        if (availableBeans.length === 0) { 
            showToastMsg("추천할 원두가 없습니다. (조건: 보유 중인 원두)"); 
            return; 
        } 
        const random = availableBeans[Math.floor(Math.random() * availableBeans.length)]; 
        setRandomBean(random); 
        window.history.pushState({ view, id: selectedId, tab: TAB.BEANS, modal: 'RANDOM' }, ''); 
        setShowRandomPopup(true); 
    };

    // ── Navigation Effects ────────────────────────────────────
    useEffect(() => {
        if (active && navProps && beans.length > 0) {
            if (navProps.view === 'EDIT_TASTING' && navProps.beanId) {
                const targetBean = beans.find(b => String(b.id) === String(navProps.beanId));
                if (targetBean) {
                    const targetTasting = navProps.tasting || (targetBean.tastings ? targetBean.tastings[0] : null);
                    if (targetTasting) { 
                        setSelectedId(navProps.beanId); 
                        const tIdx = targetTasting._isNew ? -1 : targetBean.tastings.findIndex(t => 
                            (t.id && targetTasting.id && t.id === targetTasting.id) ||
                            t === targetTasting || 
                            (t.date === targetTasting.date && JSON.stringify(t.scores) === JSON.stringify(targetTasting.scores) && t.notes === targetTasting.notes && t.desc === targetTasting.desc)
                        );
                        setEditTastingIdx(targetTasting._isNew ? null : (tIdx !== -1 ? tIdx : 0)); 
                        setTastingForm(targetTasting); 
                        setView(VIEW.EDIT_TASTING); 
                    } else { 
                        setSelectedId(navProps.beanId); 
                        setView(VIEW.DETAIL); 
                    }
                }
            } else if (navProps.view === 'DETAIL' && navProps.beanId) { 
                setSelectedId(navProps.beanId); 
                setView(VIEW.DETAIL); 
            }
            onNavConsumed();
        }
    }, [active, navProps, beans, onNavConsumed]);

    useEffect(() => {
        if (!active) return;
        const handlePop = (event) => {
            if(showAddShopModal) { setShowAddShopModal(false); return; } 
            if(showShopList) { setShowShopList(false); return; } 
            if(showAddMenu) { setShowAddMenu(false); return; } 
            if(showImportInput) { setShowImportInput(false); return; } 
            if(beanMenuIdx !== null) { setBeanMenuIdx(null); return; } 
            if(shareData) { setShareData(null); return; } 
            if(cropImage) { setCropImage(null); return; } 
            if(showFlavorPicker) { setShowFlavorPicker(false); return; } 
            if(showRandomPopup) { setShowRandomPopup(false); return; } 
            if(tastingMenuIdx !== null) { setTastingMenuIdx(null); return; } 
            if(showScorePopup) { setShowScorePopup(false); return; }
            if(showLabelModal) { setShowLabelModal(false); return; }
            
            if (event.state && event.state.tab === TAB.BEANS) { 
                if (event.state.view) { 
                    setView(event.state.view); 
                    if (event.state.id !== undefined) setSelectedId(event.state.id); 
                } 
            } else if (!event.state) { 
                setView(VIEW.LIST); 
                setSelectedId(null); 
            }
        };
        window.addEventListener('popstate', handlePop); 
        return () => window.removeEventListener('popstate', handlePop);
    }, [
        active, shareData, cropImage, showFlavorPicker, showRandomPopup, tastingMenuIdx,
        beanMenuIdx, showImportInput, showAddMenu, showShopList, 
        showAddShopModal, showScorePopup, showLabelModal
    ]);

    useEffect(() => {
        if (!active) return;
        const params = new URLSearchParams(window.location.search);
        const shareCode = params.get('share');
        if (shareCode) { 
            try { 
                const json = decodeURIComponent(escape(atob(shareCode.replace(/ /g, '+')))); 
                const data = JSON.parse(json); 
                setBeanForm({ ...INITIAL_BEAN, ...data }); 
                setTempOcrImage(null); 
                setView(VIEW.EDIT_BEAN); 
                showToastMsg("공유된 원두 정보를 불러왔습니다."); 
                window.history.replaceState({ view: VIEW.LIST, tab: TAB.BEANS }, '', window.location.pathname); 
                window.history.pushState({ view: VIEW.EDIT_BEAN, tab: TAB.BEANS }, '', window.location.pathname); 
            } catch (e) { 
                console.error(e); 
                showToastMsg("잘못된 공유 링크입니다."); 
            } 
        }
    }, [active]);

    useEffect(() => { 
        if (active && !navProps) { 
            if (new URLSearchParams(window.location.search).has('share')) return; 
            const currentState = window.history.state; 
            if (currentState && currentState.view && currentState.tab === TAB.BEANS) { 
                setView(currentState.view); 
                setSelectedId(currentState.id || null); 
            } else { 
                if (!selectedId) setView(VIEW.LIST); 
            } 
        } 
    }, [active, navProps, navKey]);

    // ── Data Loading ──────────────────────────────────────────
    useEffect(() => { 
        const load = async () => { 
            try { 
                const loadedData = await idb.get(`${STORAGE_KEY}_data`); 
                if (Array.isArray(loadedData)) { 
                    setBeans(loadedData.map(b => ({ 
                        ...INITIAL_BEAN, 
                        ...b, 
                        tastings: Array.isArray(b.tastings) ? b.tastings : [] 
                    }))); 
                } 
                const loadedShops = await idb.get(SHOP_STORAGE_KEY); 
                if (Array.isArray(loadedShops)) { 
                    setShops(loadedShops); 
                } 
                const savedNoteMode = await idb.get(`${STORAGE_KEY}_note_mode`); 
                if (savedNoteMode) setListNoteMode(savedNoteMode); 
                const savedSortMode = await idb.get(`${STORAGE_KEY}_sort_mode`); 
                if (savedSortMode) setSortMode(savedSortMode); 
                const savedLabelTemplate = await idb.get(`${STORAGE_KEY}_label_template`);
                if (savedLabelTemplate) setLabelTemplate(savedLabelTemplate);
            } catch (e) { 
                console.error(e); 
            } 
        }; 
        load(); 
    }, [active]);

    // ── Toast ─────────────────────────────────────────────────
    const showToastMsg = (msg) => { 
        setToast(msg); 
        setTimeout(() => setToast(null), 3000); 
    };

    // ── Memos ─────────────────────────────────────────────────
    const activeBean = useMemo(() => beans.find(b => String(b.id) === String(selectedId)) || null, [beans, selectedId]);
    const isActiveBeanFree = activeBean && activeBean.weight && parseFloat(activeBean.weight) > 0 && activeBean.price && parseFloat(activeBean.price) === 0;
    
    const combinedShops = useMemo(() => { 
        const shopMap = new Map(); 
        shops.forEach(shop => { 
            if (shop.name) { 
                shopMap.set(shop.name.toLowerCase(), { id: shop.id, name: shop.name, url: shop.url, isManaged: true }); 
            } 
        }); 
        beans.forEach(bean => { 
            if (bean.shop && bean.purchaseUrl && !shopMap.has(bean.shop.toLowerCase())) { 
                shopMap.set(bean.shop.toLowerCase(), { id: `bean-${bean.id}`, name: bean.shop, url: bean.purchaseUrl, isManaged: false }); 
            } 
        }); 
        return Array.from(shopMap.values()).sort((a, b) => a.name.localeCompare(b.name, 'ko')); 
    }, [beans, shops]);

    const sortedBeans = useMemo(() => { 
        let result = beans; 
        if (filterMode === 'BEAN') result = result.filter(b => b.weight); 
        else if (filterMode === 'CUP') result = result.filter(b => b.pricePerCup); 
        
        if (searchTerm.trim()) { 
            const terms = searchTerm.toLowerCase().split(/\s+/).filter(t => t.length > 0); 
            result = result.filter(bean => { 
                const text = [
                    bean.name, bean.country, bean.region, bean.variety, 
                    bean.processing, bean.roastingLevel, bean.shop, bean.notes, 
                    bean.flavorDesc, bean.memo, 
                    bean.storageState === 'VACUUM' ? '진포 진공' : (bean.storageState === 'FROZEN' ? '냉동' : '일반'),
                    ...(bean.tastings ? bean.tastings.map(t => `${t.notes} ${t.memo}`) : [])
                ].join(" ").toLowerCase(); 
                return terms.every(t => text.includes(t)); 
            }); 
        } 
        return [...result].sort((a, b) => { 
            switch (sortMode) { 
                case SORT_MODE.PURCHASE_DESC: 
                    if (!a.purchaseDate) return 1; 
                    if (!b.purchaseDate) return -1; 
                    return b.purchaseDate.localeCompare(a.purchaseDate); 
                case SORT_MODE.ROAST_DESC: { 
                    const getRank = (item) => { 
                        const isBean = !!item.weight; 
                        if (isBean) return item.isFinished ? 1 : 0; 
                        return 2; 
                    }; 
                    const rankA = getRank(a); 
                    const rankB = getRank(b); 
                    if (rankA !== rankB) return rankA - rankB; 
                    if (!a.roastingDate) return 1; 
                    if (!b.roastingDate) return -1; 
                    return b.roastingDate.localeCompare(a.roastingDate); 
                }
                case SORT_MODE.SCORE_DESC: { 
                    const scoreA = getMaxScoreVal(a.tastings); 
                    const scoreB = getMaxScoreVal(b.tastings); 
                    if (scoreA !== scoreB) return scoreB - scoreA; 
                    return b.id - a.id; 
                }
                case SORT_MODE.STATUS_ASC: { 
                    const getRank = (item) => { 
                        const isBean = !!item.weight; 
                        if (isBean) return item.isFinished ? 1 : 0; 
                        return 2; 
                    }; 
                    const rankA = getRank(a); 
                    const rankB = getRank(b); 
                    if (rankA !== rankB) return rankA - rankB; 
                    return b.id - a.id; 
                }
                case SORT_MODE.CREATED_DESC: 
                default: 
                    return b.id - a.id; 
            } 
        }); 
    }, [beans, searchTerm, filterMode, sortMode]);

    // ── Link Helpers ──────────────────────────────────────────
    const openLink = (url) => { 
        if (!url) return; 
        let target = url; 
        if (!/^https?:\/\//i.test(target)) { 
            target = 'http://' + target; 
        } 
        window.open(target, '_blank'); 
    };

    // ── File / Image Handlers ─────────────────────────────────
    const onSelectFile = (e, field) => { 
        if (e.target.files && e.target.files.length > 0) { 
            const reader = new FileReader(); 
            reader.readAsDataURL(e.target.files[0]); 
            reader.onload = () => { 
                setCropImage(reader.result); 
                setCropTargetField(field); 
                setCropRatio(field === 'main' ? 1 : NaN); 
            }; 
        } 
        e.target.value = null; 
    };
    
    const onCropFinish = (croppedBase64) => { 
        if (cropTargetField === 'main') {
            setBeanForm(prev => ({ ...prev, mainImage: croppedBase64 })); 
        } else if (cropTargetField === 'ocr') {
            setTempOcrImage(croppedBase64); 
        }
        setCropImage(null); 
    };

    // ── OCR 경과 시간 ─────────────────────────────────────────
    useEffect(() => {
        if (!isProcessing) { setOcrElapsedSec(0); return; }
        if (!ocrStartedAtRef.current) ocrStartedAtRef.current = Date.now();
        const updateElapsed = () => setOcrElapsedSec(Math.floor((Date.now() - ocrStartedAtRef.current) / 1000));
        updateElapsed();
        const timer = setInterval(updateElapsed, 250);
        return () => clearInterval(timer);
    }, [isProcessing]);

    // ── OCR ───────────────────────────────────────────────────
    const runOCR = async () => {
        if (!tempOcrImage) return showToastMsg("분석할 사진을 등록해주세요."); 
        if (!globalApiKey) return showToastMsg("설정 탭에서 API 키를 입력해주세요."); 
        ocrStartedAtRef.current = Date.now();
        setIsProcessing(true);
        
        try {
            const base64Data = tempOcrImage.split(',')[1]; 
            const promptText = `Analyze the coffee bean image and return a valid JSON object. Rules: 1. Extract 'altitude' (look for 'm', 'masl'). 2. Separate 'notes' (short) and 'flavorDesc'. 3. Language rules: 'name' MUST be written in KOREAN Hangul - translate the meaning or transliterate English words into Hangul (e.g. "House Blend" -> "하우스 블렌드"). Bean information fields ('country', 'region', 'variety', 'processing', 'roastingLevel', 'producer', 'shop', and 'blendInfo' country/variety) must be in ENGLISH as printed on the package - do NOT translate them into Korean. 'notes', 'flavorDesc', 'memo' must be in KOREAN Hangul - translate English tasting notes into Korean flavor words (e.g. "jasmine, bergamot" -> "자스민, 베르가못"). 4. Dates YYYY-MM-DD. 5. If it's a blend coffee, set "isBlend": true and extract components into "blendInfo" [{"country": "", "variety": "", "ratio": ""}]. If single origin, "isBlend": false. 6. Return ONLY JSON. Keys: { "name": "", "country": "", "region": "", "altitude": "", "variety": "", "processing": "", "roastingLevel": "", "producer": "", "shop": "", "roastingDate": "", "purchaseUrl": "", "price": "", "weight": "", "notes": "", "flavorDesc": "", "memo": "", "isBlend": false, "blendInfo": [] }`;
            
            const ai = new GoogleGenAI({ apiKey: globalApiKey });
            const response = await ai.models.generateContent({
                model: "gemini-3.5-flash-lite",
                contents: [
                    promptText,
                    { inlineData: { data: base64Data, mimeType: "image/jpeg" } },
                ],
                config: {
                    responseMimeType: "application/json",
                },
            });
            const text = response.text;
            
            if (text) { 
                const ocrData = sanitizeOcrBeanData(parseOcrResponseText(text));
                setBeanForm(p => {
                    const merged = { ...p };
                    for (const [key, val] of Object.entries(ocrData)) {
                        if (key === 'isBlend') {
                            if (val) merged.isBlend = true;
                        } else if (key === 'blendInfo') {
                            if (val.length > 0) merged.blendInfo = val;
                        } else if (val !== "") {
                            merged[key] = val;
                        }
                    }
                    return merged;
                });
                showToastMsg("정보 입력 완료!"); 
            } else {
                throw new Error("No text returned from Gemini");
            }
        } catch (e) { 
            let errMsg = '알 수 없는 오류가 발생했습니다.';
            if (e instanceof Error) {
                const msg = e.message.toLowerCase();
                if (msg.includes('api key') || msg.includes('api_key') || msg.includes('permission') || e.status === 401 || e.status === 403) {
                    errMsg = 'API 키가 유효하지 않거나 권한이 없습니다.';
                } else if (msg.includes('429') || msg.includes('quota') || msg.includes('resource_exhausted') || e.status === 429) {
                    errMsg = '요청이 너무 많습니다. 잠시 후 다시 시도해주세요.';
                } else if (msg.includes('safety')) {
                    errMsg = '안전 정책에 의해 분석이 차단되었습니다.';
                } else if (msg.includes('payload size') || msg.includes('invalid argument') || e.status === 400) {
                    errMsg = '이미지 용량이 너무 크거나 잘못된 요청입니다.';
                } else if (msg.includes('fetch') || msg.includes('503') || msg.includes('500') || e.status === 500 || e.status === 503) {
                    errMsg = '네트워크 오류 또는 서버가 응답하지 않습니다.';
                } else {
                    errMsg = e.message;
                }
            }
            showToastMsg(`분석 실패: ${errMsg}`); 
            console.error(e); 
        } finally { 
            setIsProcessing(false); 
        }
    };

    // ── Save / Delete ─────────────────────────────────────────
    const saveData = async (updatedBeans, nextId, isNew) => { 
        if(await idb.set(`${STORAGE_KEY}_data`, updatedBeans)) { 
            setBeans(updatedBeans); 
            setIsSaving(false); 
            setTimeout(() => { 
                setTempOcrImage(null); 
                if (isNew !== null) { 
                    if (isNew) { 
                        replaceView(VIEW.DETAIL, nextId); 
                    } else { 
                        goBack(); 
                    } 
                } else { 
                    goBack(); 
                } 
            }, 100); 
        } else { 
            setIsSaving(false); 
            showToastMsg("저장 실패!"); 
        } 
    };
    
    const handleSaveBean = () => { 
        const sanitized = sanitizeBeanForSave(beanForm);
        if (!sanitized.name.trim()) return showToastMsg("이름 입력 필요"); 
        setIsSaving(true); 
        setTimeout(() => { 
            const isNew = !sanitized.id; 
            const id = isNew ? Date.now() : sanitized.id; 
            const newBean = { ...sanitized, id, ocrImage: null }; 
            let newBeans = !isNew 
                ? beans.map(b => String(b.id) === String(id) ? newBean : b) 
                : [newBean, ...beans]; 
            saveData(newBeans, id, isNew); 
        }, 300); 
    };
    
    const handleSaveTasting = () => { 
        if (!selectedId) return; 
        setIsSaving(true); 
        setTimeout(() => { 
            const newBeans = beans.map(b => { 
                if (String(b.id) === String(selectedId)) { 
                    const tList = [...b.tastings]; 
                    const { _isNew, ...tastingToSave } = tastingForm; 
                    if (editTastingIdx !== null) {
                        tList[editTastingIdx] = tastingToSave; 
                    } else {
                        tList.unshift({ ...tastingToSave, id: Date.now() }); 
                    }
                    return { ...b, tastings: tList }; 
                } 
                return b; 
            }); 
            saveData(newBeans, selectedId, false); 
        }, 300); 
    };
    
    const handleDelete = async () => { 
        if (confirm("삭제하시겠습니까?")) { 
            const newBeans = beans.filter(b => String(b.id) !== String(selectedId)); 
            if (await idb.set(`${STORAGE_KEY}_data`, newBeans)) { 
                setBeans(newBeans); 
                updateView(VIEW.LIST); 
            } else {
                showToastMsg("삭제에 실패했습니다.");
            } 
        } 
    };
    
    const handleDeleteTasting = () => { 
        if (confirm("삭제?")) { 
            const newBeans = beans.map(b => { 
                if (String(b.id) === String(selectedId)) { 
                    return { ...b, tastings: b.tastings.filter((_, i) => i !== editTastingIdx) }; 
                } 
                return b; 
            }); 
            saveData(newBeans, selectedId, false); 
        } 
    };

    // ── Score ─────────────────────────────────────────────────
    const updateScore = (id, delta) => { 
        setTastingForm(prev => { 
            let nextVal = prev.scores[id] + delta; 
            if (nextVal < 0) nextVal = 0; 
            if (nextVal > 10) nextVal = 10; 
            nextVal = Math.round(nextVal * 10) / 10; 
            return { ...prev, scores: { ...prev.scores, [id]: nextVal } }; 
        }); 
    };

    // ── Share Handlers ────────────────────────────────────────
    const handleTextShare = async (bean, tasting) => { 
        const text = generateShareText(bean, tasting); 
        if (navigator.share) { 
            try { await navigator.share({ text }); } catch (e) { console.log(e); } 
        } else { 
            try { 
                await navigator.clipboard.writeText(text); 
                showToastMsg("텍스트가 복사되었습니다."); 
            } catch { 
                showToastMsg("복사 실패"); 
            } 
        } 
        setTastingMenuIdx(null); 
    };
    
    const handleDeleteTastingItem = (idx) => { 
        if (confirm("이 시음 기록을 삭제하시겠습니까?")) { 
            const newBeans = beans.map(b => { 
                if (String(b.id) === String(selectedId)) { 
                    return { ...b, tastings: b.tastings.filter((_, i) => i !== idx) }; 
                } 
                return b; 
            }); 
            idb.set(`${STORAGE_KEY}_data`, newBeans).then((ok) => {
                if (ok) {
                    setBeans(newBeans);
                    setTastingMenuIdx(null);
                } else {
                    showToastMsg("삭제에 실패했습니다.");
                }
            });
        } 
    };

    const handleBeanTextShare = async (bean) => { 
        const text = generateBeanShareText(bean); 
        if (navigator.share) { 
            try { await navigator.share({ text }); } catch (e) { console.log(e); } 
        } else { 
            try { 
                await navigator.clipboard.writeText(text); 
                showToastMsg("텍스트가 복사되었습니다."); 
            } catch { 
                showToastMsg("복사 실패"); 
            } 
        } 
        setBeanMenuIdx(null); 
    };

    const handleAppShare = async () => {
        const bean = beans.find(b => b.id === beanMenuIdx); 
        if (!bean) return;
        
        const shareObj = { 
            name: bean.name, country: bean.country, region: bean.region, 
            variety: bean.variety, processing: bean.processing, altitude: bean.altitude, 
            roastingLevel: bean.roastingLevel, producer: bean.producer, shop: bean.shop, 
            roastingDate: bean.roastingDate, purchaseDate: bean.purchaseDate, 
            purchaseUrl: bean.purchaseUrl, price: bean.price, weight: bean.weight, 
            pricePerCup: bean.pricePerCup, notes: bean.notes, flavorDesc: bean.flavorDesc, 
            memo: bean.memo, isBlend: bean.isBlend, blendInfo: bean.blendInfo 
        };
        
        try {
            const json = JSON.stringify(shareObj); 
            const encoded = btoa(unescape(encodeURIComponent(json))); 
            const longUrl = `${window.location.href.split('?')[0]}?share=${encodeURIComponent(encoded)}`; 
            let shareUrl = longUrl;
            
            try { 
                showToastMsg("링크 단축 중..."); 
                const res = await fetch(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(longUrl)}`); 
                if (res.ok) { 
                    const short = await res.text(); 
                    if(short.startsWith('http')) shareUrl = short; 
                } 
            } catch { 
                console.log("Shortening failed"); 
            }
            
            if (navigator.share) { 
                await navigator.share({ title: bean.name, text: `[BeanLog] ${bean.name} 원두 정보 공유`, url: shareUrl }); 
            } else { 
                await navigator.clipboard.writeText(shareUrl); 
                showToastMsg("공유 링크가 복사되었습니다."); 
            }
        } catch (e) { 
            console.error(e); 
            showToastMsg("공유 실패"); 
        }
        setBeanMenuIdx(null);
    };

    // ── Import ────────────────────────────────────────────────
    const handleImportBean = async () => {
        if (!importUrl.trim()) return; 
        showToastMsg("링크 정보를 확인하는 중...");
        
        try {
            let shareCode = null; 
            try { 
                const urlObj = new URL(importUrl); 
                shareCode = new URLSearchParams(urlObj.search).get('share'); 
            } catch {'error'}
            
            if (!shareCode) { 
                try { 
                    const res = await fetch(`https://unshorten.me/json/${encodeURIComponent(importUrl)}`); 
                    if (res.ok) { 
                        const json = await res.json(); 
                        if (json.resolved_url) { 
                            shareCode = new URLSearchParams(new URL(json.resolved_url).search).get('share'); 
                        } 
                    } 
                } catch { 
                    console.log("Expansion failed"); 
                } 
            }
            
            if (shareCode) { 
                const json = decodeURIComponent(escape(atob(shareCode.replace(/ /g, '+')))); 
                const data = JSON.parse(json); 
                setBeanForm({ ...INITIAL_BEAN, ...data }); 
                setTempOcrImage(null); 
                updateView(VIEW.EDIT_BEAN); 
                showToastMsg("원두 정보를 불러왔습니다."); 
                setShowImportInput(false); 
                setImportUrl(""); 
            } else { 
                showToastMsg("데이터를 찾을 수 없습니다. (긴 주소를 입력해주세요)"); 
            }
        } catch (e) { 
            console.error(e); 
            showToastMsg("오류가 발생했습니다."); 
        }
    };

    // ── Modal Openers (with history state) ────────────────────
    const openShareModal = (data) => {
        window.history.pushState({ view, id: selectedId, tab: TAB.BEANS, modal: 'SHARE' }, '');
        setShareData(data);
    };

    const openLabelModal = (bean) => {
        setLabelTargetBean(bean);
        window.history.pushState({ view, id: selectedId, tab: TAB.BEANS, modal: 'LABEL' }, '');
        setShowLabelModal(true);
    };

    // ── Shop Handlers ─────────────────────────────────────────
    const openShopList = () => { 
        window.history.pushState({ view, id: selectedId, tab: TAB.BEANS, modal: 'SHOP_LIST' }, ''); 
        setShowShopList(true); 
    };
    
    const handleAddShop = async () => { 
        if (!newShop.name.trim()) { 
            showToastMsg("구매처 이름을 입력해주세요."); 
            return; 
        } 
        const updatedShops = [...shops, { ...newShop, id: Date.now() }]; 
        if (await idb.set(SHOP_STORAGE_KEY, updatedShops)) { 
            setShops(updatedShops); 
            setShowAddShopModal(false); 
            setNewShop({ name: "", url: "" }); 
            showToastMsg("구매처가 추가되었습니다."); 
        } else { 
            showToastMsg("저장 실패!"); 
        } 
    };
    
    const handleDeleteShop = async (shopId, e) => { 
        e.stopPropagation(); 
        if (confirm("이 구매처를 목록에서 삭제하시겠습니까?")) { 
            const updatedShops = shops.filter(s => s.id !== shopId); 
            if (await idb.set(SHOP_STORAGE_KEY, updatedShops)) { 
                setShops(updatedShops); 
                showToastMsg("구매처가 삭제되었습니다."); 
            } else { 
                showToastMsg("삭제 실패!"); 
            } 
        } 
    };
    
    const handleShopChange = (e) => { 
        const val = e.target.value; 
        const match = combinedShops.find(s => s.name.toLowerCase() === val.toLowerCase() && s.url); 
        setBeanForm(prev => ({ ...prev, shop: val, purchaseUrl: match ? match.url : prev.purchaseUrl })); 
        if (match && match.url !== beanForm.purchaseUrl) { 
            showToastMsg(`URL 자동 입력: ${match.name}`); 
        } 
    };

    // ── Label ─────────────────────────────────────────────────
    const generateLabelText = (bean, template) => {
        if (!bean) return "";
        let result = template;
        const shortDate = bean.roastingDate ? bean.roastingDate.replace(/-/g, '').substring(2) : '';
        const replacements = {
            '\\[원두명\\]': bean.name || '',
            '\\[구매처\\]': bean.shop || '',
            '\\[로스팅일\\]': bean.roastingDate || '',
            '\\[로스팅일_짧게\\]': shortDate,
            '\\[원두노트\\]': bean.notes ? parseTags(bean.notes).join(' ') : '',
            '\\[국가\\]': bean.country || '',
            '\\[가공방식\\]': bean.processing || '',
            '\\[고도\\]': bean.altitude || '',
            '\\[품종\\]': bean.variety || '',
            '\\[로스팅포인트\\]': bean.roastingLevel || ''
        };
        for (const [key, value] of Object.entries(replacements)) {
            result = result.replace(new RegExp(key, 'g'), value);
        }
        return result;
    };

    // ── Long Press ────────────────────────────────────────────
    const handleTouchStart = (idx) => { 
        isLongPress.current = false; 
        longPressTimer.current = setTimeout(() => { 
            isLongPress.current = true; 
            setTastingMenuIdx(idx); 
            if (navigator.vibrate) navigator.vibrate(50); 
        }, 2000); 
    };
    
    const handleTouchEnd = () => { 
        if (longPressTimer.current) clearTimeout(longPressTimer.current); 
    };
    
    const handleBeanTouchStart = (id) => { 
        isLongPress.current = false; 
        longPressTimer.current = setTimeout(() => { 
            isLongPress.current = true; 
            setBeanMenuIdx(id); 
            if (navigator.vibrate) navigator.vibrate(50); 
        }, 2000); 
    };
    
    const handleBeanTouchEnd = () => { 
        if (longPressTimer.current) clearTimeout(longPressTimer.current); 
    };

    // ── Sort mode persistence ─────────────────────────────────
    const handleSetSortMode = (mode) => {
        setSortMode(mode);
        idb.set(`${STORAGE_KEY}_sort_mode`, mode);
    };

    const handleSetListNoteMode = (mode) => {
        setListNoteMode(mode);
        idb.set(`${STORAGE_KEY}_note_mode`, mode);
    };

    if(!active) return null;

    // ── Render ────────────────────────────────────────────────
    return (
        <div className={`h-full flex flex-col bg-slate-50 dark:bg-slate-950 relative ${active ? 'block' : 'hidden'}`}>
            {/* ── Modals & Overlays ── */}
            <ImportModal 
                isOpen={showImportInput} 
                onClose={() => setShowImportInput(false)} 
                importUrl={importUrl} 
                setImportUrl={setImportUrl} 
                onImport={handleImportBean} 
            />
            
            {cropImage && (
                <ImageCropper 
                    imageSrc={cropImage} 
                    aspectRatio={cropRatio} 
                    onComplete={onCropFinish} 
                    onCancel={() => setCropImage(null)} 
                />
            )}
            
            <ShopListModal
                isOpen={showShopList}
                onClose={() => window.history.back()}
                combinedShops={combinedShops}
                openLink={openLink}
                onDeleteShop={handleDeleteShop}
                showAddShopModal={showAddShopModal}
                setShowAddShopModal={setShowAddShopModal}
                newShop={newShop}
                setNewShop={setNewShop}
                onAddShop={handleAddShop}
            />
            
            {shareData && (
                <ShareModal 
                    bean={shareData.bean} 
                    tasting={shareData.tasting} 
                    onClose={() => window.history.back()} 
                />
            )}
            
            {showFlavorPicker && (
                <FlavorPicker 
                    onClose={() => setShowFlavorPicker(false)} 
                    onConfirm={(text) => { 
                        if (pickerTarget === 'bean') { 
                            setBeanForm(prev => ({ ...prev, notes: text })); 
                        } else if (pickerTarget === 'tasting') { 
                            setTastingForm(prev => ({ ...prev, notes: text })); 
                        } 
                        setShowFlavorPicker(false); 
                    }} 
                    initialNotes={pickerTarget === 'bean' ? beanForm.notes : tastingForm.notes} 
                />
            )}
            
            <RandomPickModal
                isOpen={showRandomPopup}
                randomBean={randomBean}
                onClose={() => window.history.back()}
                onDetailClick={() => { setShowRandomPopup(false); replaceView(VIEW.DETAIL, randomBean.id); }}
            />
            
            <ScoreInputModal
                isOpen={showScorePopup}
                onClose={() => setShowScorePopup(false)}
                tastingForm={tastingForm}
                setTastingForm={setTastingForm}
                updateScore={updateScore}
            />
            
            <LabelModal
                isOpen={showLabelModal}
                onClose={() => window.history.back()}
                labelTargetBean={labelTargetBean}
                labelTemplate={labelTemplate}
                setLabelTemplate={setLabelTemplate}
                generateLabelText={generateLabelText}
                showToastMsg={showToastMsg}
            />

            {toast && (
                <div className="fixed top-10 left-1/2 -translate-x-1/2 bg-slate-900/90 text-white px-6 py-3 rounded-full text-xs font-bold shadow-xl z-[70] whitespace-nowrap">
                    {toast}
                </div>
            )}

            {/* ── Views ── */}
            {view === VIEW.LIST && (
                <BeansListView
                    sortedBeans={sortedBeans}
                    searchTerm={searchTerm}
                    setSearchTerm={setSearchTerm}
                    showSearchBar={showSearchBar}
                    setShowSearchBar={setShowSearchBar}
                    filterMode={filterMode}
                    setFilterMode={setFilterMode}
                    listNoteMode={listNoteMode}
                    setListNoteMode={handleSetListNoteMode}
                    sortMode={sortMode}
                    setSortMode={handleSetSortMode}
                    showSortMenu={showSortMenu}
                    setShowSortMenu={setShowSortMenu}
                    showAddMenu={showAddMenu}
                    setShowAddMenu={setShowAddMenu}
                    beanMenuIdx={beanMenuIdx}
                    setBeanMenuIdx={setBeanMenuIdx}
                    openShopList={openShopList}
                    pickRandomBean={pickRandomBean}
                    updateView={updateView}
                    setShowImportInput={setShowImportInput}
                    setBeanForm={setBeanForm}
                    setTempOcrImage={setTempOcrImage}
                    handleBeanTouchStart={handleBeanTouchStart}
                    handleBeanTouchEnd={handleBeanTouchEnd}
                    isLongPress={isLongPress}
                    openShareModal={openShareModal}
                    openLabelModal={openLabelModal}
                    handleBeanTextShare={handleBeanTextShare}
                    handleAppShare={handleAppShare}
                    showToastMsg={showToastMsg}
                    mainRef={mainRef}
                    VIEW={VIEW}
                    NOTE_MODE={NOTE_MODE}
                    SORT_MODE={SORT_MODE}
                    SORT_LABELS={SORT_LABELS}
                />
            )}

            {view === VIEW.DETAIL && activeBean && (
                <BeanDetailView
                    activeBean={activeBean}
                    beans={beans}
                    setBeans={setBeans}
                    goBack={goBack}
                    setBeanForm={setBeanForm}
                    setTempOcrImage={setTempOcrImage}
                    updateView={updateView}
                    isActiveBeanFree={isActiveBeanFree}
                    openLink={openLink}
                    idb={idb}
                    STORAGE_KEY={STORAGE_KEY}
                    setTastingForm={setTastingForm}
                    setEditTastingIdx={setEditTastingIdx}
                    handleTouchStart={handleTouchStart}
                    handleTouchEnd={handleTouchEnd}
                    isLongPress={isLongPress}
                    tastingMenuIdx={tastingMenuIdx}
                    setTastingMenuIdx={setTastingMenuIdx}
                    openShareModal={openShareModal}
                    handleTextShare={handleTextShare}
                    handleDeleteTastingItem={handleDeleteTastingItem}
                    VIEW={VIEW}
                    mainRef={mainRef}
                    showToastMsg={showToastMsg}
                />
            )}

            {view === VIEW.EDIT_BEAN && (
                <BeanEditView
                    beanForm={beanForm}
                    setBeanForm={setBeanForm}
                    tempOcrImage={tempOcrImage}
                    onSelectFile={onSelectFile}
                    runOCR={runOCR}
                    isProcessing={isProcessing}
                    ocrElapsedSec={ocrElapsedSec}
                    isSaving={isSaving}
                    handleSaveBean={handleSaveBean}
                    goBack={goBack}
                    addBlendInfo={addBlendInfo}
                    removeBlendInfo={removeBlendInfo}
                    updateBlendInfo={updateBlendInfo}
                    handleShopChange={handleShopChange}
                    showShopSuggestions={showShopSuggestions}
                    setShowShopSuggestions={setShowShopSuggestions}
                    combinedShops={combinedShops}
                    setPickerTarget={setPickerTarget}
                    setShowFlavorPicker={setShowFlavorPicker}
                    beanFlavorDescRef={beanFlavorDescRef}
                    beanMemoRef={beanMemoRef}
                    selectedId={selectedId}
                    handleDelete={handleDelete}
                />
            )}

            {view === VIEW.EDIT_TASTING && (
                <TastingEditView
                    tastingForm={tastingForm}
                    setTastingForm={setTastingForm}
                    setShowScorePopup={setShowScorePopup}
                    setPickerTarget={setPickerTarget}
                    setShowFlavorPicker={setShowFlavorPicker}
                    tastingDescRef={tastingDescRef}
                    tastingMemoRef={tastingMemoRef}
                    editTastingIdx={editTastingIdx}
                    handleDeleteTasting={handleDeleteTasting}
                    handleSaveTasting={handleSaveTasting}
                    isSaving={isSaving}
                    goBack={goBack}
                />
            )}
        </div>
    );
};