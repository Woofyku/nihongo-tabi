import type { IncomingMessage, ServerResponse } from 'node:http';
export interface Relay { handle(req: IncomingMessage, res: ServerResponse): boolean; size(): number; close(): void }
export function createRelay(rules?: Partial<Record<'countdown' | 'answer' | 'reveal' | 'beat' | 'alone' | 'idle' | 'rooms' | 'body' | 'questions' | 'misses', number>>): Relay;
export function isQuestion(q: unknown): boolean;
