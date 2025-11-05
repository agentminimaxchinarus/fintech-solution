import React, { useState } from "react";

interface SelectProps extends React.HTMLAttributes<HTMLDivElement> {
  value?: string;
  onValueChange?: (value: string) => void;
  children?: React.ReactNode;
}

export const Select = React.forwardRef<HTMLDivElement, SelectProps>(
  ({ value, onValueChange, children, ...props }, ref) => {
    const [open, setOpen] = useState(false);

    return (
      <div ref={ref} className="relative" {...props}>
        {children}
      </div>
    );
  }
);
Select.displayName = "Select";

export const SelectTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement>
>(({ className, ...props }, ref) => (
  <button
    ref={ref}
    className={`w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 text-left focus:outline-none focus:ring-2 focus:ring-blue-500 flex items-center justify-between ${className || ""}`}
    {...props}
  />
));
SelectTrigger.displayName = "SelectTrigger";

export const SelectValue = ({ placeholder = "Select..." }: { placeholder?: string }) => (
  <span className="text-gray-600">{placeholder}</span>
);

export const SelectContent = ({ children }: { children?: React.ReactNode }) => (
  <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-300 rounded-lg shadow-lg z-50">
    {children}
  </div>
);

export const SelectItem = ({
  value,
  children,
  onClick,
}: {
  value: string;
  children?: React.ReactNode;
  onClick?: () => void;
}) => (
  <div
    onClick={onClick}
    className="px-3 py-2 hover:bg-gray-100 cursor-pointer text-gray-900"
    data-value={value}
  >
    {children}
  </div>
);
