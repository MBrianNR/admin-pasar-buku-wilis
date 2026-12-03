'use client';

import React from 'react';
import { useModerasi } from '@/hooks/useModerasi';
import Stat from '@/components/common/Stat';
import ForumList from '@/components/moderasi/ForumList';

export default function Moderasi() {
  const { posts, waitingCount, reportedCount, publishedCount, deletePost, error } = useModerasi();

  return (
    <>
      <section className="stats c3">
        <Stat label="Postingan Lama" value={waitingCount} sub="Perlu ditinjau" />
        <Stat label="Dilaporkan" value={reportedCount} sub="Postingan" tone="r" />
        <Stat label="Tayang" value={publishedCount} sub="Postingan" />
      </section>

      {error && <section className="card" style={{ padding: 16, color: 'var(--red)' }}>{error}</section>}

      <ForumList
        posts={posts}
        onDelete={deletePost}
      />
    </>
  );
}

