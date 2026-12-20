'use client';

import * as React from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';

const Select = SelectPrimitive.Root;
const SelectGroup = SelectPrimitive.Group;
const SelectValue = SelectPrimitive.Value;

const SelectTrigger = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger> & {
    icon?: React.ReactNode;
  }
>(({ className = '', children, icon, ...props }, ref) => (
  <SelectPrimitive.Trigger
    ref={ref}
    className={`group inline-flex h-10 items-center justify-between gap-2 rounded-xl border border-[#d1dad6] bg-white px-3.5 text-sm font-medium text-[#0c1a17] shadow-[0_1px_2px_rgba(12,26,23,0.04)] transition-all hover:border-[#0f766e]/50 hover:bg-[#fafcfb] focus:border-[#0f766e] focus:outline-none focus:ring-2 focus:ring-[#0f766e]/15 data-[state=open]:border-[#0f766e] data-[state=open]:ring-2 data-[state=open]:ring-[#0f766e]/15 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer whitespace-nowrap ${className}`}
    {...props}
  >
    <span className="inline-flex items-center gap-2 truncate">
      {icon && <span className="text-[#465b55] shrink-0">{icon}</span>}
      {children}
    </span>
    <SelectPrimitive.Icon asChild>
      <ChevronDown
        className="h-4 w-4 text-[#465b55] shrink-0 transition-transform duration-200 group-data-[state=open]:rotate-180"
        aria-hidden="true"
      />
    </SelectPrimitive.Icon>
  </SelectPrimitive.Trigger>
));
SelectTrigger.displayName = SelectPrimitive.Trigger.displayName;

const SelectContent = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>
>(({ className = '', children, position = 'popper', ...props }, ref) => (
  <SelectPrimitive.Portal>
    <SelectPrimitive.Content
      ref={ref}
      position={position}
      sideOffset={6}
      className={`z-[70] max-h-80 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl border border-[#dce4e0] bg-white p-1.5 text-[#0c1a17] shadow-[0_12px_36px_-6px_rgba(12,26,23,0.14),0_2px_6px_rgba(12,26,23,0.06)] animate-in fade-in-0 zoom-in-95 data-[side=bottom]:slide-in-from-top-1 ${className}`}
      {...props}
    >
      <SelectPrimitive.ScrollUpButton className="flex cursor-default items-center justify-center py-1 text-[#465b55]">
        <ChevronUp className="h-4 w-4" aria-hidden="true" />
      </SelectPrimitive.ScrollUpButton>
      <SelectPrimitive.Viewport className="p-0.5 space-y-0.5">
        {children}
      </SelectPrimitive.Viewport>
      <SelectPrimitive.ScrollDownButton className="flex cursor-default items-center justify-center py-1 text-[#465b55]">
        <ChevronDown className="h-4 w-4" aria-hidden="true" />
      </SelectPrimitive.ScrollDownButton>
    </SelectPrimitive.Content>
  </SelectPrimitive.Portal>
));
SelectContent.displayName = SelectPrimitive.Content.displayName;

const SelectItem = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>
>(({ className = '', children, ...props }, ref) => (
  <SelectPrimitive.Item
    ref={ref}
    className={`relative flex w-full cursor-pointer select-none items-center justify-between gap-2 rounded-lg py-2 pl-3 pr-8 text-sm font-medium text-[#0c1a17] outline-none transition-colors hover:bg-[#f0fdfa] focus:bg-[#f0fdfa] focus:text-[#0f766e] data-[state=checked]:bg-[#f0fdfa] data-[state=checked]:text-[#0f766e] data-[disabled]:pointer-events-none data-[disabled]:opacity-50 ${className}`}
    {...props}
  >
    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    <span className="absolute right-2.5 flex h-4 w-4 items-center justify-center">
      <SelectPrimitive.ItemIndicator>
        <Check className="h-4 w-4 text-[#0f766e]" aria-hidden="true" />
      </SelectPrimitive.ItemIndicator>
    </span>
  </SelectPrimitive.Item>
));
SelectItem.displayName = SelectPrimitive.Item.displayName;

export {
  Select,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectItem,
};
