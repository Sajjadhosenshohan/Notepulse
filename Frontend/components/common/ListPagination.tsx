"use client";

import { Group, Pagination, Text } from "@mantine/core";
import { Meta } from "@/lib/types";

interface ListPaginationProps {
  meta: Meta;
  onChange: (page: number) => void;
}

// One pager for every list. Shows the item range, e.g. "11–20 of 23".
export default function ListPagination({ meta, onChange }: ListPaginationProps) {
  const totalPages = Math.max(1, Math.ceil(meta.total / meta.limit));
  const from = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
  const to = Math.min(meta.page * meta.limit, meta.total);

  return (
    <Group justify="space-between" mt="md" wrap="wrap">
      <Text size="sm" c="dimmed">
        {from}–{to} of {meta.total}
      </Text>
      {totalPages > 1 && <Pagination total={totalPages} value={meta.page} onChange={onChange} />}
    </Group>
  );
}
