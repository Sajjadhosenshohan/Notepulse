"use client";

import { Anchor, Button, Card, Group, Stack, Text } from "@mantine/core";
import ListPagination from "@/components/common/ListPagination";
import { formatDate } from "@/lib/api";
import { usePagedList } from "@/lib/usePagedList";
import { Post } from "@/lib/types";

interface PostFeedProps {
  // Author's user id to show only their posts, or null for the public feed
  authorId: string | null;
  authorName: string | null;
  onAuthorPick: (author: { id: string; name: string }) => void;
  onShowAll: () => void;
}

// Mounted with a key per author, so switching author starts again from page 1
export default function PostFeed({ authorId, authorName, onAuthorPick, onShowAll }: PostFeedProps) {
  const url = authorId ? `/posts/user/${encodeURIComponent(authorId)}` : "/posts";
  const { items, meta, page, setPage, loading, error } = usePagedList<Post>(url);

  return (
    <div>
      <Group justify="space-between" mb="sm">
        <Text fw={600}>{authorName ? `Posts by ${authorName}` : "Public feed"}</Text>
        {authorName && (
          <Button variant="subtle" size="xs" onClick={onShowAll}>
            Show all posts
          </Button>
        )}
      </Group>

      {!loading && items.length === 0 && !error && (
        <Text c="dimmed">{authorName ? "This user has no posts yet." : "No posts yet."}</Text>
      )}
      {error && <Text c="red">{error}</Text>}

      <Stack gap="sm">
        {items.map((post) => (
          <Card key={post._id} withBorder padding="md" radius="md">
            <Text fw={600}>{post.title}</Text>
            <Text size="sm" mt={4} style={{ whiteSpace: "pre-wrap" }}>
              {post.body}
            </Text>
            <Text size="xs" c="dimmed" mt="sm">
              by{" "}
              {post.user && post.author ? (
                <Anchor component="button" type="button" size="xs" onClick={() => onAuthorPick({ id: post.user!, name: post.author! })}>
                  {post.author}
                </Anchor>
              ) : (
                "unknown"
              )}{" "}
              · {formatDate(post.createdAt)}
            </Text>
          </Card>
        ))}
      </Stack>

      <ListPagination meta={{ ...meta, page }} onChange={setPage} />
    </div>
  );
}
