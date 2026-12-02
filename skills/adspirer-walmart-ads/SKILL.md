---
name: adspirer-walmart-ads
description: Create and manage Walmart Connect ads through Adspirer — Sponsored Products (auto and manual targeting), keywords, placements, brand assets and video, with search-term and keyword performance, item recommendations and ACoS. Use for anything on Walmart Advertising / Walmart Connect.
---

# Walmart Connect Ads

Every Walmart operation is its own tool, called by name (`list_walmart_advertisers`,
`create_walmart_campaign`, `get_walmart_search_term_performance`, …). Follow `adspirer-mcp` for the
call contract — read a tool's exact parameters with `get_tool_schema` before you call it; it's free.

Account parameter: `advertiser_id`, as a **string**. An advertiser is a Walmart seller/supplier
account; a 1P (supplier) and a 3P (marketplace seller) account are different advertisers.
`list_walmart_advertisers` enumerates them — get this right first or you will report the wrong
account's numbers.

Budgets and bids are **plain-decimal USD** (e.g. `50` for $50, not cents). Daily-budget minimums are
enforced per advertiser type: **1P minimum $50/day, 3P minimum $10/day**.

## What you can run

- **Sponsored Products** (`create_walmart_campaign` → `create_walmart_ad_group` →
  `create_walmart_ad_item`) — your items in Walmart search and browse results. Where to start.
- **Keywords** (`create_walmart_keyword`, `create_walmart_negative_keyword`) on a manual campaign;
  **placements** and **platform multipliers** (`set_walmart_placements`,
  `set_walmart_placement_multipliers`, `set_walmart_platform_multipliers`) to bias bids by
  placement (search vs browse) and platform (app vs desktop).
- **Brand assets + video** (`create_walmart_brand_asset`, `upload_walmart_video` →
  `complete_walmart_video_upload` → `attach_walmart_video`) for richer creative; some assets go
  through a review step (`submit_walmart_review`).

## Hierarchy

Campaign → ad group → ad item → keywords. Each level carries its parent's id. Keywords and negative
keywords attach to the **ad group**.

`create_walmart_campaign` creates campaigns **paused** by default; don't pass another status at
creation. Enable them (via `update_walmart_campaign`, setting status) only
after the user reviews — enabling starts real spend.

## Start with automatic targeting

For a new item, automatic targeting lets Walmart discover which search terms convert. Run it,
pull `get_walmart_search_term_performance`, then promote the winners into a manual campaign as
keywords (`create_walmart_keyword`) and add the losers as negatives. Jumping straight to manual
means guessing what shoppers type.

## ACoS is the number that matters

Advertising Cost of Sale = spend ÷ attributed sales. Read it from
`get_walmart_keyword_performance` / `get_walmart_ad_item_performance` / `walmart_stats`. Pull the
search-term report before adding or cutting keywords — don't guess.

## Useful reads

`get_walmart_keyword_recommendations` and `get_walmart_item_recommendations` for suggestions;
`walmart_keyword_suggestions` / `walmart_keyword_analytics` for keyword research;
`get_walmart_out_of_budget` to find campaigns capped by budget; `get_walmart_catalog_insights` and
`get_walmart_search_trends` for demand signals.
