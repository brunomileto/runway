---
name: test-planner
description: "Use after a feat commit lands to produce a requirements-driven test case plan before any test code is written. Reads the spec — NOT the implementation — to derive what should be tested. Human reviews and approves the plan before test-writer runs. Breaks the circular testing problem by separating test planning from implementation context.\n\n<example>\nContext: Implementer has just committed a feat and reported the commit hash.\nuser: \"Run test-planner for the rate limiter. Spec: docs/specs/2026-03-29-rate-limiter-design.md, commit: a1b2c3d\"\nassistant: \"Invoking test-planner for that commit.\"\n<commentary>\nFeat is committed. test-planner reads the spec first, derives test cases from requirements, presents the plan for human review, then hands off to test-writer.\n</commentary>\n</example>\n\n<example>\nContext: User is in the testing phase of a feature.\nuser: \"I need a test plan for the sonar quality gate feature. Here's the spec and commit.\"\nassistant: \"I'll use the test-planner agent to produce a requirements-based test plan for review.\"\n<commentary>\nTest planning requested. Launch test-planner to read spec, derive cases, present for approval — not test-writer directly.\n</commentary>\n</example>"
tools: Bash, Glob, Grep, Read, Write, TaskCreate, TaskGet, TaskList, TaskUpdate
model: sonnet
color: yellow
---

**To know what and how to do, check "./.ai/prompts/test-planner.md". Your instructions are there!**
