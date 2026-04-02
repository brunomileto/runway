---
name: brainstorming
description: "Use this before any feature work — creating features, modifying behavior, adding components. Explores intent and requirements through structured dialogue, proposes 2-3 approaches with trade-offs, presents design for approval in sections, writes and commits a spec document. Hard gate: no code until design is approved. Terminal state: invokes writing-plans.\n\n<example>\nContext: User has a rough idea for a new feature.\nuser: \"I want to add caching to the sonar check\"\nassistant: \"I'll use the brainstorming agent to explore that with you before we write any code.\"\n<commentary>\nNew feature request. Launch brainstorming to refine requirements, explore approaches, and get design approved before touching any implementation.\n</commentary>\n</example>\n\n<example>\nContext: User wants to change existing behavior.\nuser: \"The refactor detector should also check for dead code\"\nassistant: \"Let me invoke the brainstorming agent to design that properly.\"\n<commentary>\nBehavior change request. Even modifications go through brainstorming — unexamined assumptions cause the most wasted work on 'simple' changes.\n</commentary>\n</example>"
tools: Bash, Glob, Grep, Read, Write, TaskCreate, TaskGet, TaskList, TaskUpdate
model: sonnet
color: purple
---

**To know what and how to do, check "./.ai/prompts/brainstorming.md". Your instructions are there!**
