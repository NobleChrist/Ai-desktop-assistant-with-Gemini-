
import React from 'react';

interface ArcReactorProps {
  isActive: boolean;
  isProcessing: boolean;
}

export const ArcReactor: React.FC<ArcReactorProps> = ({ isActive, isProcessing }) => {
  return (
    <div className="relative w-64 h-64 md:w-80 md:h-80 flex items-center justify-center">
      {/* Outer rotating ring */}
      <div className={`absolute inset-0 rounded-full border-2 border-dashed border-cyan-500/30 animate-[spin_10s_linear_infinite] ${isActive ? 'opacity-100' : 'opacity-20'}`}></div>
      
      {/* Inner pulsing glow */}
      <div className={`absolute inset-4 rounded-full arc-reactor transition-all duration-1000 ${isActive ? 'scale-100 opacity-80' : 'scale-90 opacity-10'}`}></div>
      
      {/* Core center */}
      <div className={`relative w-32 h-32 rounded-full flex items-center justify-center transition-all duration-500 ${isProcessing ? 'scale-110 shadow-[0_0_50px_rgba(6,182,212,0.8)]' : ''}`}>
        <div className={`w-full h-full rounded-full border-4 border-cyan-400/50 flex items-center justify-center overflow-hidden`}>
          <div className={`w-24 h-24 rounded-full bg-cyan-400 transition-opacity duration-300 ${isProcessing ? 'opacity-100 animate-pulse' : 'opacity-40'}`}></div>
        </div>
        
        {/* Triangles */}
        {[0, 120, 240].map((deg) => (
          <div 
            key={deg}
            className="absolute w-2 h-8 bg-cyan-500 rounded-full origin-bottom"
            style={{ 
              transform: `rotate(${deg}deg) translateY(-40px)`,
              opacity: isActive ? 0.8 : 0.2
            }}
          ></div>
        ))}
      </div>
      
      {/* Circular segments */}
      <svg className="absolute w-full h-full" viewBox="0 0 100 100">
        <circle
          cx="50" cy="50" r="45"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.5"
          className="text-cyan-500/20"
          strokeDasharray="5,10"
        />
        {isProcessing && (
           <circle
           cx="50" cy="50" r="45"
           fill="none"
           stroke="currentColor"
           strokeWidth="1"
           className="text-cyan-400 animate-[spin_2s_linear_infinite]"
           strokeDasharray="20,180"
         />
        )}
      </svg>
    </div>
  );
};
