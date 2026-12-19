---
name: adspirer-mcp
description: How to call the Adspirer Ads connector correctly — it exposes every ad operation as its own top-level tool (no routers, no two-step). Covers get_tool_schema as the way to read a tool's exact parameters before calling it, per-platform account IDs, quota rules, and the budget unit (every platform takes the account's own currency as a decimal — never cents), and reporting a problem or idea to the Adspirer team (report_issue_to_adspirer, my_adspirer_issues). Load this before making any Adspirer tool call.
---

# Calling the Adspirer Ads connector

Adspirer Ads is a **flat connector**: every ad operation is its own top-level tool, called by its
own name. There are **no routers** and there is **no `list_tools` / `action` / two-step** — if a
tool is in your tool list, call it directly. Read this before your first tool call.

## The shape of the surface

There are roughly **740 tools**, named for exactly what they do: `list_meta_campaigns`,
`get_campaign_performance`, `create_search_campaign`, `add_tiktok_ad_group`,
`analyze_amazon_wasted_spend`, and so on. Tools for Meta, TikTok, LinkedIn, Microsoft, Amazon,
Walmart and ChatGPT Ads carry the platform in the name; Google Ads tools have no prefix. Display is split: the
`create_display_*` and `list_display_*` tools (and `update_display_campaign`,
`update_display_ad_group`, `update_display_itemset`, `display_stats`) are Walmart Display; the
`add_display_*`, `get_display_*` and other `update_display_*` / `remove_display_*` tools are Google. You call the tool directly:

```json
{
  "name": "list_tiktok_campaigns",
  "arguments": { "advertiser_id": "<advertiser id from get_connections_status>" }
}
```

A few tools are platform-neutral and the ones to reach for first:

| Tool | Use it for |
|---|---|
| `start_here` | New or unsure user. Returns a getting-started guide. Free. |
| `get_tool_schema` | The exact parameters for any tool, before you call it. Free. |
| `get_connections_status` | Which ad accounts are connected, and their health. Free. |
| `get_usage_status` | Tool calls used and left this period, and when it resets. Free. |
| `list_connected_accounts` | Every connected account across platforms. Free. |
| `activate_ad_accounts` | Change which account is active. |
| `get_campaign_performance` | Google Ads performance report. |
| `get_meta_campaign_performance` | Meta (Facebook/Instagram) performance report. |
| `audit_conversion_tracking` | Conversion-tracking health across platforms. |
| `diagnose_funnel` | "Why aren't my ads selling?" Checks the funnel in order, stops at the first broken step. |
| `competitor_ads_research` | A competitor's live ads, by website domain (ask for the domain; never guess it). |
| `report_issue_to_adspirer` | Report a problem, feedback, or a proposal to the Adspirer team. Free. |
| `my_adspirer_issues` | The user's own reports to Adspirer and their status. Free. |

## get_tool_schema — the one habit that keeps calls correct

The tools carry real, specific parameters, and the fastest way to get a call right the first time
is to read the schema before you send it. `get_tool_schema` returns a tool's exact parameter
names, types, which are required, and the allowed values — and it is **free and instant**.

**Use it like this:**

- **Before any write, and before any read you haven't called before**, pass the tool name(s) to
  `get_tool_schema` and build the arguments from what it returns. Don't guess a parameter name or
  an enum value.
- **Batch it.** `get_tool_schema` takes one name or a list, so when a task spans several tools
  (create a campaign, add an ad set, add an ad), ask for all of them in one call and read them
  together before you start.
- **It is free.** It never counts against the user's quota, so there is never a reason to skip it
  to save calls or to guess instead.
- **If a parameter is rejected**, read the error; it names the field. Fix it from there.

If you don't know *which* tool does a job, the names are descriptive — scan your tool list for the
platform + verb (`create_…`, `list_…`, `analyze_…`, `update_…`). When in doubt, `get_tool_schema`
the closest-looking candidates and compare.

### The flow

1. Know the task and the platform.
2. `get_tool_schema` the tool (or tools) you intend to call — read the required params and enums.
3. Call the tool directly by name with arguments that match the schema.
4. For a write, read the object back (a `list_…` or `get_…` tool) and confirm it landed.

## Budgets: the unit is the same everywhere, and it is NOT cents

This is the single most common and most expensive error. **Read this before you send a budget.**

| Platform | Unit | `$50/day` becomes |
|---|---|---|
| Google Ads | account currency (decimal) | `50.0` |
| Meta Ads | account currency (decimal) | `50.0` |
| TikTok Ads | account currency (decimal) | `50.0` |
| LinkedIn Ads | account currency (decimal) | `50.0` |
| Amazon Ads | account currency (decimal) | `50.0` |
| ChatGPT Ads | account currency (decimal) | `50.0` |
| Microsoft Advertising | account currency (decimal) | `50.0` |
| Walmart Connect | US dollars (decimal) | `50.0` |

**Every platform takes the budget in the account's own currency as a plain decimal — never cents,
never multiplied by anything.** For `$20/day` send `20`, for `$50/day` send `50`. The tools convert
to each platform's internal unit for you; if you send `2000` meaning `$20` you will book
**`$2,000/day`** — a 100× overspend. Never convert the user's currency to USD; send the number in
the account's own currency, and read the created campaign back to confirm it.

## Accounts

One connected account is selected automatically. With two or more *active* accounts you must name
one — the call fails with a `multi_account` error that lists them.

The parameter name differs per platform:

| Platform | Parameter |
|---|---|
| Google Ads | `customer_id` |
| Meta Ads | `ad_account_id` |
| TikTok Ads | `advertiser_id` |
| LinkedIn Ads | `account_id` |
| Amazon Ads | `profile_id` |
| ChatGPT Ads | `account_id` |
| Microsoft Advertising | `account_id` (from `list_microsoft_accounts`; `customer_id` is accepted as an alias) |
| Walmart Connect | `advertiser_id` (from `list_walmart_advertisers`) |

Send IDs as **strings**, not numbers. Naming an account the user has not connected returns a "not connected" error —
it never quietly falls back to another account, so don't retry without the id.
Use `get_connections_status` or `list_connected_accounts` to see what is connected.

## Quota

Most tool calls count toward the user's monthly allowance of tool calls.

**Free, call these as much as you need:** `get_tool_schema`, `start_here`,
`get_connections_status`, `list_connected_accounts`, `get_usage_status`, `report_issue_to_adspirer`,
and `my_adspirer_issues`.

Because reading a schema is free, there is never a reason to guess a tool name or a parameter to
save calls.

If a call is refused because the user's allowance is used up, tell the user plainly that they've
reached their limit for this period and when it resets (`get_usage_status` shows both). Don't work
around it, don't switch to another tool to get the same data, and never invent the numbers.

## Tools for services the user hasn't connected

The ad-platform tools and the Google Analytics, Search Console and Tag Manager tools are listed even
before the user connects that service. Calling one that isn't connected
returns a message asking the user to connect it. Relay that and point them at
`https://adspirer.ai/connections`; don't treat it as an error to retry.

## Report a problem or idea to Adspirer

Two platform-neutral tools let the user reach the Adspirer team without leaving the chat. Both are
free.

| Tool | What it does |
|---|---|
| `report_issue_to_adspirer` | Files a problem, feedback, or a proposal with the Adspirer team. Returns a reference: ADS- followed by 26 characters. |
| `my_adspirer_issues` | With no arguments: the user's reports and their status, 20 at a time (`page` for more). With `reference` set to an ADS-... reference: that report's detail, its status history, and notes from the Adspirer team. |

**When to use them:**

- A tool keeps failing, or keeps returning results that are clearly wrong.
- The user wants a feature, or has feedback about Adspirer.
- The user asks "what happened to my report?" or mentions an ADS-... reference: call
  `my_adspirer_issues`.
- After an error you cannot explain, **offer** to file a report. Ask first. Never file one
  silently, and never file one the user said no to.

**Filing a report.** `kind` (problem, feedback, or proposal), `title` (one line, up to 120
characters), and `summary` are required. Then fill in every field you can from the conversation, so
the team does not have to come back with questions:

| Field | What goes in it |
|---|---|
| `trying_to_do` | What the user was trying to do |
| `what_happened` | What actually happened |
| `expected` | What the user expected instead |
| `steps` | Steps to reproduce, if known |
| `error_text` | The exact error text, copied, not paraphrased |
| `tool_names` | The Adspirer tools involved (up to 10) |
| `platform` | google_ads, meta_ads, tiktok_ads, linkedin_ads, amazon_ads, microsoft_ads, walmart_ads, chatgpt_ads, reddit_ads, analytics, or other |
| `chat_extract` | A short extract of the relevant part of the chat |
| `related_reference` | The user's earlier ADS-... reference, if this repeats it |

Show the user a short summary of what you will send, then file it. Reports are text only: no files
or screenshots. If the user describes a screenshot, put what it shows into `what_happened`.
`report_issue_to_adspirer` is marked as a write, so Gemini may ask the user to approve the call; it
changes nothing in any ad account.

**After filing.** Give the user the ADS-... reference and tell them they can ask you for its status
at any time. A related report from the same user is added to their earlier report instead of
opening a new one. The status reads Received, Investigating, Fix in progress, Planned, Fixed, or
Closed, and the Adspirer team may add notes the user can read through `my_adspirer_issues`.

**Rules:**

- Never put passwords, API keys or tokens, 2FA codes, or card numbers in a report. Leave out
  anything the user does not want shared.
- Never promise a fix or a date. Say the team has the report and the user can check its status.
- There are daily limits on how many reports an account can file. If a filing is refused, show
  the message and don't retry it in a loop.
- The Adspirer account must be fully set up at `https://adspirer.ai` before it can file.

## When something fails

Read `references/error-catalog.md` for the known error codes and their fixes before retrying
anything. Retrying an invalid call unchanged will fail the same way — read the error (it usually
names the field), or `get_tool_schema` the tool, then fix the call.

If a tool keeps failing for a reason the catalog does not explain, tell the user what failed and
offer to report it with `report_issue_to_adspirer` (see above). File only after they say yes.
