import { z } from 'zod';

export const saveSpecShape = {
  project_id: z.string().min(1),
  commit_sha: z.string().min(1).nullable().optional(),
  anchored: z.boolean(),
  source_skill: z.string().min(1).nullable().optional(),
  title: z.string().min(1).max(300),
  decision: z.string().min(1),
  rationale: z.string().min(1),
  alternatives_rejected: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
  body_md: z.string().min(1),
};

export const saveSpecInputSchema = z.object(saveSpecShape).superRefine((val, ctx) => {
  if (val.anchored && !val.commit_sha) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['commit_sha'],
      message: 'commit_sha e obrigatorio quando anchored=true',
    });
  }
  if (!val.anchored && val.commit_sha) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['commit_sha'],
      message: 'commit_sha deve ser nulo quando anchored=false',
    });
  }
});

export type SaveSpecInput = z.infer<typeof saveSpecInputSchema>;

export const querySpecsShape = {
  project_id: z.string().min(1),
  text: z.string().min(1).optional(),
  tags: z.array(z.string()).optional(),
  since: z.string().datetime().optional(),
  limit: z.number().int().positive().max(100).default(20),
};

export const querySpecsInputSchema = z.object(querySpecsShape);
export type QuerySpecsInput = z.infer<typeof querySpecsInputSchema>;

export interface Spec {
  id: string;
  project_id: string;
  commit_sha: string | null;
  anchored: boolean;
  source_skill: string | null;
  title: string;
  decision: string;
  rationale: string;
  alternatives_rejected: string[];
  tags: string[];
  body_md: string;
  created_at: string;
}
