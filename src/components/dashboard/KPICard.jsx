import React from 'react';
import { Card } from "@/components/ui/card";
import { TrendingUp, TrendingDown } from 'lucide-react';

const colorClasses = {
  blue: 'bg-blue-500',
  slate: 'bg-slate-700',
  red: 'bg-red-500',
  amber: 'bg-amber-500',
  green: 'bg-green-500',
};

export default function KPICard({ title, value, icon: Icon, trend, trendUp, subtitle, color = 'slate' }) {
  return (
    <Card className="p-6 bg-white border-slate-200 hover:shadow-lg transition-shadow duration-300">
      <div className="flex justify-between items-start">
        <div className="space-y-2 flex-1">
          <p className="text-sm font-medium text-slate-600">{title}</p>
          <p className="text-3xl font-bold text-slate-900 tracking-tight">{value}</p>
          {trend && (
            <div className="flex items-center gap-1.5 text-sm">
              {trendUp ? (
                <TrendingUp className="w-4 h-4 text-green-600" />
              ) : (
                <TrendingDown className="w-4 h-4 text-red-600" />
              )}
              <span className={trendUp ? "text-green-600 font-medium" : "text-red-600 font-medium"}>
                {trend}
              </span>
            </div>
          )}
          {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
        </div>
        <div className={`p-3 rounded-xl ${colorClasses[color]} bg-opacity-10`}>
          <Icon className={`w-6 h-6 ${colorClasses[color].replace('bg-', 'text-')}`} />
        </div>
      </div>
    </Card>
  );
}