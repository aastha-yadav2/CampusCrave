import React from 'react';
import { ArrowRight, Plus, Users, Clock, Zap } from 'lucide-react';
import { FOOD_IMAGES } from '../data/mockCravings';

interface HeroProps {
  onExploreClick: () => void;
  onStartCravingClick: () => void;
  stats: {
    activeCravings: number;
    studentsParticipating: number;
    dealsUnlocked: number;
  };
  campusName: string;
}

export const Hero: React.FC<HeroProps> = ({
  onExploreClick,
  onStartCravingClick,
  stats,
  campusName,
}) => {
  return (
    <section className="relative overflow-hidden rounded-[32px] bg-white border border-stone-200/80 shadow-card p-7 sm:p-10 lg:p-14 mb-10">
      {/* Subtle architectural dot-grid & warm ambient glow */}
      <div
        className="absolute inset-0 opacity-45 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(#E5DDD3 1px, transparent 1px)',
          backgroundSize: '22px 22px',
        }}
      />
      <div className="absolute -top-24 -right-24 w-[420px] h-[420px] rounded-full bg-gradient-to-br from-brand-200/35 to-amber-100/20 blur-3xl pointer-events-none" />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left Editorial Column */}
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cream-100 border border-brand-200/80 text-xs font-bold text-charcoal-800">
            <span className="w-2 h-2 rounded-full bg-brand-500 animate-pulse" />
            <span>10-min Crave Window</span>
            <span className="text-stone-300">·</span>
            <span className="text-brand-600">{campusName.split(',')[0]}</span>
          </div>

          <h1 className="font-display font-extrabold text-3xl sm:text-5xl text-charcoal-900 tracking-tight leading-[1.08]">
            Good food hits different when you{' '}
            <span className="text-brand-500">crave it together.</span>
          </h1>

          <p className="text-sm sm:text-base text-charcoal-600 leading-relaxed max-w-xl">
            Join a 10-minute Crave Window on your campus to unlock illustrative group offers like free delivery—then choose and pay for your own meal individually.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onExploreClick}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-brand-500 hover:bg-brand-600 text-white font-bold text-sm shadow-lg shadow-brand-500/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <span>Explore Live Pools</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onStartCravingClick}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-cream-100 hover:bg-cream-200 text-charcoal-900 font-bold text-sm border border-stone-200/90 transition-all"
            >
              <Plus className="w-4 h-4 text-brand-500" />
              <span>Start a Craving</span>
            </button>
          </div>

          {/* Minimal Inline Metrics Strip */}
          <div className="pt-5 border-t border-stone-200/70 flex flex-wrap items-center gap-6 sm:gap-10">
            <div>
              <div className="font-display font-extrabold text-2xl text-charcoal-900">{stats.activeCravings}</div>
              <div className="text-[11px] font-medium text-charcoal-500">Active Pools</div>
            </div>
            <div className="h-8 w-px bg-stone-200/80" />
            <div>
              <div className="font-display font-extrabold text-2xl text-brand-600">{stats.studentsParticipating}</div>
              <div className="text-[11px] font-medium text-charcoal-500">Demo Participants</div>
            </div>
            <div className="h-8 w-px bg-stone-200/80" />
            <div>
              <div className="font-display font-extrabold text-2xl text-emerald-600">{stats.dealsUnlocked}</div>
              <div className="text-[11px] font-medium text-charcoal-500">Unlocked</div>
            </div>
            <span className="ml-auto text-[10px] font-semibold uppercase tracking-wider text-stone-400">
              Demo Simulation
            </span>
          </div>
        </div>

        {/* Right Showcase Visual */}
        <div className="lg:col-span-5">
          <div className="relative w-full aspect-[4/3] sm:aspect-[5/4] lg:aspect-square rounded-[28px] overflow-hidden shadow-2xl border border-stone-200/80 bg-stone-100">
            <img
              src={FOOD_IMAGES.burger}
              alt="Campus Crave Smash Burger"
              className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/80 via-charcoal-950/15 to-transparent" />

            {/* Single clean floating window card */}
            <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-md rounded-2xl p-4 shadow-xl border border-white/60 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-brand-600">
                  <Zap className="w-3.5 h-3.5 fill-brand-500" />
                  <span>Illustrative Demo Pool</span>
                </div>
                <div className="font-display font-extrabold text-sm text-charcoal-900 truncate mt-0.5">
                  Burger Barn · Free Delivery + 10% OFF
                </div>
                <div className="flex items-center gap-3 text-[11px] text-charcoal-500 mt-1">
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3 h-3 text-brand-500" />
                    8/10 joined
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 text-amber-500" />
                    10-min window
                  </span>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-extrabold flex-shrink-0">
                No Shared Cart
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
