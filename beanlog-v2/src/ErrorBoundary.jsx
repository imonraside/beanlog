import React from 'react';
import { RefreshCw, Trash2 } from 'lucide-react';
import { idb } from './utils';
import { STORAGE_KEY, RECIPE_STORAGE_KEY, GEAR_STORAGE_KEY, SHOP_STORAGE_KEY } from './constants';

export class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    componentDidCatch(error, info) {
        console.error('앱 렌더링 오류:', error, info);
    }

    handleReset = async () => {
        if (!confirm("모든 데이터가 삭제됩니다. 초기화하시겠습니까?")) return;
        await idb.del(`${STORAGE_KEY}_data`);
        await idb.del(RECIPE_STORAGE_KEY);
        await idb.del(GEAR_STORAGE_KEY);
        await idb.del(SHOP_STORAGE_KEY);
        await idb.del(`${STORAGE_KEY}_key`);
        localStorage.removeItem(`${STORAGE_KEY}_last_local_backup_date`);
        localStorage.removeItem(`${STORAGE_KEY}_last_auto_backup_date`);
        window.location.reload();
    };

    render() {
        if (!this.state.hasError) return this.props.children;
        return (
            <div className="h-[100dvh] flex flex-col items-center justify-center bg-white dark:bg-slate-900 max-w-md mx-auto p-6 text-center">
                <h1 className="text-lg font-black text-slate-900 dark:text-white mb-2">앱을 불러오는 중 문제가 발생했습니다</h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 break-keep">
                    저장된 데이터가 손상됐을 수 있습니다. 새로고침해도 같은 화면이 반복되면 데이터 초기화를 시도해 주세요.
                </p>
                <div className="w-full max-w-xs flex flex-col gap-2">
                    <button onClick={() => window.location.reload()} className="w-full py-4 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-bold rounded-2xl flex items-center justify-center gap-2">
                        <RefreshCw size={18}/> 새로고침
                    </button>
                    <button onClick={this.handleReset} className="w-full py-4 text-red-500 font-bold bg-red-50 dark:bg-red-900/20 rounded-2xl flex items-center justify-center gap-2">
                        <Trash2 size={18}/> 데이터 초기화
                    </button>
                </div>
            </div>
        );
    }
}
