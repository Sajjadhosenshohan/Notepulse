"use client";

import { Table, Text, Title } from "@mantine/core";
import ListPagination from "@/components/common/ListPagination";
import { formatDate } from "@/lib/api";
import { usePagedList } from "@/lib/usePagedList";
import { Note } from "@/lib/types";

// Read-only view of every note, newest first
export default function NotesSection() {
  const { items, meta, page, setPage, loading, error } = usePagedList<Note>("/notes/all");

  return (
    <div>
      <Title order={4} mb="md">
        All notes ({meta.total})
      </Title>

      <Table.ScrollContainer minWidth={640}>
        <Table striped highlightOnHover verticalSpacing="sm">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Title</Table.Th>
              <Table.Th>Content</Table.Th>
              <Table.Th>Owner</Table.Th>
              <Table.Th>Created</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {items.map((note) => (
              <Table.Tr key={note._id}>
                <Table.Td maw={240}>
                  <Text size="sm" truncate="end">
                    {note.title}
                  </Text>
                </Table.Td>
                <Table.Td maw={320}>
                  <Text size="sm" truncate="end" c={note.content ? undefined : "dimmed"}>
                    {note.content || "—"}
                  </Text>
                </Table.Td>
                <Table.Td>
                  {typeof note.owner === "object" ? (
                    <>
                      <Text size="sm">{note.owner.name}</Text>
                      <Text size="xs" c="dimmed">
                        {note.owner.email}
                      </Text>
                    </>
                  ) : (
                    <Text size="xs" c="dimmed">
                      {note.owner}
                    </Text>
                  )}
                </Table.Td>
                <Table.Td>{formatDate(note.createdAt)}</Table.Td>
              </Table.Tr>
            ))}
            {!loading && items.length === 0 && (
              <Table.Tr>
                <Table.Td colSpan={4}>
                  <Text c="dimmed" ta="center">
                    {error || "No notes yet."}
                  </Text>
                </Table.Td>
              </Table.Tr>
            )}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>

      <ListPagination meta={{ ...meta, page }} onChange={setPage} />
    </div>
  );
}
