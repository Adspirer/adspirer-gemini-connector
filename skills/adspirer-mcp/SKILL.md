---
name: adspirer-mcp
description: How to call the Adspirer Ads connector correctly — it exposes every ad operation as its own top-level tool (no routers, no two-step). Covers get_tool_schema as the way to read a tool's exact parameters before calling it, per-platform account IDs, quota rules, and the budget unit (every platform takes the account's own currency as a decimal — never cents). Load this before making any Adspirer tool call.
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
`get_connections_status`, `list_connected_accounts`, and `get_usage_status`.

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

## When something fails

Read `references/error-catalog.md` for the known error codes and their fixes before retrying
anything. Retrying an invalid call unchanged will fail the same way — read the error (it usually
names the field), or `get_tool_schema` the tool, then fix the call.
