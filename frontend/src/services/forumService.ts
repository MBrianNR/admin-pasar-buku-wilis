import { apiRequest } from './api';
import { ForumPostItem } from '@/types';

export const forumService = {
  /** Ambil daftar postingan forum beserta statusnya. */
  async getPosts(status?: string): Promise<ForumPostItem[]> {
    const result = await apiRequest<{ data: any[] }>(`/api/forum${status ? `?status=${encodeURIComponent(status)}` : ''}`);
    return (result.data ?? []).map(post => ({
      id: Number(post.id),
      u: String(post.username ?? 'Pengunjung'),
      j: String(post.judul ?? ''),
      i: String(post.isi ?? ''),
      s: post.status,
      w: String(post.alasan ?? '')
    }));
  },

  /** Tandai postingan sebagai dihapus. */
  async deletePost(id: number | string): Promise<unknown> {
    return apiRequest(`/api/forum/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
  }
};
