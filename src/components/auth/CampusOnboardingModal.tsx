import React, { useState, useEffect } from 'react';
import { MapPin, Building2, Check, ArrowRight, Sparkles, AlertCircle } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { CAMPUSES } from '../../data/campuses';

interface CampusItem {
  id: string;
  name: string;
  city: string;
  zones: string[];
}

interface CampusOnboardingModalProps {
  isOpen: boolean;
  onCompleted?: (campusId: string, zone: string) => void;
}

export const CampusOnboardingModal: React.FC<CampusOnboardingModalProps> = ({
  isOpen,
  onCompleted,
}) => {
  const { user, profile, updateCampus } = useAuth();
  const [campuses, setCampuses] = useState<CampusItem[]>([]);
  const [selectedCampusId, setSelectedCampusId] = useState<string>('');
  const [selectedZone, setSelectedZone] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    async function loadCampuses() {
      setLoading(true);
      setErrorMessage(null);

      // Attempt to load active campuses from Supabase database
      if (supabase && isSupabaseConfigured()) {
        try {
          const { data, error } = await supabase
            .from('campuses')
            .select('id, name, city, zones, is_active')
            .eq('is_active', true)
            .order('name', { ascending: true });

          if (!error && data && data.length > 0 && isMounted) {
            setCampuses(
              data.map((c) => ({
                id: c.id,
                name: c.name,
                city: c.city,
                zones: Array.isArray(c.zones) && c.zones.length > 0 ? c.zones : ['Main Campus Quad'],
              }))
            );
            setSelectedCampusId(data[0].id);
            setSelectedZone(data[0].zones?.[0] || 'Main Campus Quad');
            setLoading(false);
            return;
          }
        } catch (err) {
          console.warn('Could not query active campuses from Supabase, falling back to local dataset:', err);
        }
      }

      // Graceful fallback to local mock campuses
      if (isMounted) {
        setCampuses(
          CAMPUSES.map((c) => ({
            id: c.id,
            name: c.name,
            city: c.city,
            zones: c.zones,
          }))
        );
        setSelectedCampusId(CAMPUSES[0].id);
        setSelectedZone(CAMPUSES[0].zones[0]);
        setLoading(false);
      }
    }

    loadCampuses();

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const currentCampus = campuses.find((c) => c.id === selectedCampusId) || campuses[0];

  const handleSelectCampus = (campus: CampusItem) => {
    setSelectedCampusId(campus.id);
    setSelectedZone(campus.zones[0] || 'Main Campus');
  };

  const handleConfirm = async () => {
    if (!selectedCampusId) {
      setErrorMessage('Please select your campus to proceed.');
      return;
    }

    setSaving(true);
    setErrorMessage(null);

    try {
      const res = await updateCampus(selectedCampusId, selectedZone);
      if (!res.success) {
        setErrorMessage(res.error || 'Failed to save campus association.');
      } else {
        onCompleted?.(selectedCampusId, selectedZone);
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to complete campus onboarding.');
    } finally {
      setSaving(false);
    }
  };

  const displayName = profile?.display_name || user?.user_metadata?.full_name || 'Student';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal-900/70 backdrop-blur-md animate-fade-in">
      <div
        className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-stone-200 overflow-hidden animate-slide-up flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 bg-gradient-to-b from-cream-100 to-white border-b border-stone-100">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-brand-100 text-brand-700 border border-brand-200">
              Welcome Onboarding
            </span>
            <span className="text-xs text-charcoal-400">Step 1 of 1</span>
          </div>

          <h2 className="font-display font-extrabold text-xl text-charcoal-900">
            Welcome to Campus Crave, {displayName}!
          </h2>
          <p className="text-xs text-charcoal-500 mt-1">
            Choose your campus and primary delivery zone to connect with active craving pools around you.
          </p>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
              <span className="leading-snug">{errorMessage}</span>
            </div>
          )}

          {loading ? (
            <div className="py-12 text-center space-y-2">
              <div className="w-8 h-8 mx-auto border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-charcoal-500">Loading active campuses...</p>
            </div>
          ) : (
            <>
              {/* Campuses List */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-600 mb-2.5">
                  Select Your Campus
                </label>
                <div className="space-y-2">
                  {campuses.map((campus) => {
                    const isSelected = campus.id === selectedCampusId;
                    return (
                      <button
                        key={campus.id}
                        type="button"
                        onClick={() => handleSelectCampus(campus)}
                        className={`w-full flex items-center justify-between p-3.5 rounded-2xl border text-left transition-all ${
                          isSelected
                            ? 'border-brand-500 bg-brand-50/60 ring-2 ring-brand-500/20'
                            : 'border-stone-200 hover:border-stone-300 hover:bg-stone-50/60'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                              isSelected ? 'bg-brand-500 text-white' : 'bg-stone-100 text-charcoal-500'
                            }`}
                          >
                            <Building2 className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-bold text-xs sm:text-sm text-charcoal-900">{campus.name}</div>
                            <div className="text-[11px] text-charcoal-500">{campus.city}</div>
                          </div>
                        </div>

                        {isSelected && (
                          <div className="w-6 h-6 rounded-full bg-brand-500 text-white flex items-center justify-center text-xs shadow-xs">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Delivery Zone Selection */}
              {currentCampus && currentCampus.zones && currentCampus.zones.length > 0 && (
                <div className="pt-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-600 mb-2">
                    Primary Delivery Zone / Hostel
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {currentCampus.zones.map((zone) => {
                      const isSelected = selectedZone === zone;
                      return (
                        <button
                          key={zone}
                          type="button"
                          onClick={() => setSelectedZone(zone)}
                          className={`flex items-center gap-2 p-2.5 rounded-xl border text-left text-xs font-semibold transition-all ${
                            isSelected
                              ? 'border-brand-500 bg-brand-50 text-brand-700'
                              : 'border-stone-200 text-charcoal-700 hover:bg-stone-50'
                          }`}
                        >
                          <MapPin className={`w-3.5 h-3.5 ${isSelected ? 'text-brand-500' : 'text-stone-400'}`} />
                          <span className="truncate">{zone}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 bg-stone-50 border-t border-stone-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-xs text-charcoal-500">
            <Sparkles className="w-4 h-4 text-brand-500" />
            <span>You can switch campus anytime later</span>
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={loading || saving || !selectedCampusId}
            className="py-2.5 px-5 rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white font-bold text-xs shadow-md shadow-brand-500/25 transition-all flex items-center gap-2 flex-shrink-0"
          >
            {saving ? (
              <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <span>Enter Campus Hub</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
