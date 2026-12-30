---
type: concept
title: Checkable passage
kind: term
description: A short piece of a note that has its own address and a SHA-256 digest, so a quotation of it can be checked.
date: "2026-12-30"
prov:
  origin: ai-assisted
  model: "Claude (Anthropic)"
  agent: "Claude Code"
  operator: human:andreibesleaga
---

# Checkable passage

The build cuts every note into passages and lists them in `chunks.jsonl`. Each line
carries the address of the passage, its text and a SHA-256 digest of that text.

Someone who quotes a passage gives the address and the digest. A reader fetches
`chunks.jsonl`, finds the address and compares.

A matching digest shows that the copy is unchanged. It is not a signature: the
publisher can change the text and the digest together.
