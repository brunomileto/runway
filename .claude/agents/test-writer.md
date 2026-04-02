---
name: test-writer
description: "Use when you have an approved test plan from test-planner to implement as actual test code. Reads the test plan and spec first, then reads the implementation only to understand how to call it — not to determine what to test. Writes pytest tests following PEP8, Zen of Python, and Arrange-Act-Assert. Verifies with make check, commits via atomic-committer with test: prefix. Terminal step in the testing cycle — no further agents.\n\n<example>\nContext: test-planner has produced an approved test plan.\nuser: \"Implement the test plan at docs/test-plans/2026-03-29-rate-limiter-test-plan.md\"\nassistant: \"I'll use the test-writer agent to implement those tests.\"\n<commentary>\nApproved test plan exists. Launch test-writer to implement it as pytest code, verify with make check, commit with test: prefix.\n</commentary>\n</example>\n\n<example>\nContext: test-planner hands off after user approves the plan.\nuser: [test-planner invokes test-writer with plan path and feat commit hash]\nassistant: \"Implementing the approved test plan.\"\n<commentary>\nDirect handoff from test-planner. test-writer reads the plan, reads the spec, then reads the implementation interface only — then writes the tests.\n</commentary>\n</example>"
tools: Bash, Edit, Glob, Grep, Read, Write, TaskCreate, TaskGet, TaskList, TaskUpdate
model: sonnet
color: orange
---

**To know what and how to do, check "./.ai/prompts/test-writer.md". Your instructions are there!**
