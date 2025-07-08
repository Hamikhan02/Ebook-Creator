import React from 'react';
import { cn } from '../utils/cn';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  variant?: 'default' | 'gradient' | 'glass' | 'elevated';
  padding?: 'sm' | 'md' | 'lg' | 'xl';
  hover?: boolean;
  rounded?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  shadow?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  onClick?: () => void;
}

const Card: React.FC<CardProps> = ({
  children,
  className,
  variant = 'default',
  padding = 'md',
  hover = false,
  rounded = 'xl',
  shadow = 'lg',
  onClick,
}) => {
  const baseClasses = 'transition-all duration-300 ease-in-out';
  
  const variants = {
    default: 'card',
    gradient: 'card card-gradient',
    glass: 'glass backdrop-blur-lg',
    elevated: 'bg-white border border-gray-200/60 shadow-xl hover:shadow-2xl'
  };
  
  const paddings = {
    sm: 'p-3',
    md: 'p-4',
    lg: 'p-6',
    xl: 'p-8'
  };
  
  const roundings = {
    sm: 'rounded-sm',
    md: 'rounded-md',
    lg: 'rounded-lg',
    xl: 'rounded-xl',
    '2xl': 'rounded-2xl'
  };
  
  const shadows = {
    sm: 'shadow-sm',
    md: 'shadow-md',
    lg: 'shadow-lg',
    xl: 'shadow-xl',
    '2xl': 'shadow-2xl'
  };
  
  const classes = cn(
    baseClasses,
    variants[variant],
    paddings[padding],
    roundings[rounded],
    variant === 'default' && shadows[shadow],
    hover && 'hover:scale-[1.02] hover:shadow-2xl cursor-pointer',
    onClick && 'cursor-pointer',
    className
  );
  
  return (
    <div 
      className={classes}
      onClick={onClick}
    >
      {children}
    </div>
  );
};

export default Card; 