import React from 'react';
import { Tag, X, FileText } from 'lucide-react';
import { idb } from '../utils';
import { STORAGE_KEY } from '../constants';

export const LabelModal = ({ 
    isOpen, 
    onClose, 
    labelTargetBean, 
    labelTemplate, 
    setLabelTemplate, 
    generateLabelText,
    showToastMsg
}) => {
    if (!isOpen || !labelTargetBean) return null;

    const handleTemplateChange = (val) => {
        setLabelTemplate(val);
        idb.set(`${STORAGE_KEY}_label_template`, val);
    };

    const handleCopy = () => {
        const text = generateLabelText(labelTargetBean, labelTemplate);
        navigator.clipboard.writeText(text).then(() => {
            showToastMsg("라벨이 클립보드에 복사되었습니다.");
            onClose();
        }).catch(() => showToastMsg("복사 실패"));
    };

    return (
        <div className="fixed inset-0 z-[70] bg-black/50 dark:bg-black/70 flex items-center justify-center p-4 animate-in fade-in" onClick={onClose}>
            <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-3xl p-6 shadow-xl animate-pop flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2"><Tag size={20} className="text-blue-500" /> 원두 라벨 만들기</h3>
                    <button onClick={onClose} className="p-1.5 bg-slate-100 dark:bg-slate-800 rounded-full text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"><X size={18}/></button>
                </div>
                
                <div className="flex-1 overflow-y-auto space-y-4 no-scrollbar">
                    <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 block">태그 추가 (터치)</label>
                        <div className="flex flex-wrap gap-1.5">
                            {['[원두명]', '[구매처]', '[로스팅일]', '[로스팅일_짧게]', '[원두노트]', '[국가]', '[가공방식]', '[고도]', '[품종]', '[로스팅포인트]'].map(tag => (
                                <button key={tag} onClick={() => handleTemplateChange(labelTemplate + tag)} className="px-2 py-1 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-[10px] font-bold rounded-lg border border-blue-100 dark:border-blue-900/30 active:scale-95 transition-transform">{tag}</button>
                            ))}
                        </div>
                    </div>
                    
                    <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">템플릿 편집</label>
                        <textarea 
                            className="w-full bg-slate-50 dark:bg-slate-800 dark:text-white p-3 rounded-xl text-sm font-medium outline-none resize-none h-24 border border-slate-100 dark:border-slate-700 focus:border-blue-300 dark:focus:border-blue-700 transition-colors" 
                            value={labelTemplate} 
                            onChange={(e) => handleTemplateChange(e.target.value)}
                        />
                    </div>
                    
                    <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 block">미리보기</label>
                        <div className="bg-slate-100 dark:bg-slate-800 p-4 rounded-xl text-sm whitespace-pre-wrap font-medium dark:text-slate-300 min-h-[4rem]">
                            {generateLabelText(labelTargetBean, labelTemplate) || <span className="text-slate-400 italic">미리보기가 없습니다.</span>}
                        </div>
                    </div>
                </div>
                
                <button onClick={handleCopy} className="w-full py-4 mt-4 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-2xl font-bold flex items-center justify-center gap-2 active:scale-95 transition-transform shadow-lg">
                    <FileText size={18} /> 라벨 텍스트 복사
                </button>
            </div>
        </div>
    );
};
