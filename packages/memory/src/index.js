import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createId } from '../../shared/src/index.js';

export const memoryCategories = ['preference', 'personal_fact', 'project', 'goal', 'important_event', 'habit', 'instruction'];
export const memorySources = ['user', 'assistant', 'imported', 'system'];
export const memoryImportanceValues = [1, 2, 3, 5];

export class MemoryStore {
  constructor(databasePath = './data/origin.sqlite') {
    mkdirSync(dirname(databasePath), { recursive: true });
    this.database = new DatabaseSync(databasePath);
    this.initialize();
  }

  initialize() {
    this.database.exec(`
      CREATE TABLE IF NOT EXISTS memories (
        id TEXT PRIMARY KEY,
        category TEXT NOT NULL,
        content TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        source TEXT NOT NULL,
        importance INTEGER NOT NULL,
        enabled INTEGER NOT NULL DEFAULT 1
      );
      CREATE INDEX IF NOT EXISTS idx_memories_category ON memories(category);
      CREATE INDEX IF NOT EXISTS idx_memories_enabled ON memories(enabled);
    `);
  }

  createMemory(input) {
    const memory = validateMemoryInput(input, { partial: false });
    const now = new Date().toISOString();
    const record = { id: createId('memory'), created_at: now, updated_at: now, enabled: true, ...memory };

    this.database.prepare(`
      INSERT INTO memories (id, category, content, created_at, updated_at, source, importance, enabled)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(record.id, record.category, record.content, record.created_at, record.updated_at, record.source, record.importance, record.enabled ? 1 : 0);

    return record;
  }

  listMemories(filters = {}) {
    if (filters.category && !memoryCategories.includes(filters.category)) throw new Error('Invalid memory category.');

    const where = [];
    const params = [];
    if (filters.category) {
      where.push('category = ?');
      params.push(filters.category);
    }
    if (filters.enabledOnly) {
      where.push('enabled = 1');
    }
    if (filters.query) {
      where.push('LOWER(content) LIKE ?');
      params.push(`%${filters.query.toLowerCase()}%`);
    }

    const sql = `SELECT * FROM memories ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY importance DESC, updated_at DESC`;
    return this.database.prepare(sql).all(...params).map(toMemoryRecord);
  }

  getMemory(id) {
    const row = this.database.prepare('SELECT * FROM memories WHERE id = ?').get(id);
    return row ? toMemoryRecord(row) : null;
  }

  updateMemory(id, patch) {
    const existing = this.getMemory(id);
    if (!existing) return null;

    const memory = validateMemoryInput({ ...existing, ...patch }, { partial: false });
    const updatedAt = new Date().toISOString();

    this.database.prepare(`
      UPDATE memories
      SET category = ?, content = ?, updated_at = ?, source = ?, importance = ?, enabled = ?
      WHERE id = ?
    `).run(memory.category, memory.content, updatedAt, memory.source, memory.importance, memory.enabled ? 1 : 0, id);

    return this.getMemory(id);
  }

  deleteMemory(id) {
    const result = this.database.prepare('DELETE FROM memories WHERE id = ?').run(id);
    return result.changes > 0;
  }

  clearAllMemories() {
    const result = this.database.prepare('DELETE FROM memories').run();
    return result.changes;
  }

  getRelevantMemories(message, limit = 5) {
    const words = message.toLowerCase().split(/\W+/).filter((word) => word.length >= 3);
    const all = this.listMemories({ enabledOnly: true });

    return all
      .map((memory) => ({ memory, score: relevanceScore(memory, words) }))
      .filter((item) => item.score > 0 || words.length === 0)
      .sort((a, b) => b.score - a.score || b.memory.importance - a.memory.importance)
      .slice(0, limit)
      .map((item) => item.memory);
  }

  close() {
    this.database.close();
  }
}

export function validateMemoryInput(input, options = { partial: false }) {
  const category = input.category;
  const content = typeof input.content === 'string' ? input.content.trim() : input.content;
  const source = input.source || 'user';
  const importance = Number(input.importance ?? 2);
  const enabled = input.enabled ?? true;

  if (!memoryCategories.includes(category)) throw new Error('Invalid memory category.');
  if (typeof content !== 'string' || content.length < 1 || content.length > 2000) throw new Error('Memory content must be between 1 and 2000 characters.');
  if (!memorySources.includes(source)) throw new Error('Invalid memory source.');
  if (!memoryImportanceValues.includes(importance)) throw new Error('Memory importance must be 1, 2, 3, or 5.');
  if (typeof enabled !== 'boolean') throw new Error('Memory enabled must be true or false.');

  return { category, content, source, importance, enabled };
}

function toMemoryRecord(row) {
  return { ...row, enabled: Boolean(row.enabled) };
}

function relevanceScore(memory, words) {
  const haystack = `${memory.category} ${memory.content}`.toLowerCase();
  return words.reduce((score, word) => score + (haystack.includes(word) ? 1 : 0), 0);
}
