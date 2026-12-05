# Week 5 — Manual Test Case Scenarios

Two scenarios, run **by hand** on the live app:
https://week-3-adhd-budgeting-app-three.vercel.app/

Each has its **BDD scenario** (Given / When / Then) and a **test case**
(pre-conditions, steps, expected result, actual result).

> If the app looks asleep, open the Supabase dashboard and click **Resume project** first.

---

## TC-1 — Park an item (Happy Path)

### BDD scenario

```
GIVEN I am a logged-in user of Park & Revisit
  AND I am on the items page
  AND the "Park an item" form is visible
WHEN I type a name in "What are you tempted to buy?" (e.g. "a new water bottle")
  AND I optionally paste a product link
  AND I click "Park it"
THEN the item is saved
  AND it appears in my list with the name I typed
  AND no error message is shown
```

### Test case

| Field | Detail |
|---|---|
| **Pre-conditions** | Logged in; on the `/items` page. |
| **Steps** | 1. Click **Add** to open the "Park an item" form (the form starts collapsed).<br>2. Type a name, e.g. `a new water bottle`.<br>3. (Optional) paste a link.<br>4. Click **Park it**. |
| **Expected Result** | The item appears in the list with the name typed; no error. |
| **Actual Result** | **Re-run by hand on 2026-12-04 (after the CI/CD changes were merged):** the form closed by itself, and "a new water bottle" appeared under **My list → Still deciding**. No error shown. Same result as the first run in November. |
| **Status** | ☑ **Pass**  ☐ Fail |

---

## TC-2 — Empty name is rejected (Negative Path)

### BDD scenario

```
GIVEN I am a logged-in user of Park & Revisit
  AND I am on the items page
  AND the name field ("What are you tempted to buy?") is empty
WHEN I click "Park it"
THEN the item is NOT saved
  AND a message "Please type what you want to park." is shown
  AND nothing is added to my list
```

### Test case

| Field | Detail |
|---|---|
| **Pre-conditions** | Logged in; on the `/items` page; "Park an item" form opened with **Add**. |
| **Steps** | **2a.** Leave the name field completely empty. Click **Park it**.<br>**2b.** Type only a few spaces in the name field. Click **Park it**. |
| **Expected Result** | Nothing is added, and a clear message asks you to type what you want to park. |
| **Actual Result** | **Re-run by hand on 2026-12-04.**<br>**2a (empty):** the browser's own pop-up "Please fill out this field." appeared under the name field. The form was not sent, so nothing was added.<br>**2b (spaces only):** the browser let it through, and the app showed its red message "Please type what you want to park." Nothing was added. |
| **Status** | ☑ **Pass**  ☐ Fail |

**Finding from the re-run:** the first version of this test case expected the
app's message for an empty name, but an empty name is actually stopped earlier
by the browser (the field is marked `required`). The app's own server check
only shows up when the name is spaces-only. Both layers protect the rule:

| Case | Which layer stopped it | What the user sees |
|---|---|---|
| Empty | Browser (client tier) | Browser pop-up "Please fill out this field." |
| Spaces only | Server (`createItem` trims the name, then checks it) | Red app message "Please type what you want to park." |

This matches the Week 6 pen test lesson: the browser check is helpful for
people, but only the server check is real protection.
