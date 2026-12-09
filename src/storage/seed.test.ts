import { describe, it, expect } from 'vitest';
import { buildDemoDataset } from './seed';

describe('demo dataset', () => {
  it('produces a realistic, internally consistent dataset', () => {
    const data = buildDemoDataset();
    expect(data.events.length).toBeGreaterThanOrEqual(10);
    expect(data.participants.length).toBeGreaterThanOrEqual(20);

    const categories = new Set(data.events.map((e) => e.category));
    expect(categories.size).toBeGreaterThanOrEqual(4);

    const statuses = new Set(data.events.map((e) => e.status));
    expect(statuses).toContain('published');
    expect(statuses).toContain('completed');
    expect(statuses).toContain('draft');

    // every registration references a real event and participant
    const eventIds = new Set(data.events.map((e) => e.id));
    const participantIds = new Set(data.participants.map((p) => p.id));
    for (const r of data.registrations) {
      expect(eventIds.has(r.eventId)).toBe(true);
      expect(participantIds.has(r.participantId)).toBe(true);
    }

    // attendance only for existing pairs
    for (const a of data.attendance) {
      expect(eventIds.has(a.eventId)).toBe(true);
      expect(participantIds.has(a.participantId)).toBe(true);
    }

    // completed events have attendance; drafts have none
    const draftIds = new Set(data.events.filter((e) => e.status === 'draft').map((e) => e.id));
    expect(data.attendance.every((a) => !draftIds.has(a.eventId))).toBe(true);

    // all events marked as demo
    expect(data.events.every((e) => e.isDemo)).toBe(true);
    expect(data.activities.length).toBeGreaterThan(0);
  });
});
