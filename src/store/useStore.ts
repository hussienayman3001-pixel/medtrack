import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { d1 } from '../lib/d1';

type Progress = {
  lecture_id: string; completed: boolean;
  difficult: boolean; needs_review: boolean; reviewed: boolean;
};

type Store = {
  user: any;
  profile: any;
  progress: Record<string, Progress>;
  setUser: (u: any) => void;
  loadProfile: (id: string) => Promise<void>;
  loadProgress: () => Promise<void>;
  toggleProgress: (lectureId: string, field: keyof Progress) => Promise<void>;
  addPoints: (points: number, reason: string, referenceId: string) => Promise<void>;
  signOut: () => Promise<void>;
};

export const useStore = create<Store>((set, get) => ({
  user: null,
  profile: null,
  progress: {},

  setUser: (u) => set({ user: u }),

  loadProfile: async (id) => {
    const { data } = await supabase.from('profiles').select('*').eq('id', id).single();
    set({ profile: data });
  },

  loadProgress: async () => {
    const uid = get().user?.id;
    if (!uid) return;
    const { data } = await supabase.from('lecture_progress').select('*').eq('user_id', uid);
    const map: Record<string, Progress> = {};
    (data || []).forEach((row: any) => {
      map[row.lecture_id] = {
        lecture_id: row.lecture_id,
        completed: row.completed,
        difficult: row.difficult,
        needs_review: row.needs_review,
        reviewed: row.reviewed,
      };
    });
    set({ progress: map });
  },

  toggleProgress: async (lectureId, field) => {
    const uid = get().user?.id;
    if (!uid) return;
    const cur = get().progress[lectureId] || {
      lecture_id: lectureId, completed: false, difficult: false,
      needs_review: false, reviewed: false,
    };
    const next = { ...cur, [field]: !(cur as any)[field] };
    set({ progress: { ...get().progress, [lectureId]: next } });

    try {
      const { data } = await supabase.from('lecture_progress').select('id')
        .eq('user_id', uid).eq('lecture_id', lectureId).maybeSingle();
      if (data) {
        await supabase.from('lecture_progress').update({
          completed: next.completed, difficult: next.difficult,
          needs_review: next.needs_review, reviewed: next.reviewed,
          updated_at: new Date().toISOString(),
        }).eq('id', data.id);
      } else {
        await supabase.from('lecture_progress').insert({
          user_id: uid, lecture_id: lectureId,
          completed: next.completed, difficult: next.difficult,
          needs_review: next.needs_review, reviewed: next.reviewed,
        });
      }
    } catch (e) { console.warn('Supabase sync failed', e); }

    try {
      await d1.saveProgress(uid, { module_code: lectureId.split('-')[0], ...next });
    } catch (e) {}
  },

  addPoints: async (points, reason, referenceId) => {
    const uid = get().user?.id;
    if (!uid) return;
    try {
      await supabase.from('points_ledger').insert({
        user_id: uid, points, reason, reference_id: referenceId,
      });
    } catch (e) {}
  },

  signOut: async () => {
    await supabase.auth.signOut();
    set({ user: null, profile: null, progress: {} });
  },
}));