# Domain Layer Security Research Report

Slides for this report: `domain-layer-security-slides.pdf` in this folder. Pen test it draws on: `pentest-report.md` in this folder.

## Introduction

Every app has rules. A shopping site says a quantity cannot be negative. A bank says you cannot send more money than you have. My app, Park and Revisit, says an item must have a name and a decision can only be buy, let go, or still deciding. These rules are called business rules, and the part of the software that holds them is called the Domain layer.

This report looks at how attackers break business rules, why these rules are hard to protect, and how teams can protect them using guidance from OWASP. Business rule attacks are different from classic attacks like SQL injection. The attacker does not need special tools or broken code. They use the app the way it was built, but in a way the designer did not expect. Because of this, automatic scanners usually miss these problems, and a person has to think like an attacker to find them.

I chose the Domain layer because I tested it in my own pen test of Park and Revisit. Tests 11 to 13 in that pen test checked a very long item name, a fake decision value, and a revisit date in the past. Two of the three failed. I use those real results as examples throughout this report.

## Layer

### What happens at this layer

Software is often split into layers. The Presentation layer is what people see. The Service layer receives requests and decides what to call. The Data Source layer talks to the database, and the Database layer stores the data. The Domain layer sits in the middle. It answers one question: is this action allowed, and does this data make sense?

The Domain layer holds rules like these:

- What makes a valid record, such as "a name is required and has at most 200 characters"
- Which values are allowed, such as "a decision is buy, let go, or still deciding"
- Which states an item can move between, and in what order, such as "an order must be paid before it is shipped"
- Limits, such as "a coupon can be used once" or "a person can try to sign in five times"
- Calculations, such as totals, discounts, and dates

In Park and Revisit the Domain rules live in `src/app/items/actions.ts`. For example, `createItem` refuses an empty name, and `setDecision` refuses any decision that is not in its allowed list.

### What parts of the network are involved

A business rule can be checked in three places, which match the three network tiers.

1. The client tier is the browser. A form can block a bad value before it is sent, for example with a `min` date on a date picker. This is helpful for people, but the browser belongs to the user, so an attacker can change or skip anything there.
2. The server tier is code that runs on the server, like a Next.js server action on Vercel. The user cannot change this code, so this is the first place a rule can truly be enforced.
3. The database tier can also enforce rules with check constraints, unique keys, and row level security. These rules hold even if the server code has a bug.

Every action travels from the browser to the server as an HTTP request. The line between the browser and the server is called a trust boundary. Anything that crosses it, including hidden form fields, cookies, and URL values, must be treated as if an attacker wrote it.

## Vulnerabilities

Below are the main ways attackers break the Domain layer. For each one I describe how the attacker gets in and what can go wrong. The names in brackets come from the OWASP Web Security Testing Guide, section 4.10, Business Logic Testing.

### 1 Rules that only live in the browser (trust boundary violation)

How attackers get in. The browser blocks a bad value, but the server does not check it again. The attacker opens the browser developer tools, removes the check, and sends the value anyway. They can also send the request directly with a tool like curl or an intercepting proxy, which skips the page completely.

Consequences. The app stores data that breaks its own rules. In a store this could mean a negative quantity that creates a refund. In a booking site it could mean a booking in the past.

Example from my pen test (F15). The date picker would not let me choose a past date. When I changed its `min` value in the Elements tab, the server saved a revisit date of 2021-01-18. The rule only existed in the browser.

### 2 Tampering with hidden fields and request values (integrity checks, BUSL-03)

How attackers get in. Many forms send values the user never sees, such as a hidden field, a disabled drop-down, or a price stored in the page. These look locked, but they are only locked inside the browser. The attacker edits them before the request is sent.

Consequences. The attacker can change a price, a role, a status, or the ID of the record being changed.

Example from my pen test (F14, a pass). Each decision button sends its value in a hidden field. I changed the value to `free_money`. The server checked it against its allowed list and refused it. When I sent the same value straight to the database, a check constraint refused it with error 23514. This is the safe pattern.

### 3 Missing data validation (business logic data validation, BUSL-01)

How attackers get in. The app checks that a value exists, but not that it is reasonable. The attacker sends a huge text, a negative number, a date far in the future, a wrong type, or a value in the wrong format.

Consequences. Wasted storage and higher hosting costs, a broken layout, slow pages, and in some cases a denial of service where the app stops working for everyone.

Example from my pen test (F13). I saved an item name with 5000 letters. The database stored all 5000. The card grew wider than the page and pushed my other item off the screen, so it looked like it was gone. Nothing in the form, the server, or the database limited the length.

### 4 Mass assignment

How attackers get in. Some code takes every field in a request and saves it, instead of picking the fields it expects. The attacker adds an extra field, such as `role=admin`, `user_id` of another person, or `price=0`.

Consequences. The attacker gives themselves powers or changes data they should not touch.

In Park and Revisit, `createItem` builds the record field by field and takes `user_id` from the signed in session, not from the form. This is the right pattern. OWASP calls it an allowlist of writable fields.

### 5 Skipping steps in a workflow (circumvention of workflows, BUSL-06)

How attackers get in. A process is meant to happen in order, such as cart, then payment, then confirmation. The attacker jumps straight to the last step, repeats a step, or goes backwards.

Consequences. Free orders, skipped approvals, or records in a state that should be impossible.

In my app this matters for the planned change that splits "buy" into "ready to buy" and "bought". The team must decide which moves between states are allowed, and the server must enforce them.

### 6 Using a feature too many times (limits on function use, BUSL-05, and misuse, BUSL-07)

How attackers get in. A feature has no limit on how often it can be used. The attacker repeats it with a script, such as using a coupon many times, creating thousands of records, or guessing passwords.

Consequences. Money loss, spam, stolen accounts, and high costs.

Related pen test result (F12). I tried a wrong password 35 times with no block, and the correct password worked on try 36. Sign in limits are a business rule too.

### 7 Timing and race conditions (process timing, BUSL-04)

How attackers get in. Two requests arrive at almost the same moment. Both pass the check before either one saves. For example, two people redeem the last gift card balance at once, or one person double clicks "pay".

Consequences. Spending the same money twice, selling more items than exist, or duplicate records.

### 8 Breaking ownership rules (authorization in business logic)

How attackers get in. The app checks that a person is signed in, but not that the record belongs to them. The attacker changes an ID in the request to someone else's record. This is often called an insecure direct object reference.

Consequences. Reading, changing, or deleting another person's data. This is usually the most serious kind of business logic bug.

Example from my pen test (F1, a pass). User B tried to update and delete user A's item. Row level security in Supabase returned no rows, and the item did not change.

### 9 Bad values that turn into code later (injection through stored data)

How attackers get in. A Domain rule accepts a value that is harmless when saved but dangerous when shown, such as a link that starts with `javascript:`. When another screen shows it, the browser may run it.

Consequences. Stolen sessions or actions taken in the victim's name, which is called cross site scripting.

Example from my pen test (F7). The app saved a `javascript:` link. React 19 blocked it when clicked, but the Domain layer itself accepted it.

### 10 Files (unexpected and malicious file uploads, BUSL-08 and BUSL-09)

How attackers get in. A feature accepts a file, and the rules about file type and size are weak. The attacker uploads a script, a huge file, or a file with a fake extension.

Consequences. Code running on the server, malware shared with other users, or a full disk.

Park and Revisit has no uploads today. A planned feature that reads product images from links would add a related risk called server side request forgery, where the attacker gives the server an internal address to visit. The rules for that feature must be designed with this in mind.

### 11 Error messages that reveal rules or data

How attackers get in. A rule fails and the error message says too much, such as "this email is already registered" or a full database error.

Consequences. The attacker learns which accounts exist or how the system is built, which helps the next attack.

Example from my pen test (F9). The sign up page showed "User already registered", which tells anyone that an email has an account.

## Challenges of Securing This Layer

### Every app has its own rules

SQL injection looks the same in every app, so scanners can find it. Business rules are unique. A scanner does not know that a revisit date should not be in the past, or that a coupon should only work once. Finding these problems needs a person who understands both the product and how attackers think.

### Rules are spread across tiers and drift apart

A rule might be written in the browser, again on the server, and again in the database. Over time one copy changes and the others do not. Teams often add a check to the form, see it working, and believe the rule is enforced. My pen test found exactly this. The date rule existed in the browser only, and the name rule existed nowhere.

### Changing a rule means changing every place

When a rule changes, every place that enforces it must change too. For example, adding a new decision value called "bought" to my app needs a database change and a server change. If only one is updated, the new value is refused like an attack, or worse, an old safety check is removed by mistake.

### Product and engineering own different halves

Product managers and designers decide the rules, often in user stories. Developers write the code. Rules about what should not happen are often left out of user stories, because stories describe the happy path. If nobody writes "a person cannot set a revisit date in the past", nobody builds it.

### Edge cases are hard to see

Rules about time, money, and counts have many edge cases. "Today" depends on the time zone, and my app runs on servers in UTC while people use it in their own time zone. Rounding, empty values, very large values, and two requests at the same moment can all break a rule that looked simple.

### Hidden does not mean safe

Hidden fields, disabled buttons, and greyed out calendar days feel locked. They are not. While testing, I first believed the browser was protecting the hidden decision field because I could not see it. It was not. The server was.

## How to Fix The Vulnerabilities

### 1 Write the rules down, including what must not happen

Product and engineering should write each rule as an acceptance criterion and as an abuse case. An abuse case describes what an attacker might try, such as "When someone sends a decision that is not on the list, then nothing changes." OWASP's Abuse Case and Threat Modeling cheat sheets give simple ways to do this during design, before code is written. This is the main idea behind Insecure Design in the OWASP Top 10, which is A04 in the 2021 list and A06 in the 2025 list.

### 2 Enforce every rule on the server

Browser checks are for helping people fix mistakes quickly. They are not security. Every rule must be checked again on the server, using an allowlist where possible. Following the OWASP Input Validation cheat sheet, check:

- Type, such as text, number, or date
- Length, with a minimum and a maximum
- Range, such as "today or later" or "between 1 and 10"
- Allowed values, such as a fixed list of decisions
- Format, such as a link that must start with http or https

### 3 Add the same rules to the database

Database constraints are a second gate. If the server code has a bug or another tool writes to the database, the database still refuses bad data. In my app the decision check constraint is what stopped `free_money` when I skipped the server. This idea of several layers of protection is called defense in depth.

### 4 Never trust values from the client

Treat hidden fields, cookies, and URL values as attacker input. Keep important values on the server, such as prices, roles, and owners, and look them up instead of reading them from the request. Take the user ID from the signed in session. Save only the fields you expect, which the OWASP Mass Assignment cheat sheet calls an allowlist of writable fields.

### 5 Model states and allowed moves

List every state a record can be in and every move that is allowed between states. Check the current state on the server before each change. Refuse any move that is not on the list.

### 6 Add limits

Limit how often a feature can be used per person and per time window. Limit how many records a person can create and how big each one can be. For sign in, use rate limits or a CAPTCHA.

### 7 Make important changes atomic

For money, counts, and one time actions, do the check and the change in one database transaction, or use a unique constraint, so two requests at the same moment cannot both succeed.

### 8 Check ownership on every request

For every read, change, or delete, confirm the record belongs to the person asking. Row level security in the database, as used in my app, is a strong way to do this because it applies to every query.

### 9 Make safe output and safe errors

Validate values like links before saving them, and encode text when showing it. Show people short, friendly error messages that do not reveal accounts or system details. Log the full details privately for the team.

### 10 Test the rules like an attacker

Write automatic tests for each rule, including the abuse cases. Add BDD scenarios so product and engineering agree on behavior. During a pen test, use the browser developer tools to remove browser checks and edit hidden fields, then check the database to see what was really saved. Screenshots alone are not enough proof, because the page can look unchanged while the data has changed.

### A checklist for product and development teams

- Every user story has at least one abuse case
- Every rule is enforced on the server, not only in the browser
- Important rules also have a database constraint
- No important value is read from a hidden field
- Text has a maximum length, numbers and dates have a range
- States and allowed moves are written down and enforced
- Features that cost money or create data have limits
- Every request checks ownership
- Error messages are friendly and reveal nothing private
- Rules are covered by automatic tests and retested after every change

## Sources

- [OWASP Web Security Testing Guide, Business Logic Testing](https://owasp.org/www-project-web-security-testing-guide/stable/4-Web_Application_Security_Testing/10-Business_Logic_Testing/)
- [OWASP WSTG, Test Business Logic Data Validation](https://owasp.org/www-project-web-security-testing-guide/latest/4-Web_Application_Security_Testing/10-Business_Logic_Testing/01-Test_Business_Logic_Data_Validation)
- [OWASP WSTG, Test Integrity Checks](https://owasp.org/www-project-web-security-testing-guide/latest/4-Web_Application_Security_Testing/10-Business_Logic_Testing/03-Test_Integrity_Checks)
- [OWASP Business Logic Security Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Business_Logic_Security_Cheat_Sheet.html)
- [OWASP Input Validation Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html)
- [OWASP Mass Assignment Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Mass_Assignment_Cheat_Sheet.html)
- [OWASP Abuse Case Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Abuse_Case_Cheat_Sheet.html)
- [OWASP Threat Modeling Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html)
- [OWASP Top 10 2025, A06 Insecure Design](https://top10.owasp.org/2025/A06_2025-Insecure_Design/)
- Park and Revisit PenTest Report, `pentest-report.md` in this folder
