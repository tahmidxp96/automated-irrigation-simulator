import React, { useMemo, useState } from 'react';
import katex from 'katex';
import { Check, Copy } from 'lucide-react';

interface KaTeXProps {
  math: string;
  block?: boolean;
  eqNum?: number;
}

export const MathView: React.FC<KaTeXProps> = ({ math, block = false, eqNum }) => {
  const [copied, setCopied] = useState(false);

  const html = useMemo(() => {
    try {
      return katex.renderToString(math, {
        displayMode: block,
        throwOnError: false,
      });
    } catch {
      return math;
    }
  }, [math, block]);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(math);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!block) {
    return (
      <span
        dangerouslySetInnerHTML={{ __html: html }}
        className="inline text-neutral-950 font-serif px-0.5"
      />
    );
  }

  return (
    <div
      onClick={handleCopy}
      title="Click to copy LaTeX formula"
      className="group relative my-4 py-2 px-3 flex items-center justify-between hover:bg-neutral-50 rounded transition-colors cursor-pointer text-neutral-950 font-serif"
    >
      <div
        dangerouslySetInnerHTML={{ __html: html }}
        className="flex-1 text-center overflow-x-auto text-neutral-950"
      />
      {eqNum !== undefined && (
        <span className="text-sm font-serif text-neutral-800 ml-4 select-none shrink-0 font-normal">
          ({eqNum})
        </span>
      )}
      <div className="absolute right-2 top-0 opacity-0 group-hover:opacity-100 transition-opacity bg-neutral-800 text-white px-1.5 py-0.5 rounded text-[11px] font-sans flex items-center gap-1 shadow">
        {copied ? <Check className="w-2.5 h-2.5" /> : <Copy className="w-2.5 h-2.5" />}
        <span>{copied ? 'Copied' : 'TeX'}</span>
      </div>
    </div>
  );
};

