import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Calendar, Zap, Pickaxe, Users, CheckSquare, Square, Package, ChevronRight, Leaf } from 'lucide-react';
import { cn } from '../utils/cn';

import { Challenge } from '../types';

interface DashboardProps {
  mana: number;
  xp: number;
  challenges: Challenge[];
  manaConsumption?: Record<string, number>;
  ecoMode: boolean;
  setEcoMode: (value: boolean) => void;
  onBuyMana: () => void;
  onManageSubscription: () => void;
  onClaimReward: (challengeId: number) => void;
  theme: string;
}

export const Dashboard: React.FC<DashboardProps> = ({ mana, xp, challenges, manaConsumption = {}, ecoMode, setEcoMode, onBuyMana, onManageSubscription, onClaimReward, theme }) => {
  const baseThemeConfig = {
    bg: 'bg-zinc-950',
    card: 'bg-zinc-900',
    border: 'border-zinc-950',
    text: 'text-white',
    textMuted: 'text-zinc-400',
    button: 'bg-zinc-800 hover:bg-zinc-700',
    accent: 'text-mana-400',
    progressBg: 'bg-zinc-950',
    progressBar: 'bg-ai-500 border-ai-400',
    challengeCompletedBg: 'bg-ai-900/20 border-ai-900/50',
    challengeCompletedText: 'text-ai-400',
    challengeProgressIncomplete: 'bg-amber-500',
    challengeProgressComplete: 'bg-ai-500',
    claimButton: 'bg-ai-500 hover:bg-ai-400',
    chartBlocks: ['bg-ai-500', 'bg-blue-500', 'bg-purple-500', 'bg-amber-500', 'bg-red-500', 'bg-ai-600', 'bg-mana-500'],
    gradient: "from-zinc-950 via-zinc-900/80 to-zinc-950"
  };

  const themeConfig: Record<string, any> = {
    light: {
      ...baseThemeConfig,
      mascotGlow: 'shadow-[0_0_30px_rgba(168,85,247,0.2)]',
      mascotPose: 'smiling',
      chartBlocks: ['bg-blue-400', 'bg-ai-400', 'bg-amber-400', 'bg-red-400', 'bg-purple-400', 'bg-pink-400', 'bg-cyan-400'],
      bgImage: "bg-[url('https://images.unsplash.com/photo-1513002749550-c59d786b8e6c?q=80&w=2000&auto=format&fit=crop')]",
      gradient: "from-zinc-950 via-zinc-900/80 to-zinc-950"
    },
    dark: {
      ...baseThemeConfig,
      mascotGlow: 'shadow-[0_0_30px_rgba(168,85,247,0.4)]',
      mascotPose: 'focused',
      bgImage: "bg-[url('https://images.unsplash.com/photo-1607853202273-797f1c22a38e?q=80&w=2000&auto=format&fit=crop')]",
    },
    nether: {
      ...baseThemeConfig,
      mascotGlow: 'shadow-[0_0_30px_rgba(251,146,60,0.6)]',
      mascotPose: 'determined',
      bgImage: "bg-[url('https://images.unsplash.com/photo-1502481851512-e9e2529bfbf9?q=80&w=2000&auto=format&fit=crop')]",
    },
    end: {
      ...baseThemeConfig,
      mascotGlow: 'shadow-[0_0_30px_rgba(192,132,252,0.6)]',
      mascotPose: 'curious',
      bgImage: "bg-[url('https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=2000&auto=format&fit=crop')]",
    },
    forest: {
      ...baseThemeConfig,
      mascotGlow: 'shadow-[0_0_30px_rgba(52,211,153,0.6)]',
      mascotPose: 'smiling',
      bgImage: "bg-[url('https://images.unsplash.com/photo-1448375240586-882707db888b?q=80&w=2000&auto=format&fit=crop')]",
    },
    desert: {
      ...baseThemeConfig,
      mascotGlow: 'shadow-[0_0_30px_rgba(234,179,8,0.6)]',
      mascotPose: 'focused',
      bgImage: "bg-[url('https://images.unsplash.com/photo-1509316785289-025f5b846b35?q=80&w=2000&auto=format&fit=crop')]",
    },
    ocean: {
      ...baseThemeConfig,
      mascotGlow: 'shadow-[0_0_30px_rgba(6,182,212,0.6)]',
      mascotPose: 'curious',
      bgImage: "bg-[url('https://images.unsplash.com/photo-1518837695005-2083093ee35b?q=80&w=2000&auto=format&fit=crop')]",
    },
    'theme-purple': {
      ...baseThemeConfig,
      mascotGlow: 'shadow-[0_0_30px_rgba(168,85,247,0.4)]',
      mascotPose: 'focused',
      bgImage: "bg-[url('https://images.unsplash.com/photo-1607853202273-797f1c22a38e?q=80&w=2000&auto=format&fit=crop')]",
    },
    'theme-blue': {
      ...baseThemeConfig,
      mascotGlow: 'shadow-[0_0_30px_rgba(59,130,246,0.4)]',
      mascotPose: 'focused',
      bgImage: "bg-[url('https://images.unsplash.com/photo-1607853202273-797f1c22a38e?q=80&w=2000&auto=format&fit=crop')]",
    },
    'theme-red': {
      ...baseThemeConfig,
      mascotGlow: 'shadow-[0_0_30px_rgba(239,68,68,0.4)]',
      mascotPose: 'focused',
      bgImage: "bg-[url('https://images.unsplash.com/photo-1607853202273-797f1c22a38e?q=80&w=2000&auto=format&fit=crop')]",
    }
  };

  const resolvedTheme = theme === 'automatic' 
    ? (new Date().getHours() >= 6 && new Date().getHours() < 18 ? 'light' : 'dark')
    : theme;

  const t = themeConfig[resolvedTheme] || themeConfig.dark;

  const getChartData = () => {
    const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    const data = [];
    let totalMana = 0;
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateString = date.toISOString().split('T')[0];
      const value = manaConsumption[dateString] || 0;
      totalMana += value;
      data.push({
        day: days[date.getDay()],
        value,
        color: t.chartBlocks[6 - i]
      });
    }
    
    const average = Math.round(totalMana / 7);
    return { data, average };
  };

  const { data: chartData, average: chartAverage } = getChartData();

  const getIcon = (iconName: string) => {
    switch (iconName) {
      case 'pickaxe': return <Pickaxe className="w-5 h-5 text-amber-400" />;
      case 'users': return <Users className="w-5 h-5 text-emerald-400" />;
      case 'package': return <Package className="w-5 h-5 text-blue-400" />;
      default: return <Pickaxe className="w-5 h-5 text-amber-400" />;
    }
  };

  const getLevelInfo = (xp: number) => {
    let level = 0;
    let required = 100;
    let currentXp = xp;
    while (currentXp >= required) {
      currentXp -= required;
      level++;
      required = (level + 1) * 100;
    }
    const titles = [
      'INICIANTE', 'APRENDIZ', 'ARTESÃO', 'MESTRE', 'GRÃO-MESTRE', 'LENDA'
    ];
    const title = titles[Math.min(level, titles.length - 1)];
    const progress = Math.floor((currentXp / required) * 100);
    return { level, title, progress, currentXp, required };
  };

  const { level, title, progress, currentXp, required } = getLevelInfo(xp);

  return (
    <div className={cn("absolute inset-0 overflow-y-auto", t.bg)}>
      {/* Cave Background */}
      <div className="absolute inset-0 z-0 opacity-20 pointer-events-none">
        <div className={cn("absolute inset-0 bg-cover bg-center mix-blend-overlay", t.bgImage)} />
        <div className={cn("absolute inset-0 bg-gradient-to-b", t.gradient)} />
      </div>

      <div className="relative z-10 max-w-5xl mx-auto p-4 md:p-8 space-y-8">
        
        {/* Top Section: Mascot & Level + Mana Balance */}
        <div className="grid md:grid-cols-2 gap-8">
          
          {/* Mascot & Level */}
          <div className={cn("mc-panel p-6 flex flex-col sm:flex-row items-center gap-6 relative overflow-hidden backdrop-blur-sm border-4", t.card, t.border)}>
            {/* Speech Bubble */}
            <div className={cn("absolute top-4 right-4 mc-border p-3 shadow-xl", t.card)}>
              <p className={cn("font-pixel text-[10px]", t.textMuted)}>Ótimo progresso, Artesão!</p>
              <div className={cn("absolute -bottom-2 left-4 w-4 h-4 border-r-4 border-b-4 transform rotate-45", t.card, t.border)} />
            </div>

            {/* Mascot SVG */}
            <div className={cn("w-32 h-32 relative shrink-0", t.mascotGlow)}>
              {/* Particles */}
              <div className="absolute -inset-4 pointer-events-none overflow-hidden">
                {[...Array(4)].map((_, i) => (
                  <motion.div
                    key={i}
                    className="absolute font-mono text-[10px] text-ai-400 font-bold"
                    initial={{ y: 40, x: 10 + Math.random() * 40, opacity: 0 }}
                    animate={{ y: -10, opacity: [0, 1, 0] }}
                    transition={{ duration: 2 + Math.random() * 2, repeat: Infinity, delay: Math.random() * 2 }}
                  >
                    {Math.random() > 0.5 ? '1' : '0'}
                  </motion.div>
                ))}
              </div>
              <svg viewBox="0 0 100 100" className="w-full h-full">
                <rect x="35" y="74" width="12" height="20" fill="#a8a29e" stroke="#57534e" strokeWidth="1.5" />
                <rect x="53" y="74" width="12" height="20" fill="#a8a29e" stroke="#57534e" strokeWidth="1.5" />
                <rect x="30" y="39" width="40" height="35" fill="#d6d3d1" stroke="#78716c" strokeWidth="2" />
                <rect x="35" y="44" width="30" height="25" fill="#e7e5e4" />
                <rect x="42" y="50" width="16" height="16" fill="#a855f7" opacity="0.8" />
                <rect x="46" y="54" width="8" height="8" fill="#e9d5ff" className="animate-pulse" />
                <rect x="48" y="56" width="4" height="4" fill="#ffffff" />
                <rect x="16" y="39" width="14" height="40" fill="#d6d3d1" stroke="#78716c" strokeWidth="2" />
                <rect x="70" y="39" width="14" height="40" fill="#d6d3d1" stroke="#78716c" strokeWidth="2" />
                <g transform="translate(5, 65) rotate(-45)">
                  <rect x="12" y="0" width="4" height="35" fill="#78350f" stroke="#451a03" strokeWidth="1" />
                  <path d="M 0 12 Q 14 0 28 12 L 24 16 Q 14 6 4 16 Z" fill="#22d3ee" stroke="#0891b2" strokeWidth="1" />
                  <path d="M 0 12 Q 14 0 28 12 L 24 16 Q 14 6 4 16 Z" fill="#a855f7" opacity="0.4" className="animate-pulse" />
                </g>
                <g transform="translate(72, 60) rotate(15)">
                  <rect x="0" y="0" width="16" height="22" fill="#fef3c7" stroke="#d97706" strokeWidth="1.5" />
                  <line x1="3" y1="5" x2="13" y2="5" stroke="#d97706" strokeWidth="1" />
                  <line x1="3" y1="10" x2="10" y2="10" stroke="#d97706" strokeWidth="1" />
                  <line x1="3" y1="15" x2="13" y2="15" stroke="#d97706" strokeWidth="1" />
                  <circle cx="8" cy="11" r="6" fill="#a855f7" opacity="0.4" className="animate-pulse" />
                </g>
                <rect x="40" y="15" width="20" height="24" fill="#d6d3d1" stroke="#78716c" strokeWidth="2" />
                <rect x="42" y="20" width="16" height="10" fill="#0c0a09" stroke="#292524" strokeWidth="1" />
                {t.mascotPose === 'smiling' && (
                  <>
                    <rect x="44" y="23" width="4" height="4" fill="#22d3ee" className="animate-pulse" />
                    <rect x="52" y="23" width="4" height="4" fill="#22d3ee" className="animate-pulse" />
                  </>
                )}
                {t.mascotPose === 'focused' && (
                  <>
                    <rect x="44" y="24" width="4" height="2" fill="#22d3ee" className="animate-pulse" />
                    <rect x="52" y="24" width="4" height="2" fill="#22d3ee" className="animate-pulse" />
                  </>
                )}
                {t.mascotPose === 'determined' && (
                  <>
                    <path d="M 43 22 L 48 24 L 48 27 L 43 27 Z" fill="#22d3ee" className="animate-pulse" />
                    <path d="M 57 22 L 52 24 L 52 27 L 57 27 Z" fill="#22d3ee" className="animate-pulse" />
                  </>
                )}
                {t.mascotPose === 'curious' && (
                  <>
                    <rect x="44" y="23" width="4" height="4" fill="#22d3ee" className="animate-pulse" />
                    <rect x="52" y="21" width="4" height="6" fill="#22d3ee" className="animate-pulse" />
                  </>
                )}
                <rect x="46" y="30" width="8" height="9" fill="#a8a29e" stroke="#78716c" strokeWidth="1" />
                <path d="M 30 45 L 35 50 L 35 55" fill="none" stroke="#a855f7" strokeWidth="1.5" opacity="0.6" />
                <path d="M 70 55 L 65 60 L 65 65" fill="none" stroke="#a855f7" strokeWidth="1.5" opacity="0.6" />
              </svg>
            </div>

            <div className="flex-1 w-full mt-4 sm:mt-0">
              <h3 className={cn("font-pixel text-[10px] mb-2", t.textMuted)}>NÍVEL {level} • {title}</h3>
              <div className={cn("h-6 mc-border relative overflow-hidden", t.progressBg)}>
                <div className={cn("absolute inset-y-0 left-0 border-r-4 transition-all duration-500", t.progressBar)} style={{ width: `${progress}%` }} />
                <div className="absolute inset-0 flex items-center justify-center font-pixel text-[10px] text-white drop-shadow-md">
                  {currentXp} / {required} XP
                </div>
              </div>
            </div>
          </div>

          {/* Mana Balance & Eco Mode */}
          <div className={cn("mc-panel p-6 flex flex-col justify-between backdrop-blur-sm border-4", t.card, t.border)}>
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className={cn("font-pixel text-sm mb-1", t.textMuted)}>SALDO DE MANA</h3>
                <div className="flex items-center gap-3">
                  <Zap className={cn("w-8 h-8", t.accent)} />
                  <span className={cn("font-pixel text-3xl", t.text)}>{mana}<span className={cn("text-lg", t.textMuted)}>/500</span></span>
                </div>
              </div>
              <div className="text-right">
                <div className={cn("flex items-center justify-end gap-1.5 mb-1", t.textMuted)}>
                  <Calendar className="w-3 h-3" />
                  <span className="font-pixel text-[8px]">PRÓX. RECARGA</span>
                </div>
                <div className={cn("font-pixel text-[10px]", t.text)}>15 ABR 2026</div>
              </div>
            </div>

            <div className={cn("h-4 mc-border relative overflow-hidden mb-6", t.progressBg)}>
              <div 
                className={cn("absolute inset-y-0 left-0 border-r-4 transition-all duration-1000", t.progressBar)} 
                style={{ width: `${Math.min(100, (mana / 500) * 100)}%` }}
              />
            </div>

            <div className={cn("flex items-center justify-between p-3 mc-border", t.progressBg)}>
              <div className="flex items-center gap-2">
                <Leaf className={cn("w-4 h-4", ecoMode ? "text-emerald-400" : t.textMuted)} />
                <span className={cn("font-pixel text-[10px]", t.text)}>MODO ECONÔMICO</span>
              </div>
              <button 
                onClick={() => setEcoMode(!ecoMode)}
                className={cn(
                  "w-12 h-6 mc-border relative transition-colors",
                  ecoMode ? "bg-emerald-500" : t.button
                )}
              >
                <div className={cn(
                  "absolute top-0.5 w-4 h-4 bg-white mc-border transition-transform",
                  ecoMode ? "left-6" : "left-1"
                )} />
              </button>
            </div>
          </div>
        </div>

        {/* Chart Section */}
        <div className={cn("mc-panel p-6 backdrop-blur-sm border-4", t.card, t.border)}>
          <div className="flex items-center justify-between mb-8">
            <h3 className={cn("font-pixel text-sm", t.text)}>CONSUMO (últimos 7 dias)</h3>
            <span className={cn("font-pixel text-[10px] px-3 py-1.5 mc-border", t.textMuted, t.progressBg)}>Média: {chartAverage} mana/dia</span>
          </div>
          
          <div className="h-48 flex items-end justify-between gap-2 sm:gap-4 px-2 sm:px-8">
            {chartData.map((data, i) => {
              const maxVal = Math.max(100, ...chartData.map(d => d.value));
              return (
              <div key={i} className="flex flex-col items-center gap-3 flex-1">
                <div className="w-full relative flex flex-col justify-end h-32 group">
                  {/* Tooltip */}
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-zinc-800 mc-border px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity z-10 pointer-events-none">
                    <span className="font-pixel text-[8px] text-white">{data.value} mana</span>
                  </div>
                  {/* Block Stack */}
                  <div 
                    className={cn("w-full mc-border transition-all duration-500", data.color)}
                    style={{ height: `${Math.max(2, (data.value / maxVal) * 100)}%` }}
                  >
                    {/* Inner block texture */}
                    <div className="absolute inset-0 opacity-20 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSIjZmZmIiBmaWxsLW9wYWNpdHk9IjAuMSIvPgo8cmVjdCB3aWR0aD0iMiIgaGVpZ2h0PSIyIiBmaWxsPSIjMDAwIiBmaWxsLW9wYWNpdHk9IjAuMSIvPgo8L3N2Zz4=')]" />
                  </div>
                </div>
                <span className="font-pixel text-[10px] text-zinc-400">{data.day}</span>
              </div>
            )})}
          </div>
        </div>

        {/* Daily Challenges */}
        <div className={cn("mc-panel p-6 backdrop-blur-sm border-4", t.card, t.border)}>
          <h3 className={cn("font-pixel text-sm mb-6 flex items-center gap-2", t.text)}>
            <Pickaxe className={cn("w-5 h-5", t.accent)} />
            DESAFIOS DIÁRIOS
          </h3>
          
          <div className="space-y-3">
            {challenges.map((challenge) => (
              <div 
                key={challenge.id} 
                className={cn(
                  "p-4 mc-border flex items-center gap-4 transition-colors",
                  challenge.completed ? t.challengeCompletedBg : t.progressBg
                )}
              >
                <div className={cn("w-10 h-10 mc-border flex items-center justify-center shrink-0", t.button)}>
                  {getIcon(challenge.icon)}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <h4 className={cn(
                      "font-pixel text-xs truncate",
                      challenge.completed ? t.challengeCompletedText : t.text
                    )}>
                      {challenge.title}
                    </h4>
                    <span className={cn("font-pixel text-[10px] shrink-0 ml-2", t.accent)}>
                      +{challenge.reward} mana
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <div className={cn("flex-1 h-2 mc-border relative overflow-hidden", t.progressBg)}>
                      <div 
                        className={cn(
                          "absolute inset-y-0 left-0 transition-all duration-500",
                          challenge.completed ? t.challengeProgressComplete : t.challengeProgressIncomplete
                        )}
                        style={{ width: `${(challenge.progress / challenge.total) * 100}%` }}
                      />
                    </div>
                    <span className={cn("font-pixel text-[8px] shrink-0", t.textMuted)}>
                      ({challenge.progress}/{challenge.total})
                    </span>
                  </div>
                </div>

                <div className="shrink-0 ml-2">
                  {challenge.completed && !challenge.claimed ? (
                    <button 
                      onClick={() => onClaimReward(challenge.id)}
                      className={cn("px-3 py-1.5 text-white font-pixel text-[8px] mc-border transition-colors animate-pulse", t.claimButton)}
                    >
                      RESGATAR
                    </button>
                  ) : challenge.claimed ? (
                    <CheckSquare className="w-6 h-6 text-emerald-500" />
                  ) : (
                    <Square className="w-6 h-6 text-zinc-600" />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid sm:grid-cols-2 gap-4 pt-4">
          <button 
            onClick={onBuyMana}
            className="py-4 mc-button-mana flex items-center justify-center gap-2 group"
          >
            <Zap className="w-5 h-5 group-hover:scale-110 transition-transform" />
            <span className="font-pixel text-xs">COMPRAR MANA</span>
          </button>
          <button 
            onClick={onManageSubscription}
            className="py-4 mc-button flex items-center justify-center gap-2 group text-zinc-300 hover:text-white"
          >
            <Package className="w-5 h-5 group-hover:scale-110 transition-transform" />
            <span className="font-pixel text-xs">GERENCIAR ASSINATURA</span>
          </button>
        </div>

      </div>
    </div>
  );
};
