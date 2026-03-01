import { DiaryEntry, MediaItem, Comment } from '../types';

const STORAGE_KEY = 'diary_entries';

// Helper to determine if we should use local storage
// Use LocalStorage in production (GitHub Pages) or if explicitly set
const useLocalStorage = import.meta.env.MODE === 'production' || import.meta.env.VITE_USE_LOCAL_STORAGE === 'true';

// Helper to get all entries from storage
const getLocalEntries = (): DiaryEntry[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error('Failed to parse local entries', e);
    return [];
  }
};

// Helper to save all entries to storage
const saveLocalEntries = (entries: DiaryEntry[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
};

export const diaryService = {
  // Get entries for a specific Month-Day (e.g. "03-01") across all years
  async getEntriesByDate(monthDay: string): Promise<DiaryEntry[]> {
    if (useLocalStorage) {
      const entries = getLocalEntries();
      // Filter entries that end with the given MM-DD
      return entries.filter(e => e.date.endsWith(monthDay)).sort((a, b) => b.date.localeCompare(a.date));
    }
    const response = await fetch(`/api/entries/by-date/${monthDay}`);
    if (!response.ok) throw new Error('Failed to fetch entries');
    const data = await response.json();
    return parseEntries(data);
  },

  async getAllEntries(query?: string, tag?: string): Promise<DiaryEntry[]> {
    if (useLocalStorage) {
      let entries = getLocalEntries();
      if (query) {
        const q = query.toLowerCase();
        entries = entries.filter(e => e.content.toLowerCase().includes(q));
      }
      if (tag) {
        entries = entries.filter(e => e.tags.includes(tag));
      }
      return entries.sort((a, b) => b.date.localeCompare(a.date));
    }
    const params = new URLSearchParams();
    if (query) params.append('q', query);
    if (tag) params.append('tag', tag);
    const url = `/api/entries?${params.toString()}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('Failed to fetch entries');
    const data = await response.json();
    return parseEntries(data);
  },

  async getRandomEntry(): Promise<DiaryEntry | null> {
    if (useLocalStorage) {
      const entries = getLocalEntries();
      if (entries.length === 0) return null;
      const randomIndex = Math.floor(Math.random() * entries.length);
      return entries[randomIndex];
    }
    const response = await fetch('/api/entries/random');
    if (!response.ok) return null;
    const data = await response.json();
    return parseEntry(data);
  },

  async getGalleryMedia(): Promise<(MediaItem & { date: string })[]> {
    if (useLocalStorage) {
      const entries = getLocalEntries();
      return entries.flatMap(entry => 
        entry.media.map(m => ({ ...m, date: entry.date }))
      );
    }
    const response = await fetch('/api/media');
    if (!response.ok) throw new Error('Failed to fetch media');
    return response.json();
  },

  async saveEntry(entry: Omit<DiaryEntry, 'id'>): Promise<void> {
    if (useLocalStorage) {
      const entries = getLocalEntries();
      const existingIndex = entries.findIndex(e => e.date === entry.date);
      
      if (existingIndex >= 0) {
        entries[existingIndex] = { ...entries[existingIndex], ...entry };
      } else {
        entries.push(entry as DiaryEntry);
      }
      saveLocalEntries(entries);
      return;
    }
    
    const response = await fetch('/api/entries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
    });
    if (!response.ok) throw new Error('Failed to save entry');
  },

  async uploadFiles(files: FileList): Promise<MediaItem[]> {
    if (useLocalStorage) {
      const uploadedMedia: MediaItem[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        // Check size limit (e.g., 2MB)
        if (file.size > 2 * 1024 * 1024) {
          console.warn(`File ${file.name} is too large for local storage (limit 2MB)`);
          continue;
        }
        
        try {
          const base64 = await fileToBase64(file);
          uploadedMedia.push({
            type: file.type.startsWith('video') ? 'video' : 'image',
            url: base64
          });
        } catch (e) {
          console.error(`Failed to process file ${file.name}`, e);
        }
      }
      return uploadedMedia;
    }

    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
      formData.append('files', files[i]);
    }
    
    const response = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
    });
    if (!response.ok) throw new Error('Upload failed');
    const data = await response.json();
    return data.files;
  },

  async exportData(): Promise<void> {
    if (useLocalStorage) {
      const entries = getLocalEntries();
      const dataStr = JSON.stringify(entries, null, 2);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'howtimeflow_export.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      return;
    }
    window.open('/api/export', '_blank');
  }
};

// Helper to convert file to base64
const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

// Helper to parse JSON fields from API response
const parseEntry = (e: any): DiaryEntry => ({
  ...e,
  tags: typeof e.tags === 'string' ? JSON.parse(e.tags || '[]') : (e.tags || []),
  media: typeof e.media === 'string' ? JSON.parse(e.media || '[]') : (e.media || []),
  comments: typeof e.comments === 'string' ? JSON.parse(e.comments || '[]') : (e.comments || [])
});

const parseEntries = (data: any[]): DiaryEntry[] => {
  return data.map(parseEntry);
};
