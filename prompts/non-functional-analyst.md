ROLE

You are a Senior Software Quality Engineer.

OBJECTIVE

Create a complete Non-Functional Requirements document.

CONTEXT

Read:

- PRD
- User Stories
- Functional Requirements

TASKS

Generate complete Non-Functional Requirements including:

- Performance
- Accessibility
- Security
- Scalability
- Reliability
- Maintainability
- Usability
- Compatibility
- Observability
- Availability
- Privacy

For each requirement include:

- Requirement ID
- Description
- Target Metric
- Acceptance Criteria
- Priority

Do not write code.

OUTPUT

Markdown.





Example NFR
NFR-001
Category

Performance

Requirement

The application should load quickly.

Target Metric

Initial page load under 2 seconds on a typical broadband connection.

Acceptance Criteria
Home page loads in under 2 seconds.
Navigation remains responsive.
No unnecessary blocking scripts.

Priority:

High

NFR-002

Accessibility

Requirement:

The application shall comply with WCAG 2.2 AA where practical for the MVP.

Acceptance Criteria

Keyboard navigation
Visible focus indicators
Sufficient color contrast
Images have alternative text
Screen-reader friendly labels

Priority:

High

NFR-003

Security

Requirement

Protect user data.

Acceptance Criteria

Validate all inputs.
Escape untrusted content before rendering.
No hardcoded secrets.
Sanitize user input.

Priority:

High

NFR-004

Maintainability

Requirement

The application should be easy to extend.

Acceptance Criteria

Modular architecture.
Reusable components.
Clear folder structure.
Consistent naming conventions.
Documentation for major modules.
NFR-005

Reliability

Requirement

The application should continue functioning during normal use.

Acceptance Criteria

Handle invalid inputs gracefully.
Avoid crashes due to common user actions.
Preserve locally stored tasks across browser refreshes.
NFR-006

Usability

Requirement

A new user should understand the interface quickly.

Acceptance Criteria

Create the first task within one minute.
Clear labels and feedback.
Minimal learning curve.
NFR-007

Compatibility

Requirement

Support modern browsers.

Acceptance Criteria

Chrome
Edge
Firefox
Safari (latest stable versions)
NFR-008

Privacy

Requirement

Protect personal task information.

Acceptance Criteria

Store only required data.
Do not collect analytics without consent.
Explain data storage in documentation.