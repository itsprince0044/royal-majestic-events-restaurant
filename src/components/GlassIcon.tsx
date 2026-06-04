import React from 'react';
import { motion } from 'framer-motion';
import { LucideIcon } from 'lucide-react';

interface GlassIconProps {
  icon: LucideIcon;
  className?: string;
  iconClassName?: string;
  onClick?: () => void;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const GlassIcon: React.FC<GlassIconProps> = ({ 
  icon: Icon, 
  className = '', 
  iconClassName = '', 
  onClick,
  size = 'md'
}) => {
  const sizeClasses = {
    sm: 'w-10 h-10 p-2',
    md: 'w-14 h-14 p-3',
    lg: 'w-20 h-20 p-4',
    xl: 'w-32 h-32 p-6'
  };

  const iconSizes = {
    sm: 'w-5 h-5',
    md: 'w-7 h-7',
    lg: 'w-10 h-10',
    xl: 'w-16 h-16'
  };

  return (
    <motion.div
      whileHover={{ scale: 1.05, rotate: 5 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={`
        relative flex items-center justify-center
        bg-white/10 backdrop-blur-md
        border border-white/20
        rounded-[2rem] shadow-2xl
        cursor-pointer group overflow-hidden
        ${sizeClasses[size]}
        ${className}
      `}
    >
      {/* Glossy Reflection */}
      <div className="absolute inset-0 bg-gradient-to-tr from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      
      {/* Inner Glow */}
      <div className="absolute inset-0 rounded-[2rem] border border-white/10 pointer-events-none" />
      
      <Icon className={`
        relative z-10 text-white drop-shadow-lg
        group-hover:text-majestic-gold transition-colors duration-300
        ${iconSizes[size]}
        ${iconClassName}
      `} />
      
      {/* Animated Shine */}
      <motion.div
        initial={{ x: '-100%' }}
        whileHover={{ x: '100%' }}
        transition={{ duration: 0.8, ease: "easeInOut" }}
        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent skew-x-12 pointer-events-none"
      />
    </motion.div>
  );
};

export default GlassIcon;
