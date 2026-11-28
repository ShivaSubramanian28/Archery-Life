import type { Types } from 'mongoose';
import { LearningModule, Lesson, LessonProgress } from '../models/index.js';
import { XP } from '../lib/levels.js';
import { applyProgress, grantXp, type Ctx, type ProgressResult } from './progress.js';

/** All lessons in roadmap order (module order, then lesson order). Cached briefly. */
let cache: { at: number; modules: ModuleRow[]; lessons: LessonRow[] } | null = null;
type ModuleRow = { slug: string; title: string; level: string; order: number; description?: string | null; icon?: string | null };
type LessonRow = { slug: string; moduleSlug: string; order: number; title: string; summary?: string | null; category: string; minutes?: number | null; illustration?: string | null };

export async function roadmapOrder() {
  if (cache && Date.now() - cache.at < 60_000) return cache;
  const modules = (await LearningModule.find().sort({ order: 1 }).lean()) as ModuleRow[];
  const modOrder = new Map(modules.map((m) => [m.slug, m.order]));
  const lessons = (await Lesson.find({}, { sections: 0, keyPoints: 0, practicalExample: 0, terms: 0 }).lean()) as LessonRow[];
  lessons.sort((a, b) => (modOrder.get(a.moduleSlug)! - modOrder.get(b.moduleSlug)!) || a.order - b.order);
  cache = { at: Date.now(), modules, lessons };
  return cache;
}
export const invalidateRoadmapCache = () => { cache = null; };

/** Linear path: a lesson unlocks when the lesson before it (across modules) is completed. */
export async function isLessonUnlocked(userId: Types.ObjectId, slug: string) {
  const { lessons } = await roadmapOrder();
  const idx = lessons.findIndex((l) => l.slug === slug);
  if (idx < 0) return false;
  if (idx === 0) return true;
  const prev = lessons[idx - 1];
  return !!(await LessonProgress.exists({ userId, lessonSlug: prev.slug, status: 'completed' }));
}

export async function roadmapFor(userId: Types.ObjectId) {
  const { modules, lessons } = await roadmapOrder();
  const progress = await LessonProgress.find({ userId }).lean();
  const byLesson = new Map(progress.map((p) => [p.lessonSlug, p]));
  let prevDone = true;
  let nextUp: string | null = null;
  const lessonRows = lessons.map((l) => {
    const p = byLesson.get(l.slug);
    const completed = p?.status === 'completed';
    const unlocked = prevDone;
    if (unlocked && !completed && !nextUp) nextUp = l.slug;
    prevDone = completed;
    return {
      ...l,
      status: completed ? 'completed' : unlocked ? (p ? 'in_progress' : 'available') : 'locked',
      bestScorePct: p?.bestScorePct ?? 0,
    };
  });
  const mods = modules.map((m) => {
    const ls = lessonRows.filter((l) => l.moduleSlug === m.slug);
    const done = ls.filter((l) => l.status === 'completed').length;
    return { ...m, lessons: ls, completed: done, total: ls.length, isComplete: ls.length > 0 && done === ls.length };
  });
  const totalDone = lessonRows.filter((l) => l.status === 'completed').length;
  return { modules: mods, nextLesson: nextUp, completed: totalDone, total: lessonRows.length };
}

/** Award the one-time module bonus (and track-based achievements) after a lesson completes. */
export async function maybeCompleteModule(ctx: Ctx, lessonSlug: string): Promise<ProgressResult | null> {
  const { lessons } = await roadmapOrder();
  const lesson = lessons.find((l) => l.slug === lessonSlug);
  if (!lesson) return null;
  const extra: string[] = [];
  const safety = lessons.filter((l) => l.category === 'safety').map((l) => l.slug);
  if (safety.includes(lessonSlug)) {
    const doneSafety = await LessonProgress.countDocuments({ userId: ctx.userId, lessonSlug: { $in: safety }, status: 'completed' });
    if (doneSafety === safety.length) extra.push('safety-first');
  }
  const inModule = lessons.filter((l) => l.moduleSlug === lesson.moduleSlug).map((l) => l.slug);
  const done = await LessonProgress.countDocuments({ userId: ctx.userId, lessonSlug: { $in: inModule }, status: 'completed' });
  const moduleDone = done === inModule.length;
  if (!moduleDone && extra.length === 0) return null;
  // grant first: modulesCompleted increments only when the one-time bonus actually landed
  const amt = moduleDone ? await grantXp(ctx, { amount: XP.module, reason: 'Module completed', sourceKey: `module:${lesson.moduleSlug}` }) : 0;
  return applyProgress(ctx, {
    xp: amt,
    grants: amt ? [{ reason: 'Module completed', amount: amt }] : [],
    stats: amt ? { modulesCompleted: 1 } : {},
    achievements: extra,
  });
}
