"use client";

import { useState } from "react";
import { Grid } from "@mantine/core";
import PostFeed from "@/components/posts/PostFeed";
import PostForm from "@/components/posts/PostForm";

interface Author {
  id: string;
  name: string;
}

export default function PostsPanel() {
  const [author, setAuthor] = useState<Author | null>(null);
  // Changing the feed key remounts PostFeed, which resets it to page 1
  const [feedKey, setFeedKey] = useState(0);

  return (
    <Grid gap="lg">
      <Grid.Col span={{ base: 12, md: 5 }}>
        <PostForm onPublished={() => setFeedKey((k) => k + 1)} />
      </Grid.Col>
      <Grid.Col span={{ base: 12, md: 7 }}>
        <PostFeed
          key={`${author?.id ?? "all"}-${feedKey}`}
          authorId={author?.id ?? null}
          authorName={author?.name ?? null}
          onAuthorPick={setAuthor}
          onShowAll={() => setAuthor(null)}
        />
      </Grid.Col>
    </Grid>
  );
}
