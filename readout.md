# Cuìdmo website readout

This website is a healthcare information portal called Cuìdmo. It is designed for healthcare staff to search for patient records, review source documents, and learn about the purpose of the system. The entire site is built as a simple static front end using HTML and CSS, with a consistent pink, black, purple, teal, and white visual style. The navigation is fixed at the top, and the footer remains at the bottom of the page.

## Homepage

When you open the home page, the page title is “Cuìdmo - Home.” At the very top is a black navigation bar. On the far left, the brand name appears as “Cuìdmo.” On the right side of the navigation bar there are three links: “SQL Search,” “Sources,” and “About.”

The main content of the homepage is arranged in two columns. On the left side is the primary text area. It begins with the heading “Welcome to the staff portal.” Immediately underneath it is the sentence: “Priotize paitents health while we look after your stored reports.” This sentence is written with a few spelling issues, but the meaning is clear: the system is meant to support patient care while managing stored healthcare reports.

Below that are several labeled sections. The first is “SQL Search,” followed by a paragraph explaining that the dropdowns can be used to get the exact intended patient list and filter patients by name, age, gender, condition, and similar attributes. The next section is “Sources,” and it describes how a user can access the original patient reports alongside the chunks extracted from them. The next section is “About us,” and it invites users to learn about the project and its purpose.

The right side of the homepage contains a large photograph of a healthcare worker or nurse. The image is displayed prominently and takes up a large portion of the page. It is there to visually reinforce the healthcare theme and staffing context of the portal.

At the bottom of the page is the footer, which is black with pink text. It contains the copyright line: “© Cuìdmo 2026” and the line “All rights Reserved.” This footer is consistent across the website.

The overall purpose of the homepage is to act as a landing page or dashboard for the system. It introduces the three main parts of the site: SQL Search, Sources, and About.

## SQL Search page

The next page is the SQL Search page, and the page title is “SQL Search.” It also has the same fixed black navigation bar at the top. The left side of the nav contains the brand name “Cuìdmo.” The right side contains links to “Sources” and “About.”

The main feature on this page is a search form titled “SQL Explorer.” This form is laid out in a grid with two columns. It contains ten fields that allow a staff user to filter patient records and hospital information.

The first field is “Patient ID / MRN,” and it expects a text entry for the patient’s medical record number.

The second field is “Patient name,” and it expects a patient name entry.

The third field is “Gender / sex,” and it is a dropdown with the options “Male,” “Female,” and “Other,” along with a default empty “Select gender” option.

The fourth field is “Age,” and it is a numeric field for entering a patient age.

The fifth field is “Condition / diagnosis,” and it is a wide field meant for entering a medical condition or diagnosis.

The sixth field is “Admission date,” and it uses a date selector.

The seventh field is “Report type,” and it is a dropdown with sample options such as “Lab report,” “Discharge summary,” “Imaging,” and “Consult note.”

The eighth field is “Report date,” and it also uses a date selector.

The ninth field is “Department / ward,” and it expects a free-text entry for the department or ward.

The tenth field is “Admission status,” and it is a dropdown with values including “Admitted,” “Discharged,” “Under observation,” and “Transferred.”

At the bottom of the form there is a button labeled “Search.” This suggests that the user can apply the selected filters and search through patient records or reports. Even though this is a front-end mockup, the form is clearly designed to mimic a real hospital record query interface.

The whole page uses a clean, structured layout and a professional form aesthetic, and it is meant to support healthcare staff in narrowing down patient data by multiple relevant attributes.

## Sources page

The next tab is the Sources page, and the page title is “Sources.” At the top, the fixed black navigation bar appears again with the “Cuìdmo” brand on the left and links to “SQL Search” and “About” on the right.

Under the nav is the page heading “Sources.” This page is designed to show the system’s document sources and search status.

The first visible section is a table. It is titled with the column headings “Connection Status,” “No of files,” “No of chunks,” and “Model used.” In the current state of the site, the data row shows: “Offline,” “0,” “0,” and “None.” This means the source system is not currently connected, there are no files loaded, there are no chunks generated, and no model is currently in use.

Below the table are two sample file cards. The first card is titled “Sample file 1,” and it shows “0 chunks.” There are two buttons underneath: “View PDF” and “View Chunks.” The second card is titled “Sample file 2,” and it also shows “0 chunks,” with the same two buttons: “View PDF” and “View Chunks.”

This page is meant to represent a document management section where the user can review patient files, see how many chunks have been extracted, and inspect the source text or PDFs behind the system. In the current mockup, the table and tiles are placeholders rather than live data.

## About page

The About tab leads to a page titled “About Cuìdmo.” At the top, the fixed black nav bar appears again with the brand name on the left and links to “SQL Search” and “Sources” on the right.

The main section begins with the heading “About Cuìdmo.” After that, the page contains several informational cards.

The first card says, “Making healthcare information easier to access.” It describes Cuìdmo as a healthcare information management and retrieval project built to help healthcare staff navigate stored patient reports, locate relevant records, and explore information extracted from documents.

The second card is titled “Our Purpose.” It explains that healthcare professionals should spend their time focusing on patient care, and that finding and navigating stored reports should not add unnecessary difficulty. It describes the core idea of the project: make healthcare information easier to locate, organise, and inspect.

The third card is titled “What Cuidmo Offers.” It contains a numbered list. The first item is “Patient Record Search,” which says the system uses SQL-based filters to narrow down patient records by available attributes. The second item is “Document and Source Access,” which explains that the original patient reports and extracted text chunks can be viewed together. The third item is “AI-Assisted Information Retrieval,” which explains the system uses retrieval-augmented generation to help users find relevant information in stored documents while maintaining a link to the source material.

The fourth card is titled “Our Approach.” It describes four principles: accessibility, traceability, clarity, and responsible use. Accessibility means information should be easier to find. Traceability means documents and extracted text should remain connected. Clarity means information should be presented through a staff-oriented interface. Responsible use means the system should support clinical judgment instead of replacing it.

The fifth card is titled “Built Around the Staff Workflow.” It says the system brings together patient search, source inspection, and AI-assisted retrieval as part of a broader healthcare information workflow.

The sixth card is titled “Our Vision.” It states that the project aims to make healthcare information easier to navigate, easier to inspect, and more useful to the people responsible for patient care.

After these sections, there is a final small card that reads: “Cuidmo — Supporting better access to healthcare information.” This reinforces the overall mission of the website.

## Website behavior and navigation

The website uses a consistent navigation system across all pages. The brand name “Cuìdmo” is always present at the top-left. The navigation options are always the main pages for the app: SQL Search, Sources, and About. Those links move users between the different sections of the site and help the user understand the overall structure.

The site is intentionally organized as a small informational healthcare dashboard. The homepage acts as a landing page, the SQL Search page acts as the filtering interface, the Sources page acts as the document and chunk overview, and the About page explains the purpose and mission of the project.

## Footer and uniform branding

Each page includes the same footer in the lower section. The footer uses a black background and pink text and includes the copyright statement: “© Cuìdmo 2026” and “All rights Reserved.” This keeps the website visually consistent and reinforces the brand identity across every page.

## Summary

In plain terms, this website is a staff-oriented healthcare information portal built around three main tasks: searching for patient records, inspecting source documents, and learning about the project itself. The homepage is the entry point, the SQL Search page is the record-filtering interface, the Sources page shows file and chunk metadata, and the About page explains the system’s purpose and vision. The site uses a consistent pink-and-black healthcare-themed style and is structured to help hospital staff and project users navigate the application without confusion.
