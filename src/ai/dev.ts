import { config } from 'dotenv';
config();

import '@/ai/flows/summarize-content.ts';
import '@/ai/flows/class-progress-flow.ts';
import '@/ai/flows/competency-feedback-flow.ts';
import '@/ai/flows/generate-curriculum-flow.ts';
import '@/ai/flows/get-holidays-flow.ts';
import '@/ai/flows/generate-programming-activity-flow.ts';
import '@/ai/flows/generate-questions-flow.ts';
