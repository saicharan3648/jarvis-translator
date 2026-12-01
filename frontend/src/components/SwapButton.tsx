import { motion } from 'framer-motion';
import { ArrowLeftRight } from 'lucide-react';

interface SwapButtonProps {
  onClick: () => void;
  disabled?: boolean;
  rotationCount: number;
}

export function SwapButton({ onClick, disabled = false, rotationCount }: SwapButtonProps) {
  return (
    <div className="flex items-center justify-center py-1 lg:py-0">
      <motion.button
        type="button"
        onClick={onClick}
        disabled={disabled}
        animate={{ rotate: rotationCount * 180 }}
        whileHover={disabled ? undefined : { scale: 1.07 }}
        whileTap={disabled ? undefined : { scale: 0.94 }}
        transition={{ type: 'spring', stiffness: 320, damping: 22 }}
        aria-label="Swap source and target languages"
        title={disabled ? 'Select or detect a source language first to swap' : 'Swap languages'}
        className={`flex h-12 w-12 items-center justify-center rounded-full border shadow-glass-light transition-colors focus:outline-none focus:ring-4 focus:ring-violet-100 dark:focus:ring-violet-900/40 ${
          disabled
            ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-600'
            : 'border-purple-200 bg-white text-violet-700 hover:border-violet-400 hover:bg-gradient-to-br hover:from-violet-50 hover:to-purple-100 dark:border-violet-800 dark:bg-slate-900 dark:text-violet-300 dark:hover:bg-violet-950'
        }`}
      >
        <ArrowLeftRight className="h-5 w-5 rotate-90 lg:rotate-0" />
      </motion.button>
    </div>
  );
}
