import { BEGINNER } from './beginner.js';
import { INTERMEDIATE } from './intermediate.js';
import { ADVANCED } from './advanced.js';
import { EXPERT } from './expert.js';

export const MODULES = [
  { slug: 'beginner', title: 'Beginner: Foundations', level: 'beginner', order: 1, icon: 'sprout', description: 'What archery is, its history, disciplines, equipment, vocabulary and the safety rules every archer must live by.' },
  { slug: 'intermediate', title: 'Intermediate: The Shot Cycle', level: 'intermediate', order: 2, icon: 'target', description: 'Stance, grip, draw, anchor, aim, release and follow-through — then how to score what you shoot.' },
  { slug: 'advanced', title: 'Advanced: Competition Ready', level: 'advanced', order: 3, icon: 'medal', description: 'Competition and equipment regulations, match procedures, advanced scoring, tuning and performance analysis.' },
  { slug: 'expert', title: 'Expert: Elite Knowledge', level: 'expert', order: 4, icon: 'crown', description: 'Olympic formats, the rulebook in depth, the Indian competition system, judging, appeals and competition preparation.' },
] as const;

export const LESSONS = [...BEGINNER, ...INTERMEDIATE, ...ADVANCED, ...EXPERT];
