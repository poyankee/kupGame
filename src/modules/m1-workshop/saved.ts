/** İsim verilerek kaydedilen yapılar (yalnızca bu cihazda, localStorage). */
import type { Structure } from '../../core/voxel';
import { decodeStructure, encodeStructure } from '../../core/share';

export interface SavedItem { name: string; date: number; code: string }
const KEY = 'kup.saved.v1';

export function listSaved(): SavedItem[] {
  try {
    const arr = JSON.parse(localStorage.getItem(KEY) || '[]') as SavedItem[];
    return Array.isArray(arr) ? arr.sort((a, b) => b.date - a.date) : [];
  } catch {
    return [];
  }
}

export function saveStructure(name: string, s: Structure): void {
  const list = listSaved().filter((i) => i.name !== name);
  list.unshift({ name, date: Date.now(), code: encodeStructure(s) });
  localStorage.setItem(KEY, JSON.stringify(list.slice(0, 50)));
}

export function deleteSaved(name: string): void {
  localStorage.setItem(KEY, JSON.stringify(listSaved().filter((i) => i.name !== name)));
}

export function loadSaved(item: SavedItem): Structure | null {
  return decodeStructure(item.code);
}
