import React from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Info } from "lucide-react";

const colorClasses = {
  blue: {
    bg: 'from-blue-50 to-blue-100',
    icon: 'bg-blue-500',
    text: 'text-blue-900',
    subtitle: 'text-blue-700'
  },
  slate: {
    bg: 'from-slate-50 to-slate-100',
    icon: 'bg-slate-700',
    text: 'text-slate-900',
    subtitle: 'text-slate-700'
  },
  red: {
    bg: 'from-red-50 to-red-100',
    icon: 'bg-red-500',
    text: 'text-red-900',
    subtitle: 'text-red-700'
  },
  amber: {
    bg: 'from-amber-50 to-amber-100',
    icon: 'bg-amber-500',
    text: 'text-amber-900',
    subtitle: 'text-amber-700'
  },
  green: {
    bg: 'from-green-50 to-green-100',
    icon: 'bg-green-500',
    text: 'text-green-900',
    subtitle: 'text-green-700'
  },
};

export default function KPICard({ title, value, icon: Icon, subtitle, color = 'slate', tooltip }) {
  const classes = colorClasses[color];

  return (
    <Card className={`border-0 shadow-md bg-gradient-to-br ${classes.bg}`}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <p className={`text-sm font-medium ${classes.subtitle}`}>{title}</p>
            {tooltip && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="w-3 h-3 text-slate-400 cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p className="text-xs">{tooltip}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </div>
          <div className={`p-2 rounded-lg ${classes.icon} bg-opacity-10`}>
            <Icon className={`w-5 h-5 ${classes.icon.replace('bg-', 'text-')}`} />
          </div>
        </div>
        <p className={`text-3xl font-bold ${classes.text} mb-1`}>{value}</p>
        {subtitle && (
          <p className={`text-xs ${classes.subtitle}`}>{subtitle}</p>
        )}
      </CardContent>
    </Card>
  );
}