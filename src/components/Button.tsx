import React from 'react';
import { cn } from '../utils/cn';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'success' | 'danger' | 'ghost' | 'gradient';
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'icon';
  loading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
  gradient?: boolean;
  children?: React.ReactNode;
}

const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  iconPosition = 'left',
  fullWidth = false,
  gradient = false,
  className,
  children,
  disabled,
  ...props
}) => {
  const baseClasses = 'btn font-medium transition-all duration-200 ease-in-out relative overflow-hidden';
  
  const variants = {
    primary: 'btn-primary',
    secondary: 'btn-secondary',
    success: 'btn-success',
    danger: 'btn-danger',
    ghost: 'bg-transparent hover:bg-gray-100 text-gray-700 border border-transparent hover:border-gray-200',
    gradient: 'text-white bg-gradient-to-r from-purple-500 via-pink-500 to-red-500 hover:from-purple-600 hover:via-pink-600 hover:to-red-600 shadow-lg hover:shadow-xl'
  };
  
  const sizes = {
    sm: 'btn-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'btn-lg',
    xl: 'btn-xl',
    icon: 'btn-icon'
  };
  
  const classes = cn(
    baseClasses,
    variants[variant],
    sizes[size],
    fullWidth && 'w-full',
    (loading || disabled) && 'opacity-70 cursor-not-allowed',
    className
  );
  
  const LoadingSpinner = () => (
    <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
  );
  
  const IconWrapper = ({ children: iconChildren }: { children: React.ReactNode }) => (
    <span className={cn(
      'flex items-center justify-center',
      size === 'sm' && 'w-3 h-3',
      size === 'md' && 'w-4 h-4',
      size === 'lg' && 'w-5 h-5',
      size === 'xl' && 'w-6 h-6'
    )}>
      {iconChildren}
    </span>
  );
  
  return (
    <button 
      className={classes}
      disabled={loading || disabled}
      {...props}
    >
      {/* Shimmer effect overlay */}
      <div className="absolute inset-0 -inset-x-2 opacity-0 hover:opacity-100 transition-opacity duration-200">
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer"></div>
      </div>
      
      {/* Content */}
      <div className="relative flex items-center justify-center gap-2">
        {loading && <LoadingSpinner />}
        {!loading && icon && iconPosition === 'left' && <IconWrapper>{icon}</IconWrapper>}
        {children && (
          <span className={cn(
            'truncate',
            size === 'icon' && 'sr-only'
          )}>
            {children}
          </span>
        )}
        {!loading && icon && iconPosition === 'right' && <IconWrapper>{icon}</IconWrapper>}
      </div>
    </button>
  );
};

export default Button; 