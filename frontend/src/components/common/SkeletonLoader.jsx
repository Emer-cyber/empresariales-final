import React from 'react';

export const SkeletonLoader = ({ type = 'table', count = 5 }) => {
  if (type === 'cards') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="p-5 bg-white rounded-xl border border-slate-200/80 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-slate-200"></div>
              <div className="space-y-1.5 flex-1">
                <div className="h-4 bg-slate-200 rounded w-3/4"></div>
                <div className="h-3 bg-slate-100 rounded w-1/2"></div>
              </div>
            </div>
            <div className="h-3 bg-slate-100 rounded w-full"></div>
            <div className="h-8 bg-slate-100 rounded-lg w-full mt-2"></div>
          </div>
        ))}
      </div>
    );
  }

  if (type === 'slots') {
    return (
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5 animate-pulse">
        {Array.from({ length: count || 8 }).map((_, i) => (
          <div key={i} className="h-10 bg-slate-200 rounded-lg"></div>
        ))}
      </div>
    );
  }

  // Default: Table skeleton
  return (
    <div className="w-full bg-white rounded-xl border border-slate-200/80 overflow-hidden animate-pulse">
      <div className="h-12 bg-slate-100 border-b border-slate-200 flex items-center px-6 gap-4">
        <div className="h-4 bg-slate-200 rounded w-1/4"></div>
        <div className="h-4 bg-slate-200 rounded w-1/4"></div>
        <div className="h-4 bg-slate-200 rounded w-1/6"></div>
        <div className="h-4 bg-slate-200 rounded w-1/6"></div>
      </div>
      <div className="divide-y divide-slate-100">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="h-16 flex items-center px-6 gap-4">
            <div className="h-4 bg-slate-200 rounded w-1/4"></div>
            <div className="h-3 bg-slate-100 rounded w-1/4"></div>
            <div className="h-3 bg-slate-100 rounded w-1/6"></div>
            <div className="h-6 bg-slate-200 rounded-full w-20"></div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SkeletonLoader;
