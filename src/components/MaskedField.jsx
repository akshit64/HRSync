import React, { useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { maskSensitive } from '../utils/calculations';

export default function MaskedField({ label, value, visibleChars = 4, compact = false }) {
  const [revealed, setRevealed] = useState(false);

  return (
    <div className={`flex items-center justify-between gap-2 ${compact ? 'text-xs' : 'text-sm'}`}>
      {label && <span className="text-slate-500 font-medium">{label}</span>}
      <button
        type="button"
        onClick={() => setRevealed((prev) => !prev)}
        className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 hover:bg-slate-200/80 px-2 py-1 font-mono text-xs text-slate-700 transition-colors cursor-pointer"
        title={revealed ? 'Click to mask' : 'Click to reveal sensitive field'}
      >
        <Lock className="w-3 h-3 text-slate-400 shrink-0" />
        <span>{revealed ? value : maskSensitive(value, visibleChars)}</span>
        {revealed ? (
          <EyeOff className="w-3.5 h-3.5 text-slate-500 shrink-0" />
        ) : (
          <Eye className="w-3.5 h-3.5 text-slate-500 shrink-0" />
        )}
      </button>
    </div>
  );
}
