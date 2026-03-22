import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';

const PHRASES = [
  "Pronto para forjar plugins épicos?",
  "Sua mana está baixa, que tal uma poção?",
  "Isso vai precisar de um toque de mestre...",
  "Compilando ideias em realidade...",
  "Um bom código é como uma fortaleza de obsidiana.",
  "Cuidado com os bugs rastejantes!",
  "A magia do Java flui através desta forja.",
  "Precisa de uma ajudinha com essa lógica?",
  "Meus circuitos estão formigando com tanta criatividade!",
  "Não esqueça de testar antes de colocar no servidor!",
  "Cada linha de código é um bloco na sua construção.",
  "Sinto cheiro de código limpo e otimizado!",
  "Que a força da Redstone esteja com você."
];

interface MascotProps {
  className?: string;
}

export const Mascot: React.FC<MascotProps> = ({ className }) => {
  const [currentPhrase, setCurrentPhrase] = useState<string | null>(null);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    // Show a random phrase every 45 seconds
    const interval = setInterval(() => {
      if (Math.random() > 0.3) {
        const randomPhrase = PHRASES[Math.floor(Math.random() * PHRASES.length)];
        setCurrentPhrase(randomPhrase);
        
        // Hide phrase after 8 seconds
        setTimeout(() => {
          setCurrentPhrase(null);
        }, 5000);
      }
    }, 45000);

    // Initial phrase
    setTimeout(() => {
      setCurrentPhrase(PHRASES[0]);
      setTimeout(() => setCurrentPhrase(null), 8000);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  if (!isVisible) return null;

  return (
    <div className={className || "fixed bottom-24 md:bottom-4 right-4 z-50 flex items-end gap-4 pointer-events-none"}>
      <AnimatePresence>
        {currentPhrase && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="bg-zinc-900 mc-border p-3 max-w-[200px] mb-16 relative pointer-events-auto shadow-2xl"
          >
            <button 
              onClick={() => setCurrentPhrase(null)}
              className="absolute -top-2 -right-2 bg-zinc-800 mc-border p-0.5 hover:bg-zinc-700"
            >
              <X className="w-3 h-3 text-zinc-400" />
            </button>
            <p className="font-pixel text-[8px] text-zinc-300 leading-relaxed">
              {currentPhrase}
            </p>
            {/* Speech bubble pointer */}
            <div className="absolute -bottom-2 right-8 w-4 h-4 bg-zinc-900 border-r-4 border-b-4 border-zinc-700 transform rotate-45" />
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div 
        className="relative cursor-pointer pointer-events-auto group"
        whileHover={{ scale: 1.05 }}
        onClick={() => {
          const randomPhrase = PHRASES[Math.floor(Math.random() * PHRASES.length)];
          setCurrentPhrase(randomPhrase);
          setTimeout(() => setCurrentPhrase(null), 8000);
        }}
      >
        {/* Particles (0s and 1s) */}
        <div className="absolute -inset-8 pointer-events-none overflow-hidden">
          {[...Array(6)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute font-mono text-[10px] text-ai-400 font-bold drop-shadow-[0_0_2px_rgba(192,132,252,0.8)]"
              initial={{ 
                y: 60, 
                x: 20 + Math.random() * 60,
                opacity: 0 
              }}
              animate={{ 
                y: -20,
                opacity: [0, 1, 0],
              }}
              transition={{ 
                duration: 2 + Math.random() * 2,
                repeat: Infinity,
                delay: Math.random() * 2
              }}
            >
              {Math.random() > 0.5 ? '1' : '0'}
            </motion.div>
          ))}
        </div>

        {/* Mascot SVG - Mestre Craft */}
        <div className="w-32 h-32 relative drop-shadow-[0_0_15px_rgba(168,85,247,0.2)]">
          <svg viewBox="0 0 100 100" className="w-full h-full">
            {/* Legs */}
            <rect x="35" y="74" width="12" height="20" fill="#a8a29e" stroke="#57534e" strokeWidth="1.5" />
            <rect x="53" y="74" width="12" height="20" fill="#a8a29e" stroke="#57534e" strokeWidth="1.5" />
            
            {/* Body - Iron */}
            <rect x="30" y="39" width="40" height="35" fill="#d6d3d1" stroke="#78716c" strokeWidth="2" />
            <rect x="35" y="44" width="30" height="25" fill="#e7e5e4" />
            
            {/* Mana Core (Purple translucent) */}
            <rect x="42" y="50" width="16" height="16" fill="#a855f7" opacity="0.8" />
            <rect x="46" y="54" width="8" height="8" fill="#e9d5ff" className="animate-pulse" />
            <rect x="48" y="56" width="4" height="4" fill="#ffffff" />

            {/* Arms */}
            <rect x="16" y="39" width="14" height="40" fill="#d6d3d1" stroke="#78716c" strokeWidth="2" />
            <rect x="70" y="39" width="14" height="40" fill="#d6d3d1" stroke="#78716c" strokeWidth="2" />

            {/* Left Hand - Pickaxe */}
            <g transform="translate(5, 65) rotate(-45)">
              {/* Handle */}
              <rect x="12" y="0" width="4" height="35" fill="#78350f" stroke="#451a03" strokeWidth="1" />
              {/* Pickaxe Head (Diamond/Enchanted) */}
              <path d="M 0 12 Q 14 0 28 12 L 24 16 Q 14 6 4 16 Z" fill="#22d3ee" stroke="#0891b2" strokeWidth="1" />
              {/* Enchantment glow */}
              <path d="M 0 12 Q 14 0 28 12 L 24 16 Q 14 6 4 16 Z" fill="#a855f7" opacity="0.4" className="animate-pulse" />
            </g>

            {/* Right Hand - Scroll */}
            <g transform="translate(72, 60) rotate(15)">
              <rect x="0" y="0" width="16" height="22" fill="#fef3c7" stroke="#d97706" strokeWidth="1.5" />
              <line x1="3" y1="5" x2="13" y2="5" stroke="#d97706" strokeWidth="1" />
              <line x1="3" y1="10" x2="10" y2="10" stroke="#d97706" strokeWidth="1" />
              <line x1="3" y1="15" x2="13" y2="15" stroke="#d97706" strokeWidth="1" />
              {/* Magic glow on scroll */}
              <circle cx="8" cy="11" r="6" fill="#a855f7" opacity="0.4" className="animate-pulse" />
            </g>

            {/* Head */}
            <rect x="40" y="15" width="20" height="24" fill="#d6d3d1" stroke="#78716c" strokeWidth="2" />
            
            {/* Visor (Computer Screen) */}
            <rect x="42" y="20" width="16" height="10" fill="#0c0a09" stroke="#292524" strokeWidth="1" />
            
            {/* Digital Eyes */}
            <rect x="44" y="23" width="4" height="4" fill="#22d3ee" className="animate-pulse" />
            <rect x="52" y="23" width="4" height="4" fill="#22d3ee" className="animate-pulse" />
            
            {/* Golem Nose */}
            <rect x="46" y="30" width="8" height="9" fill="#a8a29e" stroke="#78716c" strokeWidth="1" />
            
            {/* Vines/Moss (Digital corruption/mana veins) */}
            <path d="M 30 45 L 35 50 L 35 55" fill="none" stroke="#a855f7" strokeWidth="1.5" opacity="0.6" />
            <path d="M 70 55 L 65 60 L 65 65" fill="none" stroke="#a855f7" strokeWidth="1.5" opacity="0.6" />
          </svg>
        </div>
      </motion.div>
    </div>
  );
};
