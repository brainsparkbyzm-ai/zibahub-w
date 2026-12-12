# Security policy

## Reporting a vulnerability

Please do not publish exploit details, credentials, personal data, or a working proof of concept in a public issue or discussion.

Use GitHub's **Report a vulnerability** option in the repository Security tab when private vulnerability reporting is available. If that option is unavailable, contact ZibaHub through the private Contact page at https://zibahub.vercel.app/contact and title the request **Private security report**. Share only the minimum information needed to reproduce the issue safely.

Do not test against other users' accounts, production data, or third-party services. Do not perform denial-of-service, destructive, or high-volume testing against Production. Use a dedicated isolated staging environment for validation.

## What to include

- Affected URL, API route, component, or dependency.
- Impact and realistic attack preconditions.
- Minimal reproduction steps using synthetic/test data.
- Suggested mitigation, if known.
- A safe way to contact you for follow-up.

Never include passwords, session cookies, access tokens, database URLs, payment data, or other secrets in the report.

## Response and disclosure

ZibaHub will review reports and coordinate follow-up in good faith. Please allow time to assess, reproduce, fix, and verify an issue before public disclosure. A report or acknowledgement is not a guarantee of a specific response time or bounty.

## Scope

The ZibaHub web application and its APIs are in scope. Third-party services, infrastructure outside ZibaHub's control, social engineering, physical attacks, and availability testing against Production are out of scope.
