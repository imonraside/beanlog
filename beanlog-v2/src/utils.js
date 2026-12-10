import { SCORE_LABELS_KO, DEMO_IMG_1, DEMO_IMG_2, getLocalDateString } from './constants';

export const idb = {
    db: null,
    initPromise: null,
    init: () => {
        if (idb.db) return Promise.resolve(idb.db);
        if (idb.initPromise) return idb.initPromise;
        idb.initPromise = new Promise((resolve, reject) => {
            try {
                const req = indexedDB.open("BeanLogDB", 1);
                req.onupgradeneeded = (e) => {
                    const db = e.target.result;
                    if (!db.objectStoreNames.contains("store")) db.createObjectStore("store");
                };
                req.onsuccess = (e) => {
                    const db = e.target.result;
                    db.onclose = () => {
                        idb.db = null;
                        idb.initPromise = null;
                    };
                    db.onversionchange = () => {
                        db.close();
                        idb.db = null;
                        idb.initPromise = null;
                    };
                    idb.db = db;
                    idb.initPromise = null;
                    resolve(db);
                };
                req.onerror = (e) => {
                    idb.initPromise = null;
                    reject(e.target?.error || e);
                };
                req.onblocked = () => {
                    idb.initPromise = null;
                    reject(new Error("IndexedDB open blocked"));
                };
            } catch (err) {
                idb.initPromise = null;
                reject(err);
            }
        });
        return idb.initPromise;
    },
    _runTx: async (mode, executor, fallback) => {
        const runOnce = async () => {
            const db = await idb.init();
            return new Promise((resolve, reject) => {
                let settled = false;
                const finish = (val) => {
                    if (!settled) {
                        settled = true;
                        resolve(val);
                    }
                };
                let tx;
                try {
                    tx = db.transaction("store", mode);
                } catch (err) {
                    reject(err);
                    return;
                }
                if (mode === "readwrite") {
                    tx.oncomplete = () => finish(true);
                }
                tx.onerror = () => {
                    console.error("IndexedDB transaction error:", tx.error);
                    finish(fallback);
                };
                tx.onabort = () => {
                    console.error("IndexedDB transaction aborted:", tx.error);
                    finish(fallback);
                };
                try {
                    const req = executor(tx.objectStore("store"));
                    if (mode === "readonly") {
                        req.onsuccess = () => finish(req.result);
                    }
                    req.onerror = () => {
                        console.error("IndexedDB request error:", req.error);
                        finish(fallback);
                    };
                } catch (err) {
                    console.error("IndexedDB execution error:", err);
                    finish(fallback);
                }
            });
        };
        try {
            return await runOnce();
        } catch (err) {
            if (err?.name === "InvalidStateError") {
                idb.db = null;
                idb.initPromise = null;
                try {
                    return await runOnce();
                } catch (retryErr) {
                    console.error("IndexedDB retry failed:", retryErr);
                    return fallback;
                }
            }
            console.error("IndexedDB error:", err);
            return fallback;
        }
    },
    get: (key) => idb._runTx("readonly", (store) => store.get(key), null),
    set: (key, val) => idb._runTx("readwrite", (store) => store.put(val, key), false),
    del: (key) => idb._runTx("readwrite", (store) => store.delete(key), false)
};

export const migrateStorage = async () => {
    const keys = ["BEAN_LOG_MASTER_FINAL_data", "BEAN_LOG_MASTER_FINAL_recipes", "BEAN_LOG_MASTER_FINAL_gears", "BEAN_LOG_MASTER_FINAL_shops", "BEAN_LOG_MASTER_FINAL_key", "BEAN_LOG_MASTER_FINAL_theme", "BEAN_LOG_MASTER_FINAL_note_mode", "BEAN_LOG_MASTER_FINAL_sort_mode"];
    for (const k of keys) {
        const local = localStorage.getItem(k);
        if (local) { try { const parsed = JSON.parse(local); const exists = await idb.get(k); if (!exists) { await idb.set(k, parsed); } } catch {'error'} }
    }
};

export const calcAvg = (scores) => { const values = Object.values(scores).map(v => parseFloat(v)); if (values.some(v => isNaN(v))) return "0.0"; return (values.reduce((a, b) => a + b, 0) / 6).toFixed(1); };
export const getDisplayScore = (tasting) => (tasting.isManualTotal && tasting.totalScore !== undefined) ? Number(tasting.totalScore).toFixed(1) : calcAvg(tasting.scores);
export const getMaxScoreVal = (tastings) => (!tastings.length) ? 0 : Math.max(...tastings.map(t => parseFloat(getDisplayScore(t))));
export const getMaxScore = (tastings) => getMaxScoreVal(tastings).toFixed(1);
export const getBestTastingNote = (tastings) => { if (!tastings || tastings.length === 0) return null; const sorted = [...tastings].sort((a, b) => parseFloat(getDisplayScore(b)) - parseFloat(getDisplayScore(a))); return sorted[0].notes; };
export const calcPricePer100g = (price, weight) => { if(price === null || price === undefined || price === '' || !weight) return null; const p = parseFloat(String(price).replace(/,/g, '')); const w = parseFloat(String(weight).replace(/,/g, '')); if(isNaN(p) || isNaN(w) || w === 0) return null; return Math.round((p / w) * 100).toLocaleString(); };
export const formatWeight = (g) => { const num = parseFloat(g); if (isNaN(num)) return "0g"; if (num >= 1000) return `${(num/1000).toFixed(1)}kg`; return `${num}g`; };
export const formatTime = (sec) => `${Math.floor(sec/60)}:${(sec%60)<10?'0':''}${sec%60}`;

export const generateShareText = (bean, tasting) => {
    const score = getDisplayScore(tasting);
    const scoresText = Object.entries(tasting.scores).map(([key, val]) => `- ${SCORE_LABELS_KO[key]}: ${val}`).join('\n');
    const blendText = (bean.isBlend && Array.isArray(bean.blendInfo)) 
        ? `블렌드 정보: ${bean.blendInfo.map(b => `${b?.country || ''} ${b?.variety || ''} ${b?.ratio || ''}%`.trim()).join(', ')}` 
        : `국가: ${bean.country || '-'} / 지역: ${bean.region || '-'}`;
    return `[BeanLog 시음 기록]\n원두: ${bean.name}\n${blendText}\n가공: ${bean.processing || '-'} / 로스팅: ${bean.roastingLevel || '-'} (${bean.roastingDate || '-'})\n구매처: ${bean.shop || '-'}\n\n날짜: ${tasting.date}\n평점: ${score}\n[세부 점수]\n${scoresText}\n\n노트: ${tasting.notes || '-'}\n평가: ${tasting.desc || '-'}\n메모: ${tasting.memo || '-'}`;
};

export const generateBeanShareText = (bean) => {
    const blendText = (bean.isBlend && Array.isArray(bean.blendInfo)) 
        ? `블렌드 정보: ${bean.blendInfo.map(b => `${b?.country || ''} ${b?.variety || ''} ${b?.ratio || ''}%`.trim()).join(', ')}\n` 
        : `국가: ${bean.country || '-'} / 지역: ${bean.region || '-'}\n품종: ${bean.variety || '-'} / 고도: ${bean.altitude || '-'}\n`;
    const priceNum = Number(String(bean.price ?? '').replace(/,/g, ''));
    const cupNum = Number(String(bean.pricePerCup ?? '').replace(/,/g, ''));
    const priceText = bean.price && !isNaN(priceNum) ? `${priceNum.toLocaleString()}원` : '-';
    const cupText = bean.pricePerCup && !isNaN(cupNum) ? ` / 한잔: ${cupNum.toLocaleString()}원` : '';
    return `[BeanLog 원두 기록]\n원두: ${bean.name}\n${blendText}가공: ${bean.processing || '-'} / 로스팅: ${bean.roastingLevel || '-'}\n생산자: ${bean.producer || '-'}\n구매처: ${bean.shop || '-'} / 구매일: ${bean.purchaseDate || '-'}\n로스팅 날짜: ${bean.roastingDate || '-'}\n가격: ${priceText} (${bean.weight || '-'}g)${cupText}\n${bean.purchaseUrl ? `링크: ${bean.purchaseUrl}\n` : ''}노트: ${bean.notes || '-'}\n향미: ${bean.flavorDesc || '-'}\n메모: ${bean.memo || '-'}`;
};

export const calculateRatio = (b, w) => { 
    const bean = parseFloat(b)||0; if(bean===0) return "0:0"; 
    let totalWater = 0; const matches = w.trim().match(/(\d+(?:\.\d+)?)(?:g)?/g); 
    if (matches) matches.forEach(m => { if (!m.includes('g')) totalWater += parseFloat(m); }); 
    return `1 : ${(totalWater/bean).toFixed(1)}`; 
};

export const parseTags = (text) => {
    if (!text) return [];
    if (Array.isArray(text)) return text.map(t => String(t).trim()).filter(Boolean);
    const str = String(text);
    if (/[,/]/.test(str)) return str.split(/[,/]+/).map(t => t.trim()).filter(Boolean);
    return str.split(/\s+/).map(t => t.trim()).filter(Boolean);
};

export const getFlagEmoji = (countryName) => {
    if (!countryName || typeof countryName !== 'string') return null;
    const lower = countryName.toLowerCase().trim();
    const map = {
        '한국': '🇰🇷', 'korea': '🇰🇷', '대한민국': '🇰🇷', '에티오피아': '🇪🇹', 'ethiopia': '🇪🇹', '콜롬비아': '🇨🇴', 'colombia': '🇨🇴',
        '브라질': '🇧🇷', 'brazil': '🇧🇷', '과테말라': '🇬🇹', 'guatemala': '🇬🇹', '케냐': '🇰🇪', 'kenya': '🇰🇪',
        '코스타리카': '🇨🇷', 'costa rica': '🇨🇷', 'costarica': '🇨🇷', '파나마': '🇵🇦', 'panama': '🇵🇦',
        '엘살바도르': '🇸🇻', 'el salvador': '🇸🇻', 'elsalvador': '🇸🇻', '온두라스': '🇭🇳', 'honduras': '🇭🇳',
        '인도네시아': '🇮🇩', 'indonesia': '🇮🇩', '베트남': '🇻🇳', 'vietnam': '🇻🇳', '예멘': '🇾🇪', 'yemen': '🇾🇪',
        '르완다': '🇷🇼', 'rwanda': '🇷🇼', '부룬디': '🇧🇮', 'burundi': '🇧🇮', '탄자니아': '🇹🇿', 'tanzania': '🇹🇿',
        '멕시코': '🇲🇽', 'mexico': '🇲🇽', '페루': '🇵🇪', 'peru': '🇵🇪', '볼리비아': '🇧🇴', 'bolivia': '🇧🇴',
        '에콰도르': '🇪🇨', 'ecuador': '🇪🇨', '인도': '🇮🇳', 'india': '🇮🇳', '파푸아뉴기니': '🇵🇬', 'papua new guinea': '🇵🇬',
        '미국': '🇺🇸', 'usa': '🇺🇸', 'us': '🇺🇸', '하와이': '🇺🇸', '중국': '🇨🇳', 'china': '🇨🇳', '호주': '🇦🇺', 'australia': '🇦🇺', '니카라과': '🇳🇮',
    };
    for (const [key, emoji] of Object.entries(map)) { if (lower.includes(key)) return emoji; }
    return null;
};

export const getRoastAge = (dateStr) => {
    if (!dateStr || typeof dateStr !== 'string') return null;
    const normalized = toSafeDateString(dateStr);
    if (!normalized) return null;
    const now = new Date();
    const [y, m, d] = normalized.split('-').map(Number);
    const roast = new Date(y, m - 1, d);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diff = Math.floor((today - roast) / (86400000));
    return diff >= 0 ? `+${diff}` : `${diff}`;
};

const toSafeString = (val) => {
    if (val === null || val === undefined) return "";
    if (Array.isArray(val)) return val.map(toSafeString).filter(Boolean).join(", ");
    if (typeof val === "object") return "";
    return String(val).trim();
};

const toSafeNumberString = (val, { convertKg = false } = {}) => {
    if (val === null || val === undefined || val === "") return "";
    if (typeof val === "number") return Number.isFinite(val) ? String(val) : "";
    if (typeof val !== "string") return "";
    const trimmed = val.trim();
    if (!trimmed) return "";
    if (convertKg) {
        const kgMatch = trimmed.match(/^(\d+(?:\.\d+)?)\s*kg$/i);
        if (kgMatch) return String(Math.round(parseFloat(kgMatch[1]) * 1000));
    }
    const cleaned = trimmed.replace(/,/g, "");
    const match = cleaned.match(/\d+(?:\.\d+)?/);
    return match ? match[0] : "";
};

const toSafeDateString = (val) => {
    if (typeof val !== "string") return "";
    let trimmed = val.trim();
    if (!trimmed) return "";
    if (/^\d{4}-\d{2}-\d{2}T/.test(trimmed)) {
        trimmed = trimmed.split("T")[0];
    }
    const match = trimmed.match(/^(\d{4})[-./년\s]+(\d{1,2})[-./월\s]+(\d{1,2})[일.]?$/);
    if (!match) return "";
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(year, month - 1, day);
    if (
        date.getFullYear() !== year ||
        date.getMonth() !== month - 1 ||
        date.getDate() !== day
    ) {
        return "";
    }
    return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
};

const toSafeBool = (val) => {
    if (typeof val === "boolean") return val;
    if (typeof val === "string") return val.trim().toLowerCase() === "true";
    return false;
};

const toSafeBlendInfo = (val) => {
    if (!Array.isArray(val)) return [];
    return val
        .filter((item) => item && typeof item === "object" && !Array.isArray(item))
        .map((item) => ({
            country: toSafeString(item.country),
            variety: toSafeString(item.variety),
            ratio: toSafeNumberString(item.ratio),
        }))
        .filter((item) => item.country || item.variety || item.ratio);
};

export const parseOcrResponseText = (text) => {
    const cleaned = String(text || "").replace(/```json|```/gi, "").trim();
    let parsed;
    try {
        parsed = JSON.parse(cleaned);
    } catch {
        const start = cleaned.indexOf("{");
        const end = cleaned.lastIndexOf("}");
        if (start === -1 || end <= start) {
            throw new Error("OCR 응답에서 올바른 JSON 데이터를 찾지 못했습니다.");
        }
        parsed = JSON.parse(cleaned.slice(start, end + 1));
    }
    const target = Array.isArray(parsed) ? parsed[0] : parsed;
    if (!target || typeof target !== "object" || Array.isArray(target)) {
        throw new Error("OCR 응답 형식이 올바르지 않습니다.");
    }
    return target;
};

export const sanitizeOcrBeanData = (raw) => {
    const blendInfo = toSafeBlendInfo(raw?.blendInfo);
    const isBlend = toSafeBool(raw?.isBlend) || blendInfo.length > 0;
    return {
        name: toSafeString(raw?.name),
        country: toSafeString(raw?.country),
        region: toSafeString(raw?.region),
        altitude: toSafeString(raw?.altitude),
        variety: toSafeString(raw?.variety),
        processing: toSafeString(raw?.processing),
        roastingLevel: toSafeString(raw?.roastingLevel),
        producer: toSafeString(raw?.producer),
        shop: toSafeString(raw?.shop),
        roastingDate: toSafeDateString(raw?.roastingDate),
        purchaseUrl: toSafeString(raw?.purchaseUrl),
        price: toSafeNumberString(raw?.price),
        weight: toSafeNumberString(raw?.weight, { convertKg: true }),
        notes: toSafeString(raw?.notes),
        flavorDesc: toSafeString(raw?.flavorDesc),
        memo: toSafeString(raw?.memo),
        isBlend,
        blendInfo,
    };
};

export const sanitizeBeanForSave = (bean) => {
    const blendInfo = toSafeBlendInfo(bean?.blendInfo);
    const weight = toSafeNumberString(bean?.weight, { convertKg: true });
    let remainingWeight = bean?.remainingWeight;
    if (remainingWeight !== undefined) {
        const parsedRemaining = parseFloat(remainingWeight);
        const parsedWeight = parseFloat(weight);
        if (isNaN(parsedRemaining)) {
            remainingWeight = undefined;
        } else if (!isNaN(parsedWeight) && parsedRemaining > parsedWeight) {
            remainingWeight = parsedWeight;
        }
    }
    const next = {
        ...bean,
        name: toSafeString(bean?.name),
        country: toSafeString(bean?.country),
        region: toSafeString(bean?.region),
        altitude: toSafeString(bean?.altitude),
        variety: toSafeString(bean?.variety),
        processing: toSafeString(bean?.processing),
        roastingLevel: toSafeString(bean?.roastingLevel),
        producer: toSafeString(bean?.producer),
        shop: toSafeString(bean?.shop),
        roastingDate: toSafeDateString(bean?.roastingDate),
        purchaseDate: toSafeDateString(bean?.purchaseDate),
        purchaseUrl: toSafeString(bean?.purchaseUrl),
        price: toSafeNumberString(bean?.price),
        weight,
        pricePerCup: toSafeNumberString(bean?.pricePerCup),
        notes: toSafeString(bean?.notes),
        flavorDesc: toSafeString(bean?.flavorDesc),
        memo: toSafeString(bean?.memo),
        isBlend: toSafeBool(bean?.isBlend),
        blendInfo,
        tastings: Array.isArray(bean?.tastings) ? bean.tastings : [],
    };
    if (remainingWeight === undefined) {
        delete next.remainingWeight;
    } else {
        next.remainingWeight = remainingWeight;
    }
    return next;
};

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

const toSafeScores = (scores) => {
    const src = isPlainObject(scores) ? scores : {};
    const result = {};
    for (const key of Object.keys(SCORE_LABELS_KO)) {
        const n = parseFloat(src[key]);
        result[key] = Number.isFinite(n) ? n : 0;
    }
    return result;
};

const toSafeTastings = (val) => {
    if (!Array.isArray(val)) return [];
    return val.filter(isPlainObject).map((t) => {
        const totalScore = parseFloat(t.totalScore);
        const hasTotal = Number.isFinite(totalScore);
        return {
            ...t,
            date: toSafeDateString(t.date),
            scores: toSafeScores(t.scores),
            isManualTotal: hasTotal ? toSafeBool(t.isManualTotal) : false,
            totalScore: hasTotal ? totalScore : undefined,
            isIntensity: toSafeBool(t.isIntensity),
            notes: toSafeString(t.notes),
            desc: toSafeString(t.desc),
            memo: toSafeString(t.memo),
        };
    });
};

export const sanitizeBackupData = (raw) => {
    if (!isPlainObject(raw)) return null;
    const result = {};
    if (Array.isArray(raw.beans)) {
        result.beans = raw.beans.filter(isPlainObject).map((b) => ({
            ...sanitizeBeanForSave(b),
            mainImage: typeof b.mainImage === 'string' ? b.mainImage : null,
            isFinished: toSafeBool(b.isFinished),
            storageState: ['NORMAL', 'VACUUM', 'FROZEN'].includes(b.storageState) ? b.storageState : undefined,
            tastings: toSafeTastings(b.tastings),
        }));
    }
    if (Array.isArray(raw.recipes)) {
        result.recipes = raw.recipes.filter(isPlainObject).map((r, i) => ({
            id: r.id !== undefined && r.id !== null ? r.id : `recipe_${i}`,
            title: toSafeString(r.title),
            bean: toSafeString(r.bean),
            water: toSafeString(r.water),
            interval: toSafeString(r.interval),
            endTime: toSafeString(r.endTime),
            memo: toSafeString(r.memo),
        }));
    }
    if (Array.isArray(raw.gears)) {
        result.gears = raw.gears.filter(isPlainObject).map((g, i) => ({
            id: g.id !== undefined && g.id !== null ? g.id : `gear_${i}`,
            name: toSafeString(g.name),
            date: toSafeDateString(g.date),
            price: toSafeNumberString(g.price),
        })).filter((g) => g.date);
    }
    if (Array.isArray(raw.shops)) {
        result.shops = raw.shops.filter(isPlainObject).map((s, i) => ({
            id: s.id !== undefined && s.id !== null ? s.id : `shop_${i}`,
            name: toSafeString(s.name),
            url: toSafeString(s.url),
        })).filter((s) => s.name);
    }
    if (typeof raw.key === 'string' && raw.key) result.key = raw.key;
    return result;
};

export const isSameYearMonth = (dateStr, year, monthIndex) => {
    if (!dateStr || typeof dateStr !== 'string') return false;
    const [y, m] = dateStr.split('-').map(Number);
    return y === year && m - 1 === monthIndex;
};

export const getDemoData = () => {
    const now = new Date();
    const d = (days) => getLocalDateString(new Date(now.getTime() - days * 86400000));
    return [
        { id: `demo_${Date.now() + 1}`, name: "에티오피아 예가체프 G1", country: "에티오피아", region: "예가체프", variety: "Heirloom", processing: "Washed", altitude: "1900-2200m", roastingLevel: "Light", producer: "", roastingDate: d(15), purchaseDate: d(10), shop: "데모 커피 로스터스", purchaseUrl: "", weight: "200", price: "22000", pricePerCup: "", notes: "자스민, 베르가못, 복숭아, 꿀", flavorDesc: "꽃향기와 함께 상큼한 과일의 산미가 매력적입니다.", memo: "핸드드립으로 내렸을 때 가장 맛이 좋았음.", isFinished: false, isBlend: false, blendInfo: [], mainImage: DEMO_IMG_1, tastings: [{ date: d(5), scores: { acidity: 8.5, balance: 8.0, sweetness: 8.2, cleanCup: 8.5, body: 7.5, flavor: 8.8 }, isManualTotal: false, totalScore: 0, notes: "자스민, 레몬, 복숭아", desc: "향이 폭발적이다. 산미가 기분 좋게 느껴진다.", memo: "하리오 V60 / 93도 / 1:16 비율" }] },
        { id: `demo_${Date.now() + 2}`, name: "하우스 블렌드 '선샤인'", country: "", region: "", variety: "", processing: "", altitude: "", roastingLevel: "Medium", producer: "", roastingDate: d(25), purchaseDate: d(20), shop: "데모 커피 로스터스", purchaseUrl: "", weight: "500", price: "35000", pricePerCup: "", notes: "견과류, 다크 초콜릿, 좋은 밸런스", flavorDesc: "매일 마시기 좋은 고소하고 균형잡힌 커피.", memo: "", isFinished: true, isBlend: true, blendInfo: [{ country: "브라질", variety: "Catuai", ratio: "60" }, { country: "콜롬비아", variety: "Castillo", ratio: "40" }], mainImage: DEMO_IMG_2, tastings: [{ date: d(15), scores: { acidity: 7.0, balance: 8.5, sweetness: 7.8, cleanCup: 8.0, body: 8.2, flavor: 7.5 }, isManualTotal: false, totalScore: 0, notes: "아몬드, 초콜릿, 카라멜", desc: "고소함이 지배적이며, 식었을 때 단맛이 올라온다.", memo: "자동 머신으로 추출" }] },
        { id: `demo_${Date.now() + 3}`, name: "스타벅스 오늘의 커피", shop: "스타벅스", pricePerCup: "4200", weight: "", purchaseDate: d(2), notes: "무난한 맛, 약간의 스모키함", isFinished: false, isBlend: true, tastings: [{ date: d(2), scores: { acidity: 6.5, balance: 7.0, sweetness: 6.5, cleanCup: 7.0, body: 7.5, flavor: 6.5 }, isManualTotal: true, totalScore: "7.0", notes: "스모키, 탄맛", desc: "진하고 무난한 맛.", memo: "" }] },
        { id: `demo_${Date.now() + 4}`, name: "블루보틀 놀라 플로트", shop: "블루보틀", pricePerCup: "7500", weight: "", purchaseDate: d(1), notes: "달콤한 라떼, 아이스크림", isFinished: false, isBlend: true, tastings: [] }
    ];
};