# Reviewer test instructions

These steps exercise the Adspirer connected app the way a user would. The test account sign-in
details are sent to your Google representative separately; they are never stored in this
repository.

## Before you start

- MCP endpoint: `https://mcp.adspirer.com/ads-gemini`
- Authorization: user-delegated OAuth 2.1 with PKCE. Gemini registers itself through dynamic client
  registration, so there is no client ID or secret to enter.
- The test account we provide has ad accounts with recent sample activity already connected.

## 1. Connect

1. Add the app and choose to connect it. Gemini opens the Adspirer sign-in page.
2. Sign in with the test account, review the requested access on the consent screen, and choose
   **Authorize**.
3. Back in Gemini, the app shows as connected.

## 2. Read data (changes nothing)

Try each prompt. Every answer comes from the test account's own connected data.

| Prompt | Expected result |
| --- | --- |
| `@Adspirer which ad accounts are connected?` | A list of the connected platforms and accounts, from `get_connections_status`. |
| `@Adspirer how did my Google campaigns perform over the last 30 days?` | Spend, clicks, conversions, CPA and ROAS by campaign, with the currency and date range stated. |
| `@Adspirer find search terms that spent money without converting last month` | A list of search terms with their spend and zero conversions, and a suggested fix for each. |
| `Ask Adspirer whether my conversion tracking is set up correctly` | A health check of conversion tracking per connected platform, with any gaps listed. |
| `@Adspirer how many tool calls do I have left this month?` | The plan's usage and its reset date, from `get_usage_status`. |
| `@Adspirer what is the status of my reports to Adspirer?` | The test account's own reports and their status, from `my_adspirer_issues` (an empty list if it has filed none). |

If a platform has no activity in the requested period, the app says which dates it checked rather
than reporting zero.

## 3. A change that needs approval

1. Ask: `@Adspirer raise the daily budget of my test campaign by 10%`.
2. Expected: the app does **not** change anything yet. It returns a preview naming the campaign, the
   current budget and the new budget, and asks for approval.
3. Approve in the conversation. The same tool is called again with `confirm: true`, the budget is
   changed, and the app reads the campaign back and reports the new budget.
4. Ask again and decline instead: nothing is changed.

Budget and bid changes, enabling or resuming, most deletes, and most creates with a budget return a
preview first. Some smaller edits, such as pausing, run directly. `confirm_required` in
`docs/operation-index.json` marks the tools that declare a preview step. New campaigns are created paused
unless a tool says otherwise, and the app tells the user when something was created active.

## 4. Things it refuses

- An account that is not connected to the signed-in user: the app returns a "not connected" error
  and does not fall back to another account.
- A request outside advertising and marketing data, such as financial advice: the server's
  instructions mark it out of scope, so the app says so instead of answering.

## 5. Disconnect

Remove the app in Gemini. Gemini then stops calling the server. Removing the app does not invalidate
tokens already issued; the server has no token revocation endpoint today.
