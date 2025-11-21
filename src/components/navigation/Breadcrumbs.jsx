import React from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Home } from "lucide-react";

export default function Breadcrumbs({ items }) {
  if (!items || items.length === 0) return null;

  return (
    <nav className="flex items-center space-x-2 text-sm text-slate-600 mb-4">
      <Link 
        to="/" 
        className="hover:text-slate-900 transition-colors flex items-center gap-1"
      >
        <Home className="w-4 h-4" />
      </Link>
      
      {items.map((item, index) => (
        <React.Fragment key={`breadcrumb-${index}`}>
          <ChevronRight className="w-4 h-4 text-slate-400" />
          {item.url && index < items.length - 1 ? (
            <Link 
              to={item.url} 
              className="hover:text-slate-900 transition-colors font-medium"
            >
              {item.label}
            </Link>
          ) : (
            <span className={index === items.length - 1 ? "text-slate-900 font-semibold" : "text-slate-600"}>
              {item.label}
            </span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}