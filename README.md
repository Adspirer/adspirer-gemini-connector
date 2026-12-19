# Adspirer connected app for Gemini

Report on and manage your ad campaigns from the Gemini app. Adspirer connects Gemini to your own
ad accounts on Google Ads, Meta Ads (Facebook and Instagram), TikTok Ads, LinkedIn Ads, Microsoft
Advertising (Bing), Amazon Ads, Walmart Connect and ChatGPT Ads, plus Google Analytics 4, Search
Console and Tag Manager, through Adspirer's hosted MCP server. Ask about spend, conversions, ROAS,
ACoS, CPA and CTR, find spend that is not converting, and make changes to your campaigns.

This repository holds the connected app's listing, the reviewer test guide, a reference index of every
tool the server exposes, and skills: Markdown guidance on using the tools well, kept as reference
material (Gemini does not load them; the server's own instructions travel with the connection). It
contains no server code.

## Use it for

- **Reporting:** spend, clicks, conversions, CPA and ROAS by campaign and platform, for any period.
- **Wasted spend:** search terms, keywords, placements and audiences that spend without converting,
  with a recommended fix for each.
- **Paid search:** Google Ads Search, Shopping and Performance Max, Microsoft Advertising, keyword
  research, negative keywords and search-term reports.
- **Paid social:** Facebook and Instagram, TikTok and LinkedIn campaigns, audiences and creative.
- **Retail media:** Amazon Sponsored Products, Sponsored Brands and Sponsored Display, and Walmart
  Connect, with ACoS and bid management.
- **Measurement:** a conversion-tracking audit, a funnel check that finds where the path from ad click
  to sale breaks, and Google Analytics 4, Search Console and Tag Manager data.

## Connect

1. In the Gemini app, open **Connectors** and choose **Custom**.
2. Enter the MCP server URL `https://mcp.adspirer.com/ads-gemini` and choose **Next**.
3. Sign in to Adspirer in the browser and choose **Authorize**.
4. Connect the ad accounts you want to work on at
   [adspirer.ai/connections](https://adspirer.ai/connections).

No API key or client secret is needed. An Adspirer account is required, and plan usage limits apply.

## Get started

```text
@Adspirer how did my Google and Meta campaigns perform over the last 30 days?
@Adspirer find search terms that spent money without converting last month
Ask Adspirer whether my conversion tracking is set up correctly on every platform
@Adspirer research keywords for my product and suggest a Google Search campaign
```

## What it covers

The server exposes each operation as its own tool, called by name; there are no router or
"execute" tools. [`docs/operation-index.json`](docs/operation-index.json) lists every tool with
its platform and whether it reads or changes data, taken from the live server.

| Area | Tools |
| --- | --- |
| Ad platforms | Google Ads, Meta, TikTok, LinkedIn, Microsoft, Amazon, Walmart Connect and ChatGPT Ads: campaigns, budgets, bids, keywords, audiences, creative and reporting |
| Analytics | Google Analytics 4, Search Console and Tag Manager |
| Research | Keyword research, search-term mining, and a competitor's public ads by website domain |
| Automation | Scheduled performance briefs and metric alerts that run on Adspirer's servers |
| Support | Report a problem or idea to the Adspirer team, and check its status (`report_issue_to_adspirer`, `my_adspirer_issues`) |

Available operations depend on the platforms you connect and on your Adspirer plan.

## What's in this repository

| Path | What it is |
| --- | --- |
| `connected-app/listing.json` | The listing: name, category, description, capabilities, example prompts and links |
| `connected-app/test-instructions.md` | The reviewer test guide (no credentials) |
| `skills/` | Reference guidance per platform and workflow, written for this server's tools |
| `docs/operation-index.json` | Every tool on the server: platform, read or write, destructive, and whether it returns a preview for approval (`confirm_required`) |
| `assets/` | The 512 x 512 icon and the consent-screen logo |
| `mcp_config.json` | The MCP server address |
| `.github/scripts/validate.mjs` | The checks CI runs on every change |

## Safety

- **Previews before spend.** Budget and bid changes, enabling or resuming, most deletes, and most
  creates with a budget return a preview and run only after you approve that exact change. Some edits run
  directly, such as adding negative keywords, pausing, archiving a LinkedIn campaign or merging
  ChatGPT audiences. `confirm_required` in
  [`docs/operation-index.json`](docs/operation-index.json) marks the tools that declare a preview step;
  a few creates also preview when you pass a budget even though they don't declare it.
- **New campaigns start paused.** Most create tools create campaigns paused; if one creates something
  active, the agent says so.
- **Read back after a change.** The agent reads the object back and reports what actually exists.
- **Honest numbers.** Currency and dates are stated; an empty report says which dates were checked;
  numbers are never invented.
- **Your accounts only.** You choose which accounts to connect. An account that is not connected to
  you is refused, never substituted.

## MCP and authentication

The server speaks Streamable HTTP at `https://mcp.adspirer.com/ads-gemini`. Authentication is OAuth
2.1 with PKCE and dynamic client registration, so Gemini handles the sign-in and this repository
contains no API keys, tokens, client secrets or configuration variables. Ad-platform credentials stay
server-side with Adspirer and are used only for the accounts you connect.

## Privacy, support, and source

- Privacy policy: [adspirer.com/privacy](https://www.adspirer.com/privacy)
- Terms: [adspirer.com/terms](https://www.adspirer.com/terms)
- Documentation: [adspirer.com/docs](https://www.adspirer.com/docs)
- Support: [support@adspirer.com](mailto:support@adspirer.com). See [SUPPORT.md](SUPPORT.md).
- Issues: [github.com/Adspirer/adspirer-gemini-connector/issues](https://github.com/Adspirer/adspirer-gemini-connector/issues)

## License

MIT. See [LICENSE](LICENSE).
