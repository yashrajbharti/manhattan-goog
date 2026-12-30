import React from 'react';
import { cn } from '@/lib/utils';

interface AnimatedFlameProps extends Omit<React.SVGProps<SVGSVGElement>, 'children'> {
  className?: string;
}

/**
 * Slower, graceful layered white animated flame for the full Streak Calendar view
 * (shown only when today is practiced and currently selected).
 */
export const AnimatedFlame: React.FC<AnimatedFlameProps> = ({ className, ...rest }) => {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      style={{ filter: 'drop-shadow(0 0 4px rgba(255, 255, 255, 0.45))' }}
      className={cn('streak-flame-live h-[18px] w-[18px] shrink-0 overflow-visible', className)}
      {...rest}
    >
      {/* Lively white sparks rising out of the flame */}
      <circle cx="10.2" cy="8.2" r="0.95" fill="#FFFFFF" className="streak-spark-a" />
      <circle cx="14.2" cy="7.6" r="0.85" fill="#FFFFFF" className="streak-spark-b" />
      <circle cx="12.1" cy="6.6" r="0.75" fill="#FFFFFF" className="streak-spark-c" />

      {/* Soft translucent outer white aura breathing gently behind the flame */}
      <g className="streak-flame-aura">
        <path
          d="M12.3 1.4C12.3 1.4 17 5.9 17.6 10.1C17.8 11.4 17.2 12.6 17.2 12.6C18.1 11.9 18.7 10.9 18.9 9.8C20.5 11.7 21 14.3 20.3 16.8C19.5 20.1 16.3 22.4 12.1 22.4C7.8 22.4 4.5 19.7 4 16.1C3.5 12.4 5.8 9 8.4 6.7C8.1 8.2 8.6 9.5 9.4 10.3C9 7.1 10.4 3.7 12.3 1.4Z"
          fill="#FFFFFF"
          fillOpacity="0.34"
        />
      </g>

      {/* Main crisp white flame body */}
      <g className="streak-flame-outer">
        <path
          d="M12.2 2.4C12.2 2.4 16.2 6.4 16.7 10C16.9 11.3 16.4 12.4 16.4 12.4C17.1 11.8 17.7 10.9 17.9 10C19.2 11.6 19.7 13.9 19.1 16.1C18.4 19.2 15.6 21.5 12.1 21.5C8.4 21.5 5.5 19.1 5 15.9C4.6 12.6 6.5 9.6 8.8 7.5C8.6 8.8 9 9.9 9.6 10.6C9.3 7.7 10.5 4.5 12.2 2.4Z"
          fill="#FFFFFF"
        />
      </g>

      {/* Subtle breathing inner core gives layered depth to the white flame */}
      <g className="streak-flame-inner">
        <path
          d="M12.1 12.4C12.1 12.4 14.3 14.5 14.5 16.6C14.7 18.7 13.7 20.5 12.1 20.5C10.4 20.5 9.4 18.9 9.6 16.9C9.8 14.9 11 13.5 12.1 12.4Z"
          fill="var(--primary)"
          fillOpacity="0.26"
        />
      </g>
    </svg>
  );
};
