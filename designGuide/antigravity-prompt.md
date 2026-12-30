# Task: Redesign the CareerPilot AI shell and dashboard

## 0. Read first
Open everything in `design-guide/`:
- The reference image (JobTrain job dashboard). It decides the **visual style**.
- The report "CareerPilot dashboard and navigation design". It decides **structure and UX**.

Where they disagree, this prompt wins, then the image for looks and the report for behaviour. In particular, the report says to keep a dark sidebar: ignore that and use a light one.

Borrow the image's style only. Do not copy the JobTrain name, its logo, company logos, the person's photo, the salary chart or the upgrade banner.

## 1. Inspect before coding
Find the framework, styling system, router, component library, icon set, API calls and current pages. Reply with a short plan and the list of files you will change. **Wait for my approval.**

## 2. Rules
- Use the existing stack. Ask before adding a dependency.
- Do not change backend, database, auth or API contracts.
- Keep every existing feature reachable. Redirect old routes.
- Use real data from the existing APIs. If data is missing, show an empty state. Never invent numbers in the UI. Sample data is allowed only in the existing demo mode and must be labelled.
- If the backend does not provide something below (match reason, run status, stop, retry, reject reason), leave that control out and list it in your summary.

## 3. Design tokens (approximate, taken by eye from the image)
Define as CSS variables or theme tokens. No hard-coded colours in components.
- Page `#F7F7F9`, surface `#FFFFFF`, border `#ECECF1`
- Text `#14122B`, muted text `#66667A`
- Primary `#4329D6`, primary soft `#EEF0FF`
- Featured gradient `linear-gradient(135deg, #4F6FE0, #0878C9)`; white text must pass 4.5:1
- Font: Plus Jakarta Sans (or Manrope). Sizes 12, 14, 16, 20, 28
- Radius: cards 16px, inputs and buttons 12px, chips full
- Spacing: 8px scale. Card padding 20px, section gap 32px
- Shadow: very soft, `0 8px 24px rgba(20,18,43,0.05)`

## 4. App shell
**Sidebar** (240px, white, right border), collapsible to a 72px icon rail with tooltips. Remember the choice.
- Dashboard
- JOB SEARCH: Opportunities, Applications
- REVIEW: Approvals (badge with pending count, hidden at 0)
- YOU: Profile
- Bottom: user name, sign out

Active item: primary soft background, primary text, small left bar, `aria-current="page"`.

**Merges**
- Match Analysis and Company Research become tabs on the opportunity detail page.
- Outreach & Approval and Autofill Review become two tabs in Approvals.
- Resume Upload moves into Profile.
- Onboarding becomes a dashboard checklist.

**Top bar:** page title and greeting on the left; search and avatar menu on the right. Add search only if it can work on existing data.

## 5. Dashboard
Order, top to bottom:
1. Demo mode banner (compact), only in demo mode.
2. **Needs your approval:** up to 3 cards showing type, company, role, a short preview and a Review button. "Review all" link.
3. **Top matches:** up to 3 gradient cards (one gradient for all) with role, company initial, chips, location, match score and one-line reason. Label demo scores as illustrative.
4. Two columns: **Agent activity** (status done, running or failed, time, expandable reason) and **Pipeline** (stage counts linking to the filtered tracker). No conversion percentages.

**New user** (no resume or no discovery yet): replace sections 2 and 3 with a checklist: upload resume, set preferences, run first discovery. Ticks come from real state. One primary button: "Discover Opportunities".

Remove the five equal KPI cards and all "Tracked in SQLite" style text.

## 6. Opportunities page
Left filter panel like the image: search, removable company chips, experience level, location, job type. Show only filters the data supports. Results on the right. On small screens the panel becomes a drawer.

## 7. Approval safety
Before sending, show recipient, subject, full body and attachments. Actions: Approve, Edit, Reject. No "Approve all". Never send without an explicit click.

## 8. States, responsive, accessibility
- Every data section needs loading skeleton, empty, and error with retry.
- 1280px+: full layout. 768 to 1279px: icon rail, 2-column cards. Below 768px: bottom bar (Home, Jobs, Approvals, Tracker, Profile), single column, sign out in the avatar menu.
- Keyboard reachable, visible focus, contrast AA, targets at least 24x24px.

## 9. Order of work (stop after each for my review)
1. Tokens and base components
2. Sidebar, top bar, routes, mobile bar
3. Dashboard, both user states
4. Approvals
5. Opportunities and filters

After each step: run the build and lint, open the app in the browser, take screenshots at 1440px and 390px, compare with the reference image, and fix differences in spacing, type and colour. Report what you changed, what you skipped and why.
