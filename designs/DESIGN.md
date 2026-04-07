# Design System Strategy: Soft Nocturne

## 1. Overview & Creative North Star
**The Creative North Star: "The Velvet Hour"**
This design system moves beyond the cold, utilitarian nature of standard dark modes. It is an editorial-first experience designed for transition support, where users may be in states of high cognitive load or emotional sensitivity. 

We reject "App-iness." We avoid the rigid, boxy constraints of traditional material grids in favor of **Organic Nocturne**—a layout philosophy that prioritizes breathing room (white space), asymmetrical balance, and soft, tonal depth. By using high-contrast typography scales against muted, charcoal-layered backgrounds, we create a digital environment that feels like a premium printed journal—reassuring, quiet, and intentional.

## 2. Colors & Surface Philosophy
The palette is built on a "Soft Nocturne" foundation, using charcoal and midnight tones instead of pure blacks to prevent eye strain and maintain a sense of "air" within the dark theme.

### The "No-Line" Rule
**Strict Mandate:** Designers are prohibited from using 1px solid borders for sectioning or containment. 
Structure must be defined through **Tonal Transitions**. To separate a sidebar from a main feed, use a shift from `surface` (#0C0E11) to `surface-container-low` (#111418). If an element needs to stand out, utilize the hierarchy of neutral shifts rather than a stroke.

### Surface Hierarchy & Nesting
Treat the UI as a series of physical layers, like stacked sheets of heavy-weight matte paper.
*   **Base Layer:** `surface` (#0C0E11) – The primary canvas.
*   **Secondary Layer:** `surface-container` (#171A1E) – For secondary content blocks.
*   **Elevated Layer:** `surface-container-highest` (#22262C) – For primary interactive cards.
*   **Nesting:** When placing a card inside a section, the inner card must always be a "higher" (lighter) tier than its parent to create a natural, three-dimensional lift.

### The Glass & Gradient Rule
To inject "soul" into the interface:
*   **Glassmorphism:** For floating headers or navigation bars, use `surface_variant` at 60% opacity with a `20px` backdrop-blur. This ensures the background colors bleed through softly, preventing the UI from feeling "pasted on."
*   **Signature Gradients:** Main CTAs should not be flat. Use a subtle linear gradient (135°) from `primary` (#AEC6FF) to `primary_container` (#1E4FA1) to provide a tactile, premium depth.

## 3. Typography
The typographic soul of this system lies in the tension between the authoritative **Noto Serif** and the functional **Manrope**.

*   **Display & Headlines (Noto Serif):** Used for "The Narrative." These should be oversized and given significant leading. The Serif font conveys elegance, wisdom, and stability. 
*   **Body & Labels (Manrope):** Used for "The Action." A clean, geometric sans-serif that ensures high legibility in dark environments.
*   **Visual Hierarchy:** Use `on_surface` (#F3F5F7) for all primary storytelling. Use `on_surface_variant` (#B8C0C8) for metadata and secondary descriptions. This 30% contrast gap creates a natural reading rhythm without requiring bold weights.

## 4. Elevation & Depth
In this design system, depth is a feeling, not a shadow.

*   **Tonal Layering:** 90% of elevation should be achieved by "stacking" the `surface-container` tiers. 
*   **Ambient Shadows:** If a component must "float" (e.g., a modal or a primary action button), use a "Tinted Ambient Shadow." Instead of black, use the `on_surface` color at 5% opacity with a `40px` blur and `12px` Y-offset. This mimics a soft glow rather than a harsh drop shadow.
*   **The Ghost Border Fallback:** If accessibility requirements demand a boundary, use the `outline_variant` at **15% opacity**. It should be felt, not seen.

## 5. Components

### Buttons
*   **Primary:** A soft gradient of `primary` to `primary_dim`. Roundedness: `full`. No border.
*   **Secondary:** `surface-container-highest` background with `on_surface` text. This blends into the UI but remains tactile.
*   **Tertiary:** Ghost style. No background, `primary` text, underlined only on hover.

### Cards & Lists
*   **The Divider Ban:** Never use horizontal lines to separate list items. Use `2rem` (Space 6) of vertical padding or a subtle background shift between items.
*   **Composition:** Cards should use the `xl` (1.5rem) roundedness scale to feel "soft" and approachable.

### Semantic Triage (Transition Timers)
The app’s transition states are mapped to sensory-safe accents:
*   **T-15 (Gentle):** Use `secondary` (#CDBDFF - Soft Lavender). Implementation: Subtle glow or typography tint.
*   **T-5 (Clear):** Use `tertiary` (#B8FFE8 - Sage Mint). Implementation: Progress bar fills or status pips.
*   **T-0 (Firm):** Use `Warm Sand` (#E3C38A). Reserved for finality and groundedness.

### Glass Modals
Floating panels should use `surface_bright` at 80% opacity with a heavy blur. This creates a "frosted nocturne" effect that keeps the user grounded in their previous context while focusing on the new task.

## 6. Do's and Don'ts

### Do
*   **Do** use asymmetrical margins (e.g., a wider left margin for headlines) to create an editorial, high-end feel.
*   **Do** lean into the `3.5rem` (Space 10) and `5.5rem` (Space 16) spacing tokens to ensure the "Breathable" aesthetic.
*   **Do** use `Noto Serif` for numbers and dates to make them feel like curated data points rather than raw computer output.

### Don't
*   **Don't** use pure white (#FFFFFF). It creates "halation" (a glowing blur) against dark backgrounds which causes eye fatigue. Stick to `on_surface` (#F3F5F7).
*   **Don't** use standard `0.5rem` gaps between unrelated sections. If the context changes, the space must double.
*   **Don't** use high-vibrancy "Neon" colors. If an error occurs, use `error_dim` (#C54D4A) to keep the user calm rather than startled.