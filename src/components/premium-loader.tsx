'use client';

import { motion } from 'framer-motion';
import { Lock } from 'lucide-react';

export function BrandLoader({
  label = 'Loading workspace...',
  fullScreen = false,
}: {
  label?: string;
  fullScreen?: boolean;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-4 ${
        fullScreen ? 'min-h-screen w-full bg-[#f5f8f7]' : 'min-h-[calc(100vh-4rem)] w-full'
      }`}
    >
      <div className="relative h-14 w-14 flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1.25, ease: 'linear' }}
          className="absolute inset-0 rounded-full border-[2.5px] border-[#0f766e]/15 border-t-[#0f766e]"
        />
        <motion.div
          animate={{ scale: [0.94, 1.04, 0.94] }}
          transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}
          className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#138a80] to-[#0f766e] flex items-center justify-center text-white shadow-[0_6px_16px_-4px_rgba(15,118,110,0.45)]"
        >
          <Lock className="h-4 w-4" aria-hidden="true" />
        </motion.div>
      </div>
      <div className="text-center space-y-1">
        <p className="text-sm font-semibold text-[#0c1a17] tracking-tight">
          {label}
        </p>
        <div className="flex items-center justify-center gap-1">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              animate={{ opacity: [0.25, 1, 0.25] }}
              transition={{
                repeat: Infinity,
                duration: 1.2,
                delay: i * 0.2,
              }}
              className="h-1.5 w-1.5 rounded-full bg-[#0f766e]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="w-full space-y-7" aria-hidden="true">
      <div className="h-16 rounded-2xl skeleton-shimmer" />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 rounded-2xl skeleton-shimmer" />
        ))}
      </div>
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-48 rounded-2xl skeleton-shimmer" />
        ))}
      </div>
    </div>
  );
}
