import React from "react";
import { Loader2 } from "lucide-react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
  loading?: boolean;
}

export function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  className = "",
  ...props
}: ButtonProps) {
  const variants = {
    primary:
      "bg-[#111113] dark:bg-[#EDEDEF] hover:bg-zinc-800 dark:hover:bg-white text-white dark:text-[#090A0D] border border-[#111113] dark:border-[#EDEDEF] shadow-xs",
    secondary:
      "bg-white dark:bg-[#17181E] hover:bg-zinc-50 dark:hover:bg-[#1F2129] text-zinc-800 dark:text-[#EDEDEF] border border-zinc-200 dark:border-white/[0.08] shadow-xs",
    ghost:
      "bg-transparent hover:bg-zinc-100 dark:hover:bg-white/[0.06] text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white border border-transparent",
    danger:
      "bg-white dark:bg-[#17181E] hover:bg-rose-50 dark:hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-zinc-200 dark:border-white/[0.08] hover:border-rose-200 dark:hover:border-rose-500/30",
  };

  const sizes = {
    sm: "px-3 py-1.5 text-xs rounded-lg gap-1.5",
    md: "px-4 py-2 text-xs font-medium rounded-xl gap-2",
  };

  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-medium transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
      {children}
    </button>
  );
}
