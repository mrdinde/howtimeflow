import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calendar, 
  ChevronLeft, 
  ChevronRight, 
  Save, 
  Smile, 
  Meh, 
  Frown, 
  Sun, 
  Cloud, 
  CloudRain,
  History,
  PenLine,
  CheckCircle2,
  Search,
  List,
  Plus,
  X,
  Image as ImageIcon,
  Video as VideoIcon,
  Tag as TagIcon,
  Loader2,
  Download,
  Grid,
  Shuffle,
  Image as GalleryIcon,
  MessageSquare,
  Send,
  BarChart3,
  Type,
  FileText,
  Hash
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip
} from 'recharts';
import { Mood, MediaItem, Comment, DiaryEntry } from './types';
import { diaryService } from './services/diaryService';

const MOODS = [
  { id: 'happy', icon: Smile, color: 'text-emerald-500', label: '开心' },
  { id: 'neutral', icon: Meh, color: 'text-amber-500', label: '一般' },
  { id: 'sad', icon: Frown, color: 'text-slate-500', label: '难过' },
  { id: 'sunny', icon: Sun, color: 'text-orange-400', label: '晴朗' },
  { id: 'cloudy', icon: Cloud, color: 'text-blue-400', label: '多云' },
  { id: 'rainy', icon: CloudRain, color: 'text-indigo-400', label: '雨天' },
] as const;

type ViewMode = 'daily' | 'list' | 'calendar' | 'shuttle' | 'gallery' | 'dashboard';

export default function App() {
  const [viewMode, setViewMode] = useState<ViewMode>('daily');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [content, setContent] = useState('');
  const [mood, setMood] = useState<Mood>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentInput, setCommentInput] = useState('');
  const [history, setHistory] = useState<DiaryEntry[]>([]);
  const [allEntries, setAllEntries] = useState<DiaryEntry[]>([]);
  const [randomEntry, setRandomEntry] = useState<DiaryEntry | null>(null);
  const [galleryMedia, setGalleryMedia] = useState<(MediaItem & { date: string })[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatDate = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const getMonthDay = (date: Date) => {
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${m}-${d}`;
  };

  const fetchDailyEntries = useCallback(async () => {
    const md = getMonthDay(selectedDate);
    const todayStr = formatDate(selectedDate);
    try {
      const data = await diaryService.getEntriesByDate(md);
      
      const todayEntry = data.find(e => e.date === todayStr);
      const pastEntries = data.filter(e => e.date !== todayStr);
      
      if (todayEntry) {
        setContent(todayEntry.content);
        setMood(todayEntry.mood);
        setTags(todayEntry.tags);
        setMedia(todayEntry.media);
        setComments(todayEntry.comments);
      } else {
        setContent('');
        setMood(null);
        setTags([]);
        setMedia([]);
        setComments([]);
      }
      setHistory(pastEntries);
    } catch (error) {
      console.error('Failed to fetch entries:', error);
    }
  }, [selectedDate]);

  const fetchAllEntries = useCallback(async () => {
    try {
      const data = await diaryService.getAllEntries(searchQuery);
      setAllEntries(data);
    } catch (error) {
      console.error('Failed to fetch all entries:', error);
    }
  }, [searchQuery]);

  const fetchRandomEntry = async () => {
    try {
      const data = await diaryService.getRandomEntry();
      if (data) {
        setRandomEntry(data);
      }
    } catch (error) {
      console.error('Failed to fetch random entry:', error);
    }
  };

  const fetchGalleryMedia = async () => {
    try {
      const data = await diaryService.getGalleryMedia();
      setGalleryMedia(data);
    } catch (error) {
      console.error('Failed to fetch gallery media:', error);
    }
  };

  useEffect(() => {
    if (viewMode === 'daily') {
      fetchDailyEntries();
    } else if (viewMode === 'list' || viewMode === 'calendar' || viewMode === 'dashboard') {
      fetchAllEntries();
    } else if (viewMode === 'shuttle') {
      fetchRandomEntry();
    } else if (viewMode === 'gallery') {
      fetchGalleryMedia();
    }
  }, [viewMode, fetchDailyEntries, fetchAllEntries]);

  const getStats = () => {
    const totalEntries = allEntries.length;
    const totalWords = allEntries.reduce((acc, e) => acc + (e.content?.length || 0), 0);
    const avgWords = totalEntries > 0 ? Math.round(totalWords / totalEntries) : 0;
    
    const tagCounts: Record<string, number> = {};
    allEntries.forEach(e => {
      e.tags.forEach(t => {
        tagCounts[t] = (tagCounts[t] || 0) + 1;
      });
    });
    
    const tagData = Object.entries(tagCounts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);

    const moodCounts: Record<string, number> = {};
    allEntries.forEach(e => {
      if (e.mood) moodCounts[e.mood] = (moodCounts[e.mood] || 0) + 1;
    });

    const moodData = Object.entries(moodCounts).map(([name, value]) => ({
      name: MOODS.find(m => m.id === name)?.label || name,
      value
    }));

    return { totalEntries, totalWords, avgWords, tagData, moodData };
  };

  const handleSave = async (customComments?: Comment[]) => {
    if (!content.trim() && !mood && tags.length === 0 && media.length === 0 && (customComments || comments).length === 0) return;
    
    setIsSaving(true);
    try {
      await diaryService.saveEntry({
        date: formatDate(selectedDate),
        content,
        mood,
        tags,
        media,
        comments: customComments || comments
      });
      
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 2000);
      fetchDailyEntries();
    } catch (error) {
      console.error('Failed to save entry:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const addComment = () => {
    if (commentInput.trim()) {
      const newComment: Comment = {
        text: commentInput.trim(),
        date: new Date().toISOString()
      };
      const updatedComments = [...comments, newComment];
      setComments(updatedComments);
      setCommentInput('');
      handleSave(updatedComments);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    try {
      const uploadedFiles = await diaryService.uploadFiles(files);
      setMedia(prev => [...prev, ...uploadedFiles]);
    } catch (error) {
      console.error('Upload failed:', error);
    } finally {
      setIsUploading(false);
    }
  };

  const addTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(t => t !== tagToRemove));
  };

  const removeMedia = (index: number) => {
    setMedia(media.filter((_, i) => i !== index));
  };

  const changeDate = (days: number) => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + days);
    setSelectedDate(newDate);
  };

  const isToday = formatDate(selectedDate) === formatDate(new Date());

  const handleExport = () => {
    diaryService.exportData();
  };

  return (
    <div className="min-h-screen bg-[#F2F2F7] pb-32">
      {/* Header */}
      <header className="sticky top-0 z-50 ios-blur px-6 py-4 flex items-center justify-between">
        <div className="flex flex-col">
          <h1 className="text-2xl font-bold tracking-tight">Howtimeflow</h1>
          <p className="text-[10px] text-[#8E8E93] font-semibold uppercase tracking-wider">
            {viewMode === 'daily' ? '每日回顾' : 
             viewMode === 'list' ? '全部记录' : 
             viewMode === 'calendar' ? '日历视图' : 
             viewMode === 'shuttle' ? '时间穿梭' : 
             viewMode === 'gallery' ? '图库模式' : '数据看板'}
          </p>
        </div>
        <button 
          onClick={handleExport}
          className="p-2 text-[#007AFF] active:opacity-50 transition-all"
          title="导出数据"
        >
          <Download className="w-6 h-6" />
        </button>
      </header>

      <main className="max-w-2xl mx-auto px-4 pt-6">

      {viewMode === 'daily' ? (
        <>
          {/* Date Selector */}
          <div className="flex items-center justify-between mb-8 ios-card p-4">
            <button 
              onClick={() => changeDate(-1)}
              className="p-2 text-[#007AFF] active:opacity-50 transition-all"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            
            <div className="flex flex-col items-center">
              <div className="text-lg font-bold">
                {selectedDate.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })}
              </div>
              <span className="text-[10px] text-[#8E8E93] font-semibold uppercase tracking-wider">
                {selectedDate.getFullYear()}
              </span>
            </div>

            <button 
              onClick={() => changeDate(1)}
              className="p-2 text-[#007AFF] active:opacity-50 transition-all"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>

          {/* Today's Entry Section */}
          <motion.section 
            layout
            className="ios-card p-6 mb-10 relative overflow-hidden"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <PenLine className="w-4 h-4 text-[#007AFF]" />
                <h2 className="font-bold text-lg">
                  {isToday ? '今日记事' : `${selectedDate.getFullYear()}年今日`}
                </h2>
              </div>
              <AnimatePresence>
                {showSuccess && (
                  <motion.div 
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="flex items-center gap-1 text-emerald-600 text-sm font-medium"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    已保存
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="写下一两句今天的心情或要事..."
              className="w-full h-32 bg-transparent border-none focus:ring-0 resize-none text-lg leading-relaxed placeholder:text-[#C0BDBA]"
            />

            {/* Media Preview */}
            {media.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4">
                {media.map((item, idx) => (
                  <div key={idx} className="relative group w-24 h-24 rounded-lg overflow-hidden border border-[#E8E4E1]">
                    {item.type === 'image' ? (
                      <img src={item.url} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <video src={item.url} className="w-full h-full object-cover" />
                    )}
                    <button 
                      onClick={() => removeMedia(idx)}
                      className="absolute top-1 right-1 p-1 bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Tags Display */}
            <div className="flex flex-wrap gap-2 mb-4">
              {tags.map(tag => (
                <span key={tag} className="flex items-center gap-1 px-2 py-0.5 bg-[#F5F5F0] text-[#5A5A40] text-xs rounded-full">
                  <TagIcon className="w-3 h-3" />
                  {tag}
                  <button onClick={() => removeTag(tag)} className="hover:text-red-500">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>

            {/* Tag Input */}
            <div className="flex items-center gap-2 mb-6">
              <div className="relative flex-1">
                <TagIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#C0BDBA]" />
                <input 
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addTag()}
                  placeholder="添加标签..."
                  className="w-full pl-9 pr-4 py-2 bg-[#FDFCFB] border border-[#E8E4E1] rounded-full text-sm focus:outline-none focus:border-[#5A5A40]"
                />
              </div>
              <button 
                onClick={addTag}
                className="p-2 bg-[#F5F5F0] text-[#5A5A40] rounded-full hover:bg-[#E8E4E1] transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-[#F2F2F7]">
              <div className="flex gap-2">
                {MOODS.map((m) => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.id}
                      onClick={() => setMood(m.id as Mood)}
                      className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${mood === m.id ? 'bg-[#F2F2F7] scale-110 shadow-inner' : 'active:scale-95'}`}
                      title={m.label}
                    >
                      <Icon className={`w-6 h-6 ${mood === m.id ? m.color : 'text-[#C7C7CC]'}`} />
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3">
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileUpload} 
                  multiple 
                  accept="image/*,video/*"
                  className="hidden" 
                />
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="p-2.5 text-[#007AFF] active:opacity-50 transition-all"
                  title="上传图片或视频"
                >
                  {isUploading ? <Loader2 className="w-6 h-6 animate-spin" /> : <ImageIcon className="w-6 h-6" />}
                </button>

                <button
                  onClick={() => handleSave()}
                  disabled={isSaving || (!content.trim() && !mood && tags.length === 0 && media.length === 0)}
                  className="ios-btn-primary px-6 py-2.5 flex items-center gap-2 shadow-lg shadow-[#007AFF]/20"
                >
                  {isSaving ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>保存</span>
                </button>
              </div>
            </div>

            {/* Comments Section */}
            <div className="mt-8 pt-6 border-t border-[#F2F2F7]">
              <div className="flex items-center gap-2 mb-4">
                <MessageSquare className="w-4 h-4 text-[#8E8E93]" />
                <h3 className="text-[10px] font-bold uppercase tracking-wider text-[#8E8E93]">
                  评论
                </h3>
              </div>
              
              <div className="space-y-3 mb-4">
                {comments.map((comment, idx) => (
                  <div key={idx} className="bg-[#F2F2F7] p-3 rounded-2xl">
                    <p className="text-sm text-[#1C1C1E]">{comment.text}</p>
                    <span className="text-[10px] text-[#8E8E93] font-medium mt-1 block">
                      {new Date(comment.date).toLocaleString('zh-CN')}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <input 
                  type="text"
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addComment()}
                  placeholder="添加评论..."
                  className="flex-1 px-4 py-2 bg-[#F2F2F7] rounded-full text-sm focus:outline-none"
                />
                <button 
                  onClick={addComment}
                  className="p-2 text-[#007AFF] active:opacity-50 transition-all"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>
          </motion.section>

          {/* History Section */}
          <section>
            <div className="flex items-center gap-2 mb-6">
              <History className="w-4 h-4 text-[#8E8E93]" />
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-[#8E8E93]">
                往年今日
              </h3>
            </div>

            <div className="space-y-6">
              {history.length > 0 ? (
                history.map((entry, index) => {
                  const entryYear = entry.date.split('-')[0];
                  const moodInfo = MOODS.find(m => m.id === entry.mood);
                  const MoodIcon = moodInfo?.icon;

                  return (
                    <motion.div
                      key={entry.date}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="ios-card p-5 active:scale-[0.98] transition-all"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <span className="text-2xl font-bold text-[#1C1C1E]">
                          {entryYear}
                        </span>
                        {MoodIcon && (
                          <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F2F2F7] ${moodInfo.color}`}>
                            <MoodIcon className="w-4 h-4" />
                            <span className="text-[10px] font-bold">{moodInfo.label}</span>
                          </div>
                        )}
                      </div>
                      <p className="text-[#4A4A4A] leading-relaxed whitespace-pre-wrap mb-4">
                        {entry.content || '无文字记录'}
                      </p>
                      
                      {entry.media && entry.media.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-4">
                          {entry.media.map((m, i) => (
                            <div key={i} className="w-20 h-20 rounded-lg overflow-hidden border border-[#E8E4E1]">
                              {m.type === 'image' ? (
                                <img src={m.url} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              ) : (
                                <video src={m.url} className="w-full h-full object-cover" />
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {entry.tags && entry.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {entry.tags.map(t => (
                            <span key={t} className="px-2 py-0.5 bg-[#F5F5F0] text-[#8E8E8E] text-[10px] rounded-full">
                              #{t}
                            </span>
                          ))}
                        </div>
                      )}

                      {entry.comments && entry.comments.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-[#F5F5F0] space-y-2">
                          {entry.comments.map((c, idx) => (
                            <div key={idx} className="text-xs text-[#8E8E8E] bg-[#F9F9F7] p-2 rounded-lg">
                              {c.text}
                            </div>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  );
                })
              ) : (
                <div className="text-center py-12 border-2 border-dashed border-[#E8E4E1] rounded-2xl">
                  <p className="text-[#C0BDBA] italic">
                    还没有往年的这一天记录呢
                  </p>
                </div>
              )}
            </div>
          </section>
        </>
      ) : viewMode === 'list' ? (
        /* List View */
        <section>
          {/* Search Bar */}
          <div className="relative mb-8">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#8E8E93]" />
            <input 
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索日记内容或关键字..."
              className="w-full pl-12 pr-4 py-4 bg-white rounded-2xl shadow-sm focus:outline-none transition-all"
            />
          </div>

          <div className="space-y-4">
            {allEntries.length > 0 ? (
              allEntries.map((entry, index) => {
                const moodInfo = MOODS.find(m => m.id === entry.mood);
                const MoodIcon = moodInfo?.icon;
                const d = new Date(entry.date);

                return (
                  <motion.div
                    key={entry.date}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="ios-card p-6 cursor-pointer active:scale-[0.98] transition-all"
                    onClick={() => {
                      setSelectedDate(d);
                      setViewMode('daily');
                    }}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <div className="text-[10px] font-bold text-[#8E8E93] uppercase tracking-wider mb-1">
                          {entry.date}
                        </div>
                        <h4 className="text-lg font-bold">
                          {d.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'short' })}
                        </h4>
                      </div>
                      {MoodIcon && (
                        <MoodIcon className={`w-6 h-6 ${moodInfo.color}`} />
                      )}
                    </div>
                    
                    <p className="text-[#1C1C1E] leading-relaxed line-clamp-3 mb-4">
                      {entry.content}
                    </p>

                    {entry.media && entry.media.length > 0 && (
                      <div className="flex gap-2 mb-4 overflow-x-auto pb-2 scrollbar-hide">
                        {entry.media.map((m, i) => (
                          <div key={i} className="flex-shrink-0 w-24 h-24 rounded-lg overflow-hidden border border-[#E8E4E1]">
                            {m.type === 'image' ? (
                              <img src={m.url} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            ) : (
                              <video src={m.url} className="w-full h-full object-cover" />
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {entry.tags && entry.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {entry.tags.map(t => (
                          <span key={t} className="px-2 py-0.5 bg-[#F5F5F0] text-[#8E8E8E] text-[10px] rounded-full">
                            #{t}
                          </span>
                        ))}
                      </div>
                    )}
                  </motion.div>
                );
              })
            ) : (
              <div className="text-center py-20">
                <Search className="w-12 h-12 text-[#E8E4E1] mx-auto mb-4" />
                <p className="text-[#C0BDBA]">没有找到相关的日记内容</p>
              </div>
            )}
          </div>
        </section>
      ) : viewMode === 'calendar' ? (
        /* Calendar View */
        <section className="ios-card p-6">
          <div className="grid grid-cols-7 gap-2">
            {['日', '一', '二', '三', '四', '五', '六'].map(day => (
              <div key={day} className="text-center text-[10px] font-bold text-[#8E8E93] py-2 uppercase tracking-wider">{day}</div>
            ))}
            {/* Simple Calendar Grid for Current Month */}
            {Array.from({ length: 35 }).map((_, i) => {
              const day = i - 3; // Offset for demo
              const hasEntry = allEntries.some(e => new Date(e.date).getDate() === day && new Date(e.date).getMonth() === new Date().getMonth());
              return (
                <div 
                  key={i} 
                  className={`aspect-square flex items-center justify-center rounded-full text-sm transition-all cursor-pointer ${hasEntry ? 'bg-[#007AFF] text-white font-bold' : 'active:bg-[#E9E9EB] text-[#1C1C1E]'}`}
                >
                  {day > 0 && day <= 31 ? day : ''}
                </div>
              );
            })}
          </div>
          <p className="text-center text-[10px] text-[#8E8E93] mt-6 font-bold uppercase tracking-widest">日历视图展示当月记录状态</p>
        </section>
      ) : viewMode === 'shuttle' ? (
        /* Time Shuttle View */
        <section className="flex flex-col items-center">
          <AnimatePresence mode="wait">
            {randomEntry ? (
              <motion.div
                key={randomEntry.date}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="ios-card p-8 w-full max-w-md shadow-2xl relative"
              >
                <div className="absolute -top-3 -right-3 bg-[#007AFF] text-white px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">
                  {randomEntry.date}
                </div>
                <div className="flex justify-between items-start mb-6">
                  <h4 className="text-2xl font-bold">
                    {new Date(randomEntry.date).toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'short' })}
                  </h4>
                  {randomEntry.mood && (
                    <div className="text-[#007AFF]">
                      {MOODS.find(m => m.id === randomEntry.mood)?.icon({ className: "w-8 h-8" } as any)}
                    </div>
                  )}
                </div>
                <p className="text-lg text-[#1C1C1E] leading-relaxed mb-8 font-medium italic">
                  “{randomEntry.content}”
                </p>
                {randomEntry.media && randomEntry.media.length > 0 && (
                  <div className="rounded-2xl overflow-hidden mb-6">
                    <img src={randomEntry.media[0].url} className="w-full h-48 object-cover" referrerPolicy="no-referrer" />
                  </div>
                )}
                <button 
                  onClick={() => {
                    setSelectedDate(new Date(randomEntry.date));
                    setViewMode('daily');
                  }}
                  className="w-full py-3 ios-btn-secondary text-sm"
                >
                  查看详情
                </button>
              </motion.div>
            ) : (
              <div className="text-center py-20">
                <p className="text-[#8E8E93] font-bold uppercase tracking-wider">还没有任何日记可以穿梭...</p>
              </div>
            )}
          </AnimatePresence>
          <button 
            onClick={fetchRandomEntry}
            className="mt-10 ios-btn-primary px-10 py-4 flex items-center gap-2 shadow-xl shadow-[#007AFF]/30"
          >
            <Shuffle className="w-5 h-5" />
            <span>再次穿梭</span>
          </button>
        </section>
      ) : viewMode === 'dashboard' ? (
        /* Dashboard View */
        <section className="space-y-6">
          {(() => {
            const stats = getStats();
            return (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div className="ios-card p-4 flex flex-col items-center justify-center text-center">
                    <FileText className="w-6 h-6 text-[#007AFF] mb-2" />
                    <span className="text-2xl font-bold">{stats.totalEntries}</span>
                    <span className="text-[10px] text-[#8E8E93] font-medium uppercase tracking-wider">总篇数</span>
                  </div>
                  <div className="ios-card p-4 flex flex-col items-center justify-center text-center">
                    <Type className="w-6 h-6 text-[#34C759] mb-2" />
                    <span className="text-2xl font-bold">{stats.totalWords}</span>
                    <span className="text-[10px] text-[#8E8E93] font-medium uppercase tracking-wider">总字数</span>
                  </div>
                  <div className="ios-card p-4 flex flex-col items-center justify-center text-center">
                    <BarChart3 className="w-6 h-6 text-[#AF52DE] mb-2" />
                    <span className="text-2xl font-bold">{stats.avgWords}</span>
                    <span className="text-[10px] text-[#8E8E93] font-medium uppercase tracking-wider">平均篇幅</span>
                  </div>
                  <div className="ios-card p-4 flex flex-col items-center justify-center text-center">
                    <Hash className="w-6 h-6 text-[#FF9500] mb-2" />
                    <span className="text-2xl font-bold">{stats.tagData.length}</span>
                    <span className="text-[10px] text-[#8E8E93] font-medium uppercase tracking-wider">标签总数</span>
                  </div>
                </div>

                <div className="ios-card p-6">
                  <h3 className="text-sm font-bold mb-6 uppercase tracking-wider text-[#8E8E93]">心情分布</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={stats.moodData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {stats.moodData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={['#007AFF', '#34C759', '#FF9500', '#AF52DE', '#FF3B30', '#5856D6'][index % 6]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="ios-card p-6">
                  <h3 className="text-sm font-bold mb-6 uppercase tracking-wider text-[#8E8E93]">热门标签</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats.tagData} layout="vertical" margin={{ left: 20 }}>
                        <XAxis type="number" hide />
                        <YAxis dataKey="name" type="category" width={80} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="value" fill="#007AFF" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </>
            );
          })()}
        </section>
      ) : (
        /* Gallery View */
        <section>
          <div className="grid grid-cols-3 gap-2">
            {galleryMedia.map((item, idx) => (
              <motion.div 
                key={idx}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: idx * 0.05 }}
                className="aspect-square rounded-xl overflow-hidden cursor-pointer active:opacity-70 transition-all group relative"
                onClick={() => {
                  setSelectedDate(new Date(item.date));
                  setViewMode('daily');
                }}
              >
                {item.type === 'image' ? (
                  <img src={item.url} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <div className="relative w-full h-full">
                    <video src={item.url} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                      <div className="w-8 h-8 bg-white/30 backdrop-blur-md rounded-full flex items-center justify-center">
                        <div className="w-0 h-0 border-t-[6px] border-t-transparent border-l-[10px] border-l-white border-b-[6px] border-b-transparent ml-1" />
                      </div>
                    </div>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2">
                  <span className="text-[10px] text-white font-bold">{item.date}</span>
                </div>
              </motion.div>
            ))}
          </div>
          {galleryMedia.length === 0 && (
            <div className="text-center py-20">
              <GalleryIcon className="w-12 h-12 text-[#C7C7CC] mx-auto mb-4" />
              <p className="text-[#8E8E93] font-bold uppercase tracking-wider">图库空空如也</p>
            </div>
          )}
        </section>
      )}
      <footer className="py-6 text-center text-[#8E8E93]">
        <p className="text-[10px] font-medium uppercase tracking-wider">
          &copy; 2026 Howtimeflow. Developed by <span className="font-bold text-[#1C1C1E]">Jie.W</span>.
        </p>
        <p className="text-[8px] mt-1 opacity-60">Non-Commercial Use Only</p>
      </footer>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 ios-blur px-6 py-3 flex items-center justify-between pb-8">
        <button 
          onClick={() => setViewMode('daily')}
          className={`flex flex-col items-center gap-1 transition-all ${viewMode === 'daily' ? 'text-[#007AFF]' : 'text-[#8E8E93]'}`}
        >
          <Calendar className="w-6 h-6" />
          <span className="text-[10px] font-medium">每日</span>
        </button>
        <button 
          onClick={() => setViewMode('list')}
          className={`flex flex-col items-center gap-1 transition-all ${viewMode === 'list' ? 'text-[#007AFF]' : 'text-[#8E8E93]'}`}
        >
          <List className="w-6 h-6" />
          <span className="text-[10px] font-medium">列表</span>
        </button>
        <button 
          onClick={() => setViewMode('calendar')}
          className={`flex flex-col items-center gap-1 transition-all ${viewMode === 'calendar' ? 'text-[#007AFF]' : 'text-[#8E8E93]'}`}
        >
          <Grid className="w-6 h-6" />
          <span className="text-[10px] font-medium">日历</span>
        </button>
        <button 
          onClick={() => setViewMode('shuttle')}
          className={`flex flex-col items-center gap-1 transition-all ${viewMode === 'shuttle' ? 'text-[#007AFF]' : 'text-[#8E8E93]'}`}
        >
          <Shuffle className="w-6 h-6" />
          <span className="text-[10px] font-medium">穿梭</span>
        </button>
        <button 
          onClick={() => setViewMode('gallery')}
          className={`flex flex-col items-center gap-1 transition-all ${viewMode === 'gallery' ? 'text-[#007AFF]' : 'text-[#8E8E93]'}`}
        >
          <GalleryIcon className="w-6 h-6" />
          <span className="text-[10px] font-medium">图库</span>
        </button>
        <button 
          onClick={() => setViewMode('dashboard')}
          className={`flex flex-col items-center gap-1 transition-all ${viewMode === 'dashboard' ? 'text-[#007AFF]' : 'text-[#8E8E93]'}`}
        >
          <BarChart3 className="w-6 h-6" />
          <span className="text-[10px] font-medium">看板</span>
        </button>
      </nav>
    </div>
  );
}
