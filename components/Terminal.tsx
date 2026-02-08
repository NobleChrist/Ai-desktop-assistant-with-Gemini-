
import React from 'react';
import { LogEntry } from '../types';

interface TerminalProps {
  logs: LogEntry[];
}

export const Terminal: React.FC<TerminalProps> = ({ logs }) => {
  const scrollRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  const getColor = (type: LogEntry['type']) => {
    switch (type) {
      case 'error': return 'text-red-500';
      case 'warning': return 'text-amber-500';
      case 'success': return 'text-emerald-400';
      default: return 'text-cyan-400/80';
    }
  };

  return (
    <div className="flex-1 bg-black/60 border border-cyan-900/30 rounded-sm p-4 font-mono text-[10px] overflow-hidden flex flex-col backdrop-blur-md">
      <div className="mb-3 flex items-center justify-between border-b border-cyan-900/20 pb-2">
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse"></div>
          <span className="text-cyan-600 uppercase tracking-[0.3em] font-black">LEO Core Diagnostics</span>
        </div>
        <span className="text-[8px] text-cyan-900 uppercase">Ver 3.1.2</span>
      </div>
      <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-1.5 scrollbar-hide">
        {logs.map((log) => (
          <div key={log.id} className="flex gap-3 items-start leading-relaxed">
            <span className="text-cyan-900/60 font-bold">[{log.timestamp.toLocaleTimeString()}]</span>
            <span className={`${getColor(log.type)}`}>
              {log.type === 'error' ? '>> CRITICAL_FAIL: ' : 
               log.type === 'warning' ? '>> ADVISORY: ' : 
               log.type === 'success' ? '>> EXEC_OK: ' : '>> INFO: '}
              {log.message}
            </span>
          </div>
        ))}
        {logs.length === 0 && <div className="text-cyan-900/30 italic uppercase tracking-widest text-center py-4">Awaiting system initialization...</div>}
      </div>
    </div>
  );
};
