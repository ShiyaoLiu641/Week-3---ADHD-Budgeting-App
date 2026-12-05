# Week 6 Coding Challenge — Submission

## Links

- GitHub repository: https://github.com/ShiyaoLiu641/Week-3---ADHD-Budgeting-App
- Live app: https://week-3-adhd-budgeting-app-three.vercel.app/

## Deliverables

1. Security Research Report (Domain layer)
   - In the repo: [`security/domain-layer-research-report.md`](../security/domain-layer-research-report.md)
   - Slides: [`security/domain-layer-security-slides.pdf`](../security/domain-layer-security-slides.pdf)
   - In Notion: https://app.notion.com/p/42b0aebef1d881178d33cd562ce88c7c
2. PenTest Report
   - In the repo: [`security/pentest-report.md`](../security/pentest-report.md)
   - In Notion (with the PenTest Audit and PenTest Findings tables): https://app.notion.com/p/4220aebef1d8816b9decd206d6404486

The text below is copied word for word from "My Week 6 Submission" on my Week 6 Notion page.

## What I Did

I'm going to use English to explain what I did for the Week 6 penetration test. I did it in multiple layers:

For the first test, in the Supabase SQL editor, I switched to run user A and B, and I found that user A is not able to see what B has, and vice versa.

The second group is on the service layers. I tried to log in with the wrong passcode a lot of times. However, I was still able to log in without being logged, so it failed.

For the next test, 3, in the service layer, I use either a true email that exists and a fake email with the wrong passcode. The error code or the error message is the same, so actually, the test is passed.

But if I register, just now it was logging in, but for registering, if I register with an email that I already registered, it shows "user already registered." That's a fail because it tells hackers that this email has been registered. The hacker is going to use a different set of passcodes, trying to hack in. That's why the test failed.

Actually, this also failed, and it didn't need to send me the link to the emails. I go to the email to confirm, to go back, so it also failed. I think I did it because I wanted to do it faster when I was building it, but now, when I'm using it to test, actually, it didn't pass.

(Claude added, but not remembered by me: In Test 4, I opened the Application tab in the browser developer tools and looked at the two login cookies whose names start with sb-. They had SameSite set to Lax, but HttpOnly and Secure were empty, so page scripts can read them. The test failed.)

Next, the third layer is actually on the presentation layer. I input the Three.js code on the content or the name of the product line on the card. I pretend to be a white hat hacker to see whether it actually runs the code. However, the code didn't run, so I'll say it's partially passed because it only tells me this one passed, so that's why it's partial. (Corrected by Claude: the code was JavaScript, not Three.js. I saved javascript:alert(1) in the link field, not in the name or the notes. The test is partial because the code did not run only because React 19 blocked it. The app itself saved the bad link without checking it, so the protection came from React and not from the app's own rules.)

Test 9 and 10 are run by Claude. (Corrected by Claude: the two Data Source layer tests are Test 7, SQL injection, and Test 8, secrets and keys. Tests 9 and 10 were also checked by Claude, but they are on the Service layer: security response headers and route protection for private pages.) On the data source layer, Claude checked the history, Git history, and found that the .env.local has never been submitted. These two were checked by Claude by reading the code. Also, Claude checked security response headers and other stuff, which are not done by myself.

And also, for the domain layer, in the console, I typed a lot of a very long name into the card, but it turned out that the card layout has been broken, so it failed. In that way, it should only partially show something, or it should go to the next line so that it doesn't overwhelm the card layout.

For test 12, I first change a hidden element in the dev tools, and then I use the SQL editor to change it. However, both are blocked, either first by the service layer or by the database layer.

And for test 13, I checked both the presentation layer on the web page. On the web page, it turns gray, so I'm not able to choose a previous date. However, I was able to use dev tools to change the minimum date. I was able to change that, actually, but the domain layer or the service layer didn't check it, so it actually allowed me to pass. The test has failed.

## What I Learned

This week was pretty intense for me. Claude guided me step by step to do a lot of things. I think there are several things I learned:

1. I thought when I put on a date, the previous date would be grayed out, so users cannot input the date before today. However, when I opened the dev tools, I was actually able to edit the minimum date when I'm creating a card. As a normal user before, I never knew that I could, even though it's the presentation layer, but I opened the dev tool to edit the rules.
2. I need to consider a lot of edge cases because, for example, when users are putting in a card, what if the name is very long so that the layout of the card is broken?
3. I learned that I need to prevent users from using malicious code writing on the normal boxes, so that sometimes the domain layer is going to use this malicious code. For example, on my card, users are going to put in the notes about what product they want to buy. What if it is not a product, but it's a set of malicious code? The domain layer did not decline this, so the test failed. It allowed the website to run the malicious code, but the domain layer did not decline it. (Corrected by Claude: this test was a partial, not a fail, and the code did not actually run, because React 19 blocked it when I clicked the link. The real problem is that the Domain layer accepted and saved the bad link. Also, I tested this with the link field, not the notes.)

To correct the system, I just feel it's very interesting to use the browser developer tools, the dev tools, to edit. Even though it's on the presentation layer, I am able to kind of hack into the surface to do that. And now I understand more about what Morgan is saying: that there are so many different ways to break the system, no matter whether it's from the presentation layer, service layer, or domain layer.
