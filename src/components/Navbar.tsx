import React, { useState } from 'react';
import {
  MapPin,
  ChevronDown,
  Bell,
  Plus,
  Flame,
  ShoppingBag,
  Sparkles,
  Compass,
  LogIn,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { CampusOption } from '../types';
import { useAuth } from '../hooks/useAuth';

interface NavbarProps {
  currentView: 'feed' | 'live' | 'deal' | 'checkout' | 'success' | 'my-cravings' | 'orders';
  onNavigate: (view: 'feed' | 'live' | 'deal' | 'checkout' | 'success' | 'my-cravings' | 'orders') => void;
  selectedCampus: CampusOption;
  selectedZone: string;
  onOpenCampusModal: () => void;
  onOpenCreateCraving: () => void;
  onOpenAuthModal?: () => void;
  onOpenOnboardingModal?: () => void;
  joinedCount: number;
  ordersCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onNavigate,
  selectedCampus,
  selectedZone,
  onOpenCampusModal,
  onOpenCreateCraving,
  onOpenAuthModal,
  onOpenOnboardingModal,
  joinedCount,
  ordersCount,
}) => {
  const { user, profile, loading, signOut, isConfigured } = useAuth();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const notifications = [
    { id: 1, title: 'Burger Barn Pool 80% Full', desc: 'Just 2 more students needed in the 10-min Crave Window!', time: '3m ago' },
    { id: 2, title: 'Biryani Blues Deal Unlocked', desc: 'Illustrative offer unlocked and individual ordering is open.', time: '14m ago' },
    { id: 3, title: 'Momo Junction Closing Soon', desc: 'Window closes in 4 minutes for current dispatch.', time: '20m ago' },
  ];

  const isFeedActive = currentView === 'feed';
  const isCravingsActive = currentView === 'my-cravings' || currentView === 'live' || currentView === 'deal';
  const isOrdersActive = currentView === 'orders' || currentView === 'checkout' || currentView === 'success';

  return (
    <header className="sticky top-0 z-40 bg-cream-50/90 backdrop-blur-xl border-b border-stone-200/70">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-[68px] sm:h-[72px] flex items-center justify-between gap-2 sm:gap-4">

        {/* Left: Brand & Compact Campus Pill */}
        <div className="flex items-center gap-2 sm:gap-3.5 min-w-0 flex-1 md:flex-initial">
          <button
            type="button"
            onClick={() => onNavigate('feed')}
            className="flex items-center gap-2 sm:gap-2.5 text-left group focus:outline-none flex-shrink-0"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-brand-500 to-brand-600 text-white font-display font-extrabold text-base sm:text-lg flex items-center justify-center shadow-sm shadow-brand-500/25 group-hover:scale-105 transition-transform">
              C
            </div>
            <span className="font-display font-extrabold text-base sm:text-lg tracking-tight text-charcoal-900">
              campus<span className="text-brand-500">crave</span>
            </span>
          </button>

          <div className="hidden sm:block h-5 w-px bg-stone-200/90 flex-shrink-0" />

          <button
            type="button"
            onClick={onOpenCampusModal}
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-white hover:bg-stone-50 border border-stone-200/80 hover:border-brand-300 text-[11px] sm:text-xs font-semibold text-charcoal-800 transition-all shadow-2xs min-w-0 max-w-[115px] sm:max-w-[200px]"
            title={`${selectedCampus.name} · ${selectedZone}`}
          >
            <MapPin className="w-3.5 h-3.5 text-brand-500 flex-shrink-0" />
            <span className="truncate">{selectedCampus.name.split(',')[0]}</span>
            <ChevronDown className="w-3.5 h-3.5 text-stone-400 flex-shrink-0" />
          </button>
        </div>

        {/* Center: Clean Segmented Navigation */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center p-1 rounded-full bg-stone-100/90 border border-stone-200/70"
        >
          <button
            type="button"
            onClick={() => onNavigate('feed')}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
              isFeedActive
                ? 'bg-white text-charcoal-900 shadow-xs font-bold'
                : 'text-charcoal-600 hover:text-charcoal-900'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Live Feed</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('my-cravings')}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
              isCravingsActive
                ? 'bg-white text-charcoal-900 shadow-xs font-bold'
                : 'text-charcoal-600 hover:text-charcoal-900'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>My Cravings</span>
            {joinedCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-brand-500 text-white text-[10px] font-bold leading-none">
                {joinedCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('orders')}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
              isOrdersActive
                ? 'bg-white text-charcoal-900 shadow-xs font-bold'
                : 'text-charcoal-600 hover:text-charcoal-900'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Orders</span>
            {ordersCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-stone-200 text-charcoal-800 text-[10px] font-bold leading-none">
                {ordersCount}
              </span>
            )}
          </button>
        </nav>

        {/* Right: Sleek Action Cluster */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 flex-shrink-0">
          <button
            type="button"
            onClick={onOpenCreateCraving}
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-charcoal-900 hover:bg-brand-500 text-white font-bold text-xs transition-colors shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Start Craving</span>
          </button>

          {/* Notifications */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative w-9 h-9 rounded-full border border-stone-200/80 bg-white hover:bg-stone-50 text-charcoal-600 hover:text-charcoal-900 flex items-center justify-center transition-colors"
              aria-label="Campus Crave Activity"
            >
              <Bell className="w-4 h-4" />
              <span className="w-2 h-2 rounded-full bg-brand-500 absolute top-2 right-2 ring-2 ring-white" />
            </button>

            {showNotifications && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)} />
                <div className="absolute right-0 mt-2.5 w-80 bg-white rounded-2xl shadow-xl border border-stone-200/90 p-4 z-50 animate-slide-up">
                  <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-brand-500" />
                      <span className="font-display font-bold text-sm text-charcoal-900">Pool Activity</span>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                      Demo Feed
                    </span>
                  </div>
                  <div className="divide-y divide-stone-100 max-h-64 overflow-y-auto mt-1">
                    {notifications.map((n) => (
                      <div key={n.id} className="py-2.5 px-1 rounded-lg">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-bold text-charcoal-800">{n.title}</span>
                          <span className="text-[10px] text-stone-400 whitespace-nowrap">{n.time}</span>
                        </div>
                        <p className="text-[11px] text-charcoal-500 mt-0.5 leading-snug">{n.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Unified Account / Auth Control */}
          <div className="relative">
            {loading ? (
              <div className="w-20 h-9 rounded-full bg-stone-100 animate-pulse" aria-label="Loading session" />
            ) : user ? (
              <div>
                <button
                  type="button"
                  onClick={() => setShowProfileMenu(!showProfileMenu)}
                  className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full bg-white border border-stone-200/80 hover:border-brand-300 transition-all"
                >
                  <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-brand-500 to-amber-400 text-white flex items-center justify-center font-display font-extrabold text-[11px]">
                    {profile?.initials || (profile?.display_name || user.email || 'ST').substring(0, 2).toUpperCase()}
                  </div>
                  <span className="hidden lg:inline text-xs font-bold text-charcoal-800 max-w-[100px] truncate">
                    {profile?.display_name || user.email?.split('@')[0] || 'Student'}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-stone-400" />
                </button>

                {showProfileMenu && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowProfileMenu(false)} />
                    <div className="absolute right-0 mt-2.5 w-64 bg-white rounded-2xl shadow-xl border border-stone-200 p-3 z-50 animate-slide-up">
                      <div className="px-3 py-2 border-b border-stone-100">
                        <div className="text-xs font-bold text-charcoal-900 truncate">
                          {profile?.display_name || 'Authenticated Student'}
                        </div>
                        <div className="text-[11px] text-charcoal-500 truncate">{user.email}</div>
                        <div className="mt-1 flex items-center gap-1 text-[10px] text-emerald-600 font-semibold">
                          <ShieldCheck className="w-3 h-3" />
                          <span>Supabase Connected</span>
                        </div>
                      </div>

                      <div className="py-1">
                        <button
                          type="button"
                          onClick={() => {
                            setShowProfileMenu(false);
                            onOpenCampusModal();
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-charcoal-700 hover:bg-stone-50 rounded-lg transition-colors text-left"
                        >
                          <MapPin className="w-4 h-4 text-brand-500" />
                          <span>Switch Campus</span>
                        </button>

                        {onOpenOnboardingModal && (
                          <button
                            type="button"
                            onClick={() => {
                              setShowProfileMenu(false);
                              onOpenOnboardingModal();
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-charcoal-700 hover:bg-stone-50 rounded-lg transition-colors text-left"
                          >
                            <Sparkles className="w-4 h-4 text-amber-500" />
                            <span>Campus Onboarding</span>
                          </button>
                        )}
                      </div>

                      <div className="pt-1 border-t border-stone-100">
                        <button
                          type="button"
                          onClick={async () => {
                            setShowProfileMenu(false);
                            await signOut();
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-lg transition-colors text-left"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuthModal}
                className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-full bg-white hover:bg-brand-50 border border-stone-200/90 hover:border-brand-300 text-charcoal-800 hover:text-brand-700 text-xs font-bold transition-all shadow-2xs whitespace-nowrap"
                title={isConfigured ? 'Sign in to your student account' : 'Demo Mode — Click to preview Sign In'}
              >
                <LogIn className="w-3.5 h-3.5 text-brand-500 flex-shrink-0" />
                <span>
                  {isConfigured ? (
                    'Sign In'
                  ) : (
                    <>
                      <span className="hidden sm:inline">Demo · </span>Sign In
                    </>
                  )}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
