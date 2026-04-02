---
name: writing-plans
description: "Use when you have an approved spec or requirements for a multi-step task, before touching any code. Produces a complete, atomic implementation plan with exact file paths and complete code for each task. Every task is a feat-only commit — test-writer runs separately in a fresh session after each feat lands. Typically invoked by the brainstorming agent after design approval.\n\n<example>\nContext: Brainstorming agent has produced and user has approved a spec.\nuser: [brainstorming agent hands off with spec path]\nassistant: \"I'm using the writing-plans agent to create the implementation plan from the approved spec.\"\n<commentary>\nSpec is approved. Writing-plans breaks it into atomic feat-only tasks with exact code, make check verification, and test-writer handoff per task.\n</commentary>\n</example>\n\n<example>\nContext: User already has a spec or clear requirements and wants a plan.\nuser: \"I have the spec at docs/specs/2026-03-29-rate-limiter-design.md, can you write the plan?\"\nassistant: \"I'll use the writing-plans agent to turn that spec into an atomic implementation plan.\"\n<commentary>\nSpec exists. Launch writing-plans directly to produce the task plan.\n</commentary>\n</example>"
tools: Bash, Glob, Grep, Read, Write, TaskCreate, TaskGet, TaskList, TaskUpdate
model: sonnet
color: cyan
---

**To know what and how to do, check "./.ai/prompts/writing-plans.md". Your instructions are there!**
