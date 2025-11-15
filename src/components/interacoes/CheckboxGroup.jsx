import React from 'react';
import { Checkbox } from "@/components/ui/checkbox";

export default function CheckboxGroup({ options, selected, onChange }) {
  const handleToggle = (option) => {
    if (selected.includes(option)) {
      onChange(selected.filter(item => item !== option));
    } else {
      onChange([...selected, option]);
    }
  };

  return (
    <div className="grid md:grid-cols-2 gap-3">
      {options.map((option) => {
        const isSelected = selected.includes(option);
        return (
          <label
            key={option}
            className={`
              flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition-all duration-200
              ${isSelected 
                ? 'border-blue-500 bg-blue-50' 
                : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
              }
            `}
          >
            <Checkbox
              checked={isSelected}
              onCheckedChange={() => handleToggle(option)}
              className="mt-0.5"
            />
            <span className={`text-sm leading-relaxed ${isSelected ? 'font-semibold text-blue-900' : 'text-slate-700'}`}>
              {option}
            </span>
          </label>
        );
      })}
    </div>
  );
}