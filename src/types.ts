export type Mood = 'happy' | 'neutral' | 'sad' | 'sunny' | 'cloudy' | 'rainy' | null;

export interface MediaItem {
  type: 'image' | 'video';
  url: string;
}

export interface Comment {
  text: string;
  date: string; // ISO string
}

export interface DiaryEntry {
  id?: number;
  date: string; // YYYY-MM-DD
  content: string;
  mood: Mood;
  tags: string[];
  media: MediaItem[];
  comments: Comment[];
}
