'use client';

import React from 'react';
import { ForumPostItem } from '@/types';

export interface ForumItemProps {
  post: ForumPostItem;
  onDelete: (id: number | string) => void;
}

export default function ForumItem({ post, onDelete }: ForumItemProps) {
  const isReport = post.s === 'laporan';
  const isPublished = post.s === 'disetujui' || post.s === 'dipertahankan';

  return (
    <section className={`card post ${isReport ? 'rep' : ''}`}>
      <div>
        <span className="tag">{post.u}</span>
        <span className={`pill ${isReport ? 'bd' : isPublished ? 'ok' : 'wn'}`}>
          {isReport ? 'Dilaporkan' : isPublished ? 'Tayang' : 'Postingan lama'}
        </span>
        <h4>{post.j}</h4>
        <p>{post.i}</p>
        {post.w && <div className="why">{post.w}</div>}
      </div>
      <div className="act">
        <button className="btn ro" onClick={() => onDelete(post.id)}>
          Hapus Postingan
        </button>
      </div>
    </section>
  );
}

