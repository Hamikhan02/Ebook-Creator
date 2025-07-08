import React from 'react';
import { cn } from '../utils/cn';

interface LoadingSpinnerProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  color?: 'primary' | 'secondary' | 'success' | 'danger' | 'white' | 'gray';
  variant?: 'spin' | 'dots' | 'pulse' | 'bounce' | 'gradient';
  className?: string;
  text?: string;
  overlay?: boolean;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'md',
  color = 'primary',
  variant = 'spin',
  className,
  text,
  overlay = false,
}) => {
  const sizes = {
    xs: 'w-3 h-3',
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8',
    xl: 'w-12 h-12',
  };

  const colors = {
    primary: 'text-blue-600 border-blue-600',
    secondary: 'text-gray-600 border-gray-600',
    success: 'text-green-600 border-green-600',
    danger: 'text-red-600 border-red-600',
    white: 'text-white border-white',
    gray: 'text-gray-400 border-gray-400',
  };

  const SpinVariant = () => (
    <div className={cn(
      'animate-spin rounded-full border-2 border-gray-200',
      sizes[size],
      colors[color],
      'border-t-current',
      className
    )} />
  );

  const DotsVariant = () => (
    <div className={cn('flex space-x-1', className)}>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className={cn(
            'rounded-full animate-pulse',
            size === 'xs' && 'w-1 h-1',
            size === 'sm' && 'w-1.5 h-1.5',
            size === 'md' && 'w-2 h-2',
            size === 'lg' && 'w-3 h-3',
            size === 'xl' && 'w-4 h-4',
            color === 'primary' && 'bg-blue-600',
            color === 'secondary' && 'bg-gray-600',
            color === 'success' && 'bg-green-600',
            color === 'danger' && 'bg-red-600',
            color === 'white' && 'bg-white',
            color === 'gray' && 'bg-gray-400'
          )}
          style={{ animationDelay: `${i * 0.1}s` }}
        />
      ))}
    </div>
  );

  const PulseVariant = () => (
    <div className={cn(
      'animate-pulse rounded-full',
      sizes[size],
      color === 'primary' && 'bg-blue-600',
      color === 'secondary' && 'bg-gray-600',
      color === 'success' && 'bg-green-600',
      color === 'danger' && 'bg-red-600',
      color === 'white' && 'bg-white',
      color === 'gray' && 'bg-gray-400',
      className
    )} />
  );

  const BounceVariant = () => (
    <div className={cn('flex space-x-1', className)}>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className={cn(
            'rounded-full animate-bounce',
            size === 'xs' && 'w-1 h-1',
            size === 'sm' && 'w-1.5 h-1.5',
            size === 'md' && 'w-2 h-2',
            size === 'lg' && 'w-3 h-3',
            size === 'xl' && 'w-4 h-4',
            color === 'primary' && 'bg-blue-600',
            color === 'secondary' && 'bg-gray-600',
            color === 'success' && 'bg-green-600',
            color === 'danger' && 'bg-red-600',
            color === 'white' && 'bg-white',
            color === 'gray' && 'bg-gray-400'
          )}
          style={{ animationDelay: `${i * 0.1}s` }}
        />
      ))}
    </div>
  );

  const GradientVariant = () => (
    <div className={cn(
      'animate-spin rounded-full border-2 border-transparent',
      sizes[size],
      className
    )}>
      <div className="w-full h-full rounded-full bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 animate-spin" 
           style={{ 
             mask: 'radial-gradient(circle at center, transparent 40%, black 41%)',
             WebkitMask: 'radial-gradient(circle at center, transparent 40%, black 41%)'
           }} />
    </div>
  );

  const renderSpinner = () => {
    switch (variant) {
      case 'dots': return <DotsVariant />;
      case 'pulse': return <PulseVariant />;
      case 'bounce': return <BounceVariant />;
      case 'gradient': return <GradientVariant />;
      default: return <SpinVariant />;
    }
  };

  const content = (
    <div className="flex flex-col items-center space-y-2">
      {renderSpinner()}
      {text && (
        <p className={cn(
          'text-sm font-medium',
          color === 'primary' && 'text-blue-600',
          color === 'secondary' && 'text-gray-600',
          color === 'success' && 'text-green-600',
          color === 'danger' && 'text-red-600',
          color === 'white' && 'text-white',
          color === 'gray' && 'text-gray-400'
        )}>
          {text}
        </p>
      )}
    </div>
  );

  if (overlay) {
    return (
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
        <div className="bg-white rounded-2xl p-6 shadow-2xl">
          {content}
        </div>
      </div>
    );
  }

  return content;
};

export default LoadingSpinner; 