# Requirements Document

## Introduction

This document specifies the requirements for the Donation/Giving section of the Church Portal. The feature enables church members and visitors to view donation information (QR codes, bank transfer details) and submit donation records through a web form. The system provides a public-facing donation information page and a functional donation submission form that records gifts to the existing `giving_records` database table.

## Glossary

- **Donation_System**: The donation/giving feature subsystem consisting of the donation info page, donation form, and giving log
- **QR_Payment_Code**: A scannable QR code image for payment services (GCash, Maya, etc.)
- **Bank_Transfer_Info**: Text information for bank transfers (account name, number, bank name)
- **Donation_Record**: A database entry in the `giving_records` table representing a single gift
- **Giving_Log**: The administrative view displaying all donation records from the database
- **Payment_Method**: The method used for donation (GCash, Maya, Bank Transfer, Cash, Other)
- **Donor**: A person who makes a donation (may be anonymous or linked to a Member)
- **Reference_Number**: An optional transaction identifier provided by the donor

## Requirements

### Requirement 1: Add Donation Navigation Item

**User Story:** As a church portal user, I want to see a "Donate" navigation item, so that I can easily find donation information and submit donations.

#### Acceptance Criteria

1. THE Navigation_System SHALL display a "Donate" link in the sidebar navigation
2. WHEN the "Donate" navigation item is clicked, THE Navigation_System SHALL route to `/donate`
3. THE Navigation_System SHALL place the "Donate" item in the Administrative Department under the Finance Department sub-section
4. THE Navigation_System SHALL display the "Donate" item to all authenticated users regardless of role
5. IF the user is unauthenticated, THE Navigation_System SHALL NOT display the "Donate" navigation item

### Requirement 2: Display Donation Information Page

**User Story:** As a potential donor, I want to view QR codes and bank transfer details, so that I can choose a payment method and send money.

#### Acceptance Criteria

1. THE Donation_System SHALL display a page titled "Donation & Giving Information"
2. THE Donation_System SHALL display QR_Payment_Codes for GCash and Maya as static images with descriptive alt text (e.g., "GCash QR Code")
3. WHEN a QR_Payment_Code image fails to load, THE Donation_System SHALL display the payment method name as fallback text in place of the image
4. THE Donation_System SHALL display Bank_Transfer_Info including account name, account number, and bank name
5. WHEN the call-to-action button is activated, THE Donation_System SHALL open the donation form without navigating away from the page
6. THE Donation_System SHALL use the existing DepartmentPage layout component for visual consistency
7. THE Donation_System SHALL support dark mode for all displayed information

### Requirement 3: Donation Form Input Fields

**User Story:** As a donor, I want to fill out a donation form with my gift details, so that the church can record my contribution.

#### Acceptance Criteria

1. THE Donation_System SHALL provide an amount input field that accepts positive decimal numbers up to 2 decimal places within the range 0.01 to 999,999,999.99
2. THE Donation_System SHALL provide a payment method selector with options: GCash, Maya, Bank Transfer, Cash, Other
3. THE Donation_System SHALL provide an optional donor name text input field accepting up to 200 characters
4. THE Donation_System SHALL provide an optional reference number text input field accepting up to 100 characters
5. THE Donation_System SHALL provide an optional notes textarea field accepting up to 1000 characters
6. THE Donation_System SHALL provide a date picker field defaulting to the current date and restricting selection to within the past 365 days up to today
7. WHEN the amount field value is zero or negative, THE Donation_System SHALL display a validation error adjacent to the amount field
8. WHEN any field exceeds its maximum character limit, THE Donation_System SHALL display a validation error adjacent to that field
9. WHEN the form has active validation errors, THE Donation_System SHALL prevent form submission
10. THE Donation_System SHALL display field-level validation errors returned from the backend adjacent to their respective fields

### Requirement 4: Donation Form Submission

**User Story:** As a donor, I want to submit my completed donation form, so that my gift is recorded in the church database.

#### Acceptance Criteria

1. WHEN the donation form is submitted with valid data, THE Donation_System SHALL create a Donation_Record in the giving_records table
2. THE Donation_System SHALL set the record type field to "donation"
3. IF the giving_records schema does not include a dedicated payment method column, THE Donation_System SHALL store the payment method value in the notes field
4. THE Donation_System SHALL set the currency_iso field to the authenticated user's active currency setting from the User.currency_iso field
5. IF the authenticated user has role super_admin, head_pastor, or finance_staff, THE Donation_System SHALL set the status field to "approved"; otherwise, THE Donation_System SHALL set the status field to "pending"
6. WHEN the submission succeeds, THE Donation_System SHALL display a success message for at least 3 seconds and reset all form fields to their default values
7. WHEN the submission fails, THE Donation_System SHALL display error messages while retaining all field values the donor had entered

### Requirement 5: Giving Log View for Administrators

**User Story:** As a finance staff member, I want to view a log of all donation records, so that I can track and manage contributions.

#### Acceptance Criteria

1. IF the authenticated user has role super_admin, head_pastor, or finance_staff, THE Donation_System SHALL display a "Giving Log" section on the donation page
2. THE Giving_Log SHALL display donation records in a table format showing: date, donor name (or "Anonymous" when donor name is absent), amount, currency, payment method, and status
3. IF the authenticated user does not have role super_admin, head_pastor, or finance_staff, THE Donation_System SHALL NOT render the Giving Log section
4. WHEN the total count of donation records exceeds 50, THE Giving_Log SHALL paginate results displaying 50 records per page
5. THE Giving_Log SHALL display records ordered by the donation date descending, with ties broken by record creation timestamp descending
6. WHEN the Giving_Log has no records to display, THE Donation_System SHALL show an empty-state message indicating no donations have been recorded
7. WHEN the Giving_Log fails to fetch records from the API, THE Donation_System SHALL display an error message in place of the table without crashing the page

### Requirement 6: Integration with Existing Giving System

**User Story:** As a finance administrator, I want donations submitted through the form to appear in the existing giving reports, so that all contributions are tracked in one place.

#### Acceptance Criteria

1. WHEN a valid Donation_Record is created, THE Donation_System SHALL send a POST request to the existing GivingRecord API endpoint at `/api/giving-records`
2. IF the API create request fails, THE Donation_System SHALL display a submission error message to the donor while retaining all entered form data to allow retry
3. THE Giving_Log SHALL display donation records alongside all other GivingRecord entries, sorted and filtered by the same criteria applied to other record types
4. THE Giving_Log (as defined in Requirement 5) SHALL include donation records by filtering for type = "donation"
5. IF the authenticated user has role super_admin, head_pastor, or finance_staff, THE Dashboard SHALL include donation record amounts in the giving totals grouped by each donation's currency_iso value
6. THE Dashboard SHALL aggregate donation amounts only for records with status = "approved" in its currency-specific totals

### Requirement 7: Static Payment Information Management

**User Story:** As a church administrator, I want to update QR codes and bank details, so that donation information stays current.

#### Acceptance Criteria

1. THE Donation_System SHALL serve QR_Payment_Code images from the frontend public assets directory so they are accessible without a build step
2. THE Donation_System SHALL store Bank_Transfer_Info as static content in the donation page component
3. THE Donation_System SHALL support updating QR_Payment_Code images by replacing files at the documented paths in the public directory without requiring code changes
4. THE Donation_System SHALL support updating Bank_Transfer_Info by editing the donation page component at the documented location
5. THE Donation_System SHALL include code comments identifying the exact file path for each QR_Payment_Code image and the exact location within the component where Bank_Transfer_Info is defined

### Requirement 8: Accessibility and Responsive Design

**User Story:** As a donor using a mobile device or screen reader, I want the donation page to be accessible and mobile-friendly, so that I can donate regardless of my device or abilities.

#### Acceptance Criteria

1. THE Donation_System SHALL comply with WCAG 2.1 AA minimum contrast ratio (4.5:1 for normal text, 3:1 for large text and UI components) for all text and interactive elements in both light and dark modes
2. THE Donation_System SHALL ensure all form fields, buttons, and interactive controls are reachable and operable via keyboard navigation using Tab, Shift+Tab, Enter, and Space keys
3. THE Donation_System SHALL provide ARIA labels for all form inputs that do not have a visible associated label element, and ARIA roles for all landmark regions of the donation page
4. THE Donation_System SHALL render the QR code grid and donation form in a single-column layout on viewports narrower than 640px
5. THE Donation_System SHALL render each QR_Payment_Code image at a minimum of 200×200 CSS pixels on all viewport sizes
6. THE Donation_System SHALL display a visible focus indicator (outline or ring) on all interactive elements when they receive keyboard focus
7. WHEN `prefers-reduced-motion` is active, THE Donation_System SHALL suppress or reduce all CSS transitions and animations on the donation page
8. THE Donation_System SHALL use semantic HTML elements (e.g., `<form>`, `<fieldset>`, `<legend>`, `<button>`) for the donation form structure to support assistive technologies

### Requirement 9: Currency Support

**User Story:** As a donor, I want to submit donations in my local currency, so that my gift amount is recorded accurately.

#### Acceptance Criteria

1. THE Donation_System SHALL read the authenticated user's currency setting from the User.currency_iso field and use it as the currency_iso value for new Donation_Records
2. THE Donation_System SHALL format the amount display using `Intl.NumberFormat` with the locale derived from the user's currency_iso (ISO 4217) code to display the appropriate currency symbol and decimal formatting
3. THE Giving_Log SHALL display the currency_iso code recorded with each donation record
4. THE Donation_System SHALL NOT perform currency conversion — amounts are stored exactly as entered by the donor
5. IF the authenticated user's User.currency_iso field is absent or null, THE Donation_System SHALL default to "PHP" as the fallback currency_iso for new Donation_Records
6. THE Donation_System SHALL reject currency_iso values that are not valid ISO 4217 three-letter codes when constructing the API request payload
