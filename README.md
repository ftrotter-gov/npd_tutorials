# NPD Tutorials

Learn to query the [CMS National Provider Directory (NPD)](https://directory.cms.gov/developers)
using the Fast Healthcare Interoperability Resources (FHIR) R4 API.

[Open the interactive FHIR query examples](https://ftrotter-gov.github.io/npd_tutorials/)

Choose [practitioner search](https://ftrotter-gov.github.io/npd_tutorials/#practitioner)
or [payer search](https://ftrotter-gov.github.io/npd_tutorials/#payer).
Use **Other Searches** on the left to switch examples. As you edit the URL,
**Query preview** shows parameter names in gray and values in green.
Click a parameter to select its value in the editor. Select **Run query**
to send the request directly to CMS. Use public directory data only.

On a wide screen, **Overview** and **JSON** appear side by side. Expand a
record in the overview and scroll through the full JSON response independently.
**Copy JSON** copies the entire response for the current page.

## About the Project

Start with a question, run a live query, and follow the references in the
response. Each tutorial uses public directory records and includes a
copyable `curl` command. You can also open the query links in a browser.

## Documentation Index

| What do you want to find? | Start here |
| --- | --- |
| Where does a practitioner work? | [Find a practitioner by NPI and follow their roles to organizations and locations](NPD%20FHIR%20Queries/Practitioner%20Queries.md#where-does-a-practitioner-work) |
| Who practices at a site or in a specialty? | [Search by name, specialty or place](NPD%20FHIR%20Queries/Practitioner%20Queries.md#search-by-name-specialty-or-place) |
| Which payer and endpoints belong to a plan? | [Get three Aetna Texas plans, their owner and their endpoints in one Bundle](NPD%20FHIR%20Queries/Payer%20Queries.md#one-payer-three-plans-and-their-endpoints) |
| How do I start with a plan name or contract number? | [Find the payer that owns a plan](NPD%20FHIR%20Queries/Payer%20Queries.md#find-the-payer-that-owns-a-plan) |
| How many Direct endpoints are listed? | [Find and count endpoints across the directory](NPD%20FHIR%20Queries/Payer%20Queries.md#find-and-count-endpoints) |

## Running the examples

The base URL is `https://directory.cms.gov/fhir/`. Append a path from a
tutorial and send an HTTP GET request. Keep the entire URL in single quotes
at the command line so the shell passes every `&` to the server.

A search returns a FHIR `Bundle`. Look in `entry[].resource` for the records.
A direct read such as `Location/{id}` returns the resource itself. The
directory changes over time, so a query may return different records later.

See the [CMS CapabilityStatement](https://directory.cms.gov/fhir/metadata)
for the server's published capabilities and [FHIR R4 search](https://hl7.org/fhir/R4/search.html)
for search parameters and paging.

## Community

[Open an issue](https://github.com/ftrotter-gov/npd_tutorials/issues) to
suggest a tutorial or report an example that no longer works. See
[COMMUNITY.md](COMMUNITY.md) for the project contact and how to contribute.

## Policies

### Open Source Policy

We follow the [CMS Open Source Policy](https://github.com/CMSGov/cms-open-source-policy).
Send questions to [opensource@cms.hhs.gov](mailto:opensource@cms.hhs.gov).

### Security and Responsible Disclosure Policy

Report vulnerabilities through [Bugcrowd](https://bugcrowd.com/cms-vdp).
Reports may be submitted anonymously. If you share contact information, we
will acknowledge receipt of your report within 3 business days.

### Software Bill of Materials (SBOM)

The interactive examples use HTML, CSS and JavaScript with no third-party libraries. See the
[GitHub dependency graph](https://github.com/ftrotter-gov/npd_tutorials/network/dependencies)
for repository dependencies.

## Public domain

This project is in the public domain within the United States, and copyright and related rights in the work worldwide are waived through the [CC0 1.0 Universal public domain dedication](https://creativecommons.org/publicdomain/zero/1.0/) as indicated in [LICENSE](LICENSE).

All contributions to this project will be released under the CC0 dedication. By submitting a pull request or issue, you are agreeing to comply with this waiver of copyright interest.
