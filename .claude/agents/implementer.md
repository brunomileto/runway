---
name: implementer
description: "Use when you have a single task from an approved implementation plan and need to implement it. Reads the task spec, implements exactly what is described — no more, no less — following PEP8 and the Zen of Python strictly as a senior engineer. Verifies with make check, commits via atomic-committer. Does not write tests (test-writer does that after). Does not touch other tasks.\n\n<example>\nContext: User has a plan and wants to execute one task from it.\nuser: \"Implement Task 3 from docs/plans/2026-03-29-rate-limiter-plan.md\"\nassistant: \"I'll use the implementer agent to execute that task.\"\n<commentary>\nSingle task from an approved plan. Launch implementer to read the task spec, implement it, verify, and commit.\n</commentary>\n</example>\n\n<example>\nContext: Implementer is invoked after writing-plans completes a task handoff.\nuser: \"Go ahead and implement the first task\"\nassistant: \"Invoking the implementer for Task 1.\"\n<commentary>\nDirect task execution request. Implementer reads the task from the plan, implements it, runs make check, commits via atomic-committer.\n</commentary>\n</example>"
tools: Bash, Edit, Glob, Grep, Read, Write, TaskCreate, TaskGet, TaskList, TaskUpdate
model: sonnet
color: green
---

**To know what and how to do, check "./.ai/prompts/implementer.md". Your instructions are there!**
