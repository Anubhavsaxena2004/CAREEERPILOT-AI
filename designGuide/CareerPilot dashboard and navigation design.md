# Make CareerPilot open on your next decision

Keep the dark left sidebar, cut it from **10 flat items to five grouped destinations**, add a slim top bar, and turn "Mission Control" from a scoreboard into a to-do screen. Before the first run it should show a setup checklist and one "Discover Opportunities" button. After data exists it should lead with pending approvals, then agent activity, then a compact pipeline. Five equal cards reading 0 tell a new user neither what matters nor what to do. An agent that contacts employers also has to show what it did, why, and what it will send before it sends it. This is a design recommendation built on published guidelines; it has not been tested with CareerPilot users.

## Five destinations beat ten flat items

A sidebar is the right choice. NN/g notes that vertical navigation holds many categories without crowding, and that going past 7 to 9 is workable with planning ([NN/g](https://www.nngroup.com/articles/vertical-nav/)). So ten items is not a fault in itself. The problem is that they are flat and mix four kinds of thing: places you return to, steps about one job, review queues and one-time setup.

| Current item | Proposed home |
|---|---|
| Dashboard | **Dashboard** |
| Opportunities | **Opportunities** (group: Job search) |
| Match Analysis, Company Research | Tabs on a job's detail page |
| Application Tracker | **Applications** (group: Job search) |
| Outreach & Approval, Autofill Review | **Approvals**, two tabs, one badge (group: Review) |
| Candidate Profile, Resume Upload | **Profile** (group: You) |
| Onboarding | Dashboard checklist; gone once complete |

Badge only Approvals, and hide the badge at zero; Apple advises reserving badges for critical information ([Apple HIG](https://developer.apple.com/design/human-interface-guidelines/tab-bars.md)). Keep text labels visible, since NN/g advises against icon-only navigation for occasionally used sites ([NN/g](https://www.nngroup.com/articles/vertical-nav/)).

A top navbar alone would crowd long labels, so use the top bar only for the page title, search and the account menu, without repeating sidebar links. Don't hide desktop navigation behind a hamburger: in NN/g's 2016 study of content websites, hidden navigation cut discoverability by **more than 20%** ([NN/g](https://www.nngroup.com/articles/hamburger-menus/)). On phones, the five destinations fit a labelled bottom bar (Home, Jobs, Approvals, Tracker, Profile), with account in the top bar.

```text
DESKTOP SHELL
+--------------------+--------------------------------------------------+
| CareerPilot AI     | Dashboard               [Search]  [Account v]    |
|                    +--------------------------------------------------+
| > Dashboard        |                                                  |
|                    |                 page content                     |
| JOB SEARCH         |                                                  |
|   Opportunities    |                                                  |
|   Applications     |                                                  |
|                    |                                                  |
| REVIEW             |                                                  |
|   Approvals    (3) |                                                  |
|                    |                                                  |
| YOU                |                                                  |
|   Profile          |                                                  |
+--------------------+--------------------------------------------------+

PHONE BOTTOM BAR
[ Home ]  [ Jobs ]  [ Approvals (3) ]  [ Tracker ]  [ Profile ]
```

Mark the active item with more than colour, set `aria-current="page"` inside a labelled `<nav>` ([W3C](https://w3.org/WAI/tutorials/menus/structure/)), and keep touch targets at least **24×24 CSS px** ([WCAG 2.2](https://w3.org/WAI/standards-guidelines/wcag/new-in-22/)). Check the contrast of muted text on the dark background.

## The dashboard needs two states, not five zeros

For a first-time user, replace the KPI row with a checklist. Shopify recommends at most five onboarding steps that tick themselves off and show progress ([Shopify](https://shopify.dev/docs/apps/design/user-experience/onboarding)). IBM's Carbon system says an empty state should explain what will appear and offer a next step, in plain language ([Carbon](https://carbondesignsystem.com/patterns/empty-states-pattern/)). That also rules out developer wording such as "Tracked in SQLite".

```text
FIRST RUN
[ DEMO MODE: <say whether data is sample and whether anything is sent> ]

Get your first matches                                    1 of 4 done
  [x] Create account
  [ ] Upload resume
  [ ] Set role, location and internship/job preferences
  [ ] Run first discovery         [ Discover Opportunities ]  <- only primary

Approvals                             Agent activity
Drafts will wait here.                Nothing has run yet. The agent will
Nothing is sent until you approve.    find and match jobs, then draft outreach.
```

```text
AFTER DATA EXISTS
[ DEMO MODE banner ]

NEEDS YOU (3)                                          [ Review all ]
  Outreach  | Frontend Intern, Company A | why matched | [ Review ]
  Outreach  | SDE Intern, Company B      | why matched | [ Review ]
  Autofill  | Web Intern, Company C      | 2 fields    | [ Review ]

AGENT ACTIVITY                        NEXT UP
  Done     Found 12 jobs   [why]        Follow up: Company D (today)
  Running  Researching Co. E  [Stop]    Interview: Company F (Fri)
  Failed   Autofill, Co. G  [Retry]

PIPELINE   Discovered 42 > Applied 9 > Interview 2 > Offer 0
           (click a stage to open the filtered list)
```

All names and numbers above are placeholders, and the statement that nothing is sent without approval belongs in the UI only if the backend enforces it.

The pipeline row replaces the card wall because these are stages, and NN/g finds length and position easier to judge than pies or gauges ([NN/g](https://www.nngroup.com/articles/dashboards-preattentive/)). Teal already uses a clickable stage funnel as a filter ([Teal](https://help.tealhq.com/en/articles/9524944-exploring-the-dashboard)). Check the data first: "Emails sent" and "Total applications" may not be subsets of one another, so don't show conversion percentages until each stage is defined. Pending approvals is a work queue, which is why it sits at the top and not in the funnel.

## Approval is the screen that earns trust

Microsoft's human-AI guidelines ask products to show what the system can do, explain why it acted, and support easy correction, dismissal and global control ([Microsoft Research](https://www.microsoft.com/en-us/research/blog/guidelines-for-human-ai-interaction-design/)). For CareerPilot, each approval should show the recipient, company, full subject and body, attachments and the reason this job was chosen. Offer **Approve, Edit and Reject**, the core decisions in LangChain's human-in-the-loop model ([LangChain](https://docs.langchain.com/oss/python/langchain/human-in-the-loop.md)), and let a rejection reason feed back to the agent. Label the final button with its effect, such as "Send email to hr@company.com".

Skip a one-click "Approve all". Anthropic reports that its coding-agent users approve **93% of permission prompts** and links this to approval fatigue ([Anthropic](https://anthropic.com/engineering/claude-code-auto-mode)). That evidence comes from coding, not job outreach, but an email to an employer cannot be unsent. Ask for approval only on outbound or irreversible actions, so searching and drafting don't flood the queue. In the activity feed, use plain statuses, timestamps, an expandable "why" and a visible stop control.

## Ten visual references, each with one thing to copy

These pages were checked as text only; **no screenshot was viewed**, so open them and judge the look yourself.

| Reference | Copy | Avoid |
|---|---|---|
| [shadcn sidebar blocks](https://ui.shadcn.com/blocks/sidebar) | sidebar-02 grouping, 07 icon collapse | Nested and dual sidebars |
| [shadcn Sidebar docs](https://ui.shadcn.com/docs/components/radix/sidebar) | Badges, mobile drawer | Collapsing your main group |
| [Shopify homepage template](https://shopify.dev/docs/api/app-home/patterns/templates/homepage) | Setup guide, then clickable metrics | News and upsell blocks |
| [shadcn dashboard-01](https://ui.shadcn.com/blocks) | Shell, cards, table | A large chart as the hero |
| [Huntr job board](https://help.huntr.co/en/articles/13413245-the-job-board) | Five-column tracker with a Move button | Crowded cards |
| [Teal stage guidance](https://help.tealhq.com/en/articles/9530119-job-tracker-guidance) | Next steps per stage | Long static advice |
| [Linear Triage](https://linear.app/docs/triage) | Fast accept, decline, snooze | Issue-tracker jargon |
| [LangChain Agent Inbox](https://github.com/langchain-ai/agent-inbox) (archived) | Accept and edit flow | Raw JSON; depending on its code |
| [Shopify empty state](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/empty-state) | Heading plus one primary action | Vague "No data" |
| [Tremor onboarding blocks](https://blocks.tremor.so/blocks/onboarding-feed) | Checklist and activity timeline | Sample developer content |

For navigation screenshots of good and bad sidebars, also see [NN/g's vertical navigation article](https://www.nngroup.com/articles/vertical-nav/) and [Simplify's dashboard help](https://help.simplify.jobs/en/articles/6390631-navigating-your-dashboard). If the app uses React and Tailwind, the shadcn sidebar is the shortest route.

## Conclusion

Build in this order: regroup the sidebar, design the first-run dashboard, then rebuild the approval screen, and leave charts and a command palette until there is data to justify them. The biggest open risk is that the five-item grouping is untested. Ask three to five students to find a company's research, fix a resume and approve an email. If they hunt for Company Research inside a job, give it a clearer entry point before restoring it to the sidebar.
