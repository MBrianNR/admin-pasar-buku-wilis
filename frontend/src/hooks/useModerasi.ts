'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ForumPostItem } from '@/types';
import { forumService } from '@/services/forumService';

export interface UseModerasiReturn {
  posts: ForumPostItem[];
  waitingCount: number;
  reportedCount: number;
  publishedCount: number;
  deletePost: (id: number | string) => void;
  error: string | null;
}

/**
 * Custom hook untuk forum moderasi
 */
export function useModerasi(): UseModerasiReturn {
  const [posts, setPosts] = useState<ForumPostItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const muatPostingan = useCallback(async () => {
    try {
      const [antrean, tayang, dipertahankan] = await Promise.all([
        forumService.getPosts(),
        forumService.getPosts('disetujui'),
        forumService.getPosts('dipertahankan')
      ]);
      const unik = new Map<number, ForumPostItem>();
      [...antrean, ...tayang, ...dipertahankan].forEach(post => unik.set(post.id, post));
      setPosts([...unik.values()].sort((a, b) => b.id - a.id));
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Postingan forum gagal dimuat.');
    }
  }, []);

  useEffect(() => { void muatPostingan(); }, [muatPostingan]);

  const waitingCount = useMemo(() => posts.filter(x => x.s === 'pending').length, [posts]);
  const reportedCount = useMemo(() => posts.filter(x => x.s === 'laporan').length, [posts]);
  const publishedCount = useMemo(() => posts.filter(x => x.s === 'disetujui' || x.s === 'dipertahankan').length, [posts]);

  const deletePost = (id: number | string) => {
    void forumService.deletePost(id).then(() => {
      setPosts(current => current.filter(post => post.id !== Number(id)));
    }).catch(cause => {
      setError(cause instanceof Error ? cause.message : 'Postingan gagal dihapus.');
    });
  };

  return {
    posts,
    waitingCount,
    reportedCount,
    publishedCount,
    deletePost,
    error
  };
}

export default useModerasi;

