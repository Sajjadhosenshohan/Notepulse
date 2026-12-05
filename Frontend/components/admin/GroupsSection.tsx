"use client";

import { Table, Text, Title } from "@mantine/core";
import ListPagination from "@/components/common/ListPagination";
import { usePagedList } from "@/lib/usePagedList";
import { Group } from "@/lib/types";

// Users grouped by interest (the backend aggregation), biggest groups first
export default function GroupsSection() {
  const { items, meta, page, setPage, loading, error } = usePagedList<Group>("/users/interests");

  return (
    <div>
      <Title order={4} mb="md">
        Interest groups ({meta.total})
      </Title>

      <Table.ScrollContainer minWidth={480}>
        <Table striped highlightOnHover verticalSpacing="sm">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Interest</Table.Th>
              <Table.Th>Users</Table.Th>
              <Table.Th>Members</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {items.map((group) => (
              <Table.Tr key={group.interest}>
                <Table.Td fw={600}>{group.interest}</Table.Td>
                <Table.Td>{group.count}</Table.Td>
                <Table.Td>{group.users.map((u) => u.name).join(", ")}</Table.Td>
              </Table.Tr>
            ))}
            {!loading && items.length === 0 && (
              <Table.Tr>
                <Table.Td colSpan={3}>
                  <Text c="dimmed" ta="center">
                    {error || "No interests yet."}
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
