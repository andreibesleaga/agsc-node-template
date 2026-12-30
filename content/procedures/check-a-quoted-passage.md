---
type: procedure
title: Check a quoted passage
related:
  - checkable-passage
description: Compare a quoted passage with the digest that the node publishes for it, using only the chunk file of the node.
date: "2026-12-30"
prov:
  origin: ai-assisted
  model: "Claude (Anthropic)"
  agent: "Claude Code"
  operator: human:andreibesleaga
when: Someone quotes a passage of this node and you want to check it
---

# Check a quoted passage

## When

Someone quotes a passage of this node and you want to check it.

## Steps

1. Fetch `chunks.jsonl` from the node.
2. Find the line with the address that the quotation gives.
3. Compare the digest in that line with the digest that the quotation gives.

## Checks

The two digests are equal, and the quoted words appear in the text of that line.
