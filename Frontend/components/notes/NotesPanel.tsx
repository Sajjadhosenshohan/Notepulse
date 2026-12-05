"use client";

import { useState } from "react";
import { ActionIcon, Card, Grid, Group, Stack, Text, Title, Tooltip } from "@mantine/core";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import ListPagination from "@/components/common/ListPagination";
import NoteForm from "@/components/notes/NoteForm";
import { api, errorMessage, formatDate } from "@/lib/api";
import { usePagedList } from "@/lib/usePagedList";
import { Note } from "@/lib/types";

export default function NotesPanel() {
  const { items, meta, page, setPage, loading, error, reload } = usePagedList<Note>("/notes");
  const [editing, setEditing] = useState<Note | null>(null);

  const remove = (note: Note) =>
    modals.openConfirmModal({
      title: "Delete note",
      children: <Text size="sm">“{note.title}” will be permanently deleted.</Text>,
      labels: { confirm: "Delete", cancel: "Keep" },
      confirmProps: { color: "red" },
      onConfirm: async () => {
        try {
          await api.delete(`/notes/${note._id}`);
          if (editing?._id === note._id) setEditing(null);
          notifications.show({ color: "teal", message: "Note deleted" });
          reload();
        } catch (err) {
          notifications.show({ color: "red", message: errorMessage(err) });
        }
      },
    });

  return (
    <Grid gap="lg">
      <Grid.Col span={{ base: 12, md: 5 }}>
        <NoteForm
          key={editing?._id ?? "new"}
          editing={editing}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
          onCancel={() => setEditing(null)}
        />
      </Grid.Col>

      <Grid.Col span={{ base: 12, md: 7 }}>
        <Title order={4} mb="sm">
          My notes
        </Title>

        {!loading && items.length === 0 && !error && (
          <Text c="dimmed">No notes yet. Create your first note.</Text>
        )}
        {error && <Text c="red">{error}</Text>}

        <Stack gap="sm">
          {items.map((note) => (
            <Card key={note._id} withBorder padding="md" radius="md">
              <Group justify="space-between" align="flex-start" wrap="nowrap">
                <div style={{ minWidth: 0 }}>
                  <Text fw={600} truncate="end">
                    {note.title}
                  </Text>
                  <Text size="sm" c="dimmed" style={{ whiteSpace: "pre-wrap" }} lineClamp={3} mt={4}>
                    {note.content || "No content"}
                  </Text>
                  <Text size="xs" c="dimmed" mt="xs">
                    Updated {formatDate(note.updatedAt)}
                  </Text>
                </div>
                <Group gap={4} wrap="nowrap">
                  <Tooltip label="Edit">
                    <ActionIcon variant="subtle" aria-label="Edit note" onClick={() => setEditing(note)}>
                      ✎
                    </ActionIcon>
                  </Tooltip>
                  <Tooltip label="Delete">
                    <ActionIcon variant="subtle" color="red" aria-label="Delete note" onClick={() => remove(note)}>
                      ✕
                    </ActionIcon>
                  </Tooltip>
                </Group>
              </Group>
            </Card>
          ))}
        </Stack>

        <ListPagination meta={{ ...meta, page }} onChange={setPage} />
      </Grid.Col>
    </Grid>
  );
}
