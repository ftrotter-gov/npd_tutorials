# Practitioner queries

[All tutorials](../README.md#documentation-index) · [Payer queries](Payer%20Queries.md)

[Edit and run the practitioner examples in your browser](https://ftrotter-gov.github.io/npd_tutorials/#practitioner)

A practitioner may work for several organizations at different sites.
A `PractitionerRole` connects one practitioner to the organization and
locations for a particular role. Follow the references on each role to
keep those relationships together.

Open any query link to run it, or append the path in the table to
`https://directory.cms.gov/fhir/` and send a GET request.

## Where does a practitioner work?

Start with National Provider Identifier (NPI) `1275520710`. First find the
person, then use their FHIR ID to look up active roles.

| Run a query | Path after `/fhir/` |
| --- | --- |
| [Find a practitioner by NPI](https://directory.cms.gov/fhir/Practitioner?identifier=http://hl7.org/fhir/sid/us-npi%7C1275520710) | `Practitioner?identifier=http://hl7.org/fhir/sid/us-npi%7C1275520710` |
| [Find active roles with organizations and locations](https://directory.cms.gov/fhir/PractitionerRole?practitioner=Practitioner/1275520710&active=true&_include=PractitionerRole:organization&_include=PractitionerRole:location&_count=5) | `PractitionerRole?practitioner=Practitioner/1275520710&active=true&_include=PractitionerRole:organization&_include=PractitionerRole:location&_count=5` |
| [Read one referenced location](https://directory.cms.gov/fhir/Location/881c86bb-2818-4c8a-8012-299a34259c04) | `Location/881c86bb-2818-4c8a-8012-299a34259c04` |
| [Find practitioners at that location](https://directory.cms.gov/fhir/PractitionerRole?location=Location/881c86bb-2818-4c8a-8012-299a34259c04&active=true&_include=PractitionerRole:practitioner&_count=5) | `PractitionerRole?location=Location/881c86bb-2818-4c8a-8012-299a34259c04&active=true&_include=PractitionerRole:practitioner&_count=5` |

1. In the NPI search, find the matching `Practitioner` in `entry[].resource`.
   Copy its `id` into the second query after `practitioner=Practitioner/`.
   This person's ID happens to equal their NPI. Always use the returned ID.
2. For each matching role, follow `organization.reference` and
   `location[].reference` to the included records by resource type and ID.
   Some roles omit one or both fields.
3. The third query reads a site referenced by one of the roles. Use the
   fourth query to find other practitioners at that site.

### Run the active role search

```bash
curl -fsS -G 'https://directory.cms.gov/fhir/PractitionerRole' \
  -H 'Accept: application/fhir+json' \
  -H 'Prefer: handling=strict' \
  --data 'practitioner=Practitioner/1275520710' \
  --data 'active=true' \
  --data '_include=PractitionerRole:organization' \
  --data '_include=PractitionerRole:location' \
  --data '_count=5'
```

The first page contained **five roles, one organization and two locations**
when checked. Several roles can reference the same record. Pair each role
with its own references, even when the included records appear in a different
order.

**Shortcut.** [Get the practitioner and linked roles in one request](https://directory.cms.gov/fhir/Practitioner?identifier=http://hl7.org/fhir/sid/us-npi%7C1275520710&_revinclude=PractitionerRole:practitioner).
This search uses `_revinclude=PractitionerRole:practitioner` to find the roles
that point to the person. It returned one practitioner and 17 roles when
checked. Use the separate role search above to filter by `active=true`
and page through the roles.

## Search by name, specialty or place

| Run a query | Path after `/fhir/` |
| --- | --- |
| [Find Mary Smith in Maryland](https://directory.cms.gov/fhir/Practitioner?family=Smith&given=Mary&address-state=MD&_count=3) | `Practitioner?family=Smith&given=Mary&address-state=MD&_count=3` |
| [Find active cardiovascular disease roles and their practitioners](https://directory.cms.gov/fhir/PractitionerRole?specialty=http://nucc.org/provider-taxonomy%7C207RC0000X&active=true&_include=PractitionerRole:practitioner&_count=5) | `PractitionerRole?specialty=http://nucc.org/provider-taxonomy%7C207RC0000X&active=true&_include=PractitionerRole:practitioner&_count=5` |
| [Find Johns Hopkins organizations in Maryland](https://directory.cms.gov/fhir/Organization?name=Johns%20Hopkins&address-state=MD&_count=4) | `Organization?name=Johns%20Hopkins&address-state=MD&_count=4` |
| [Look up an organization by NPI](https://directory.cms.gov/fhir/Organization?identifier=http://hl7.org/fhir/sid/us-npi%7C1003972530) | `Organization?identifier=http://hl7.org/fhir/sid/us-npi%7C1003972530` |
| [Find active roles and practitioners at an organization](https://directory.cms.gov/fhir/PractitionerRole?organization=Organization/1285826438&active=true&_include=PractitionerRole:practitioner&_count=5) | `PractitionerRole?organization=Organization/1285826438&active=true&_include=PractitionerRole:practitioner&_count=5` |
| [Find an organization’s affiliations and include the primary organizations](https://directory.cms.gov/fhir/OrganizationAffiliation?participating-organization=Organization/1003348327&_include=OrganizationAffiliation:primary-organization&_count=5) | `OrganizationAffiliation?participating-organization=Organization/1003348327&_include=OrganizationAffiliation:primary-organization&_count=5` |
| [Find locations in ZIP code 21287](https://directory.cms.gov/fhir/Location?address-postalcode=21287&_count=2) | `Location?address-postalcode=21287&_count=2` |
| [See an active healthcare service](https://directory.cms.gov/fhir/HealthcareService?active=true&_count=1) | `HealthcareService?active=true&_count=1` |

- **Name.** Several people may share a name. Check identifiers before
  choosing a practitioner.
- **NPI or specialty.** In a token such as `http://nucc.org/provider-taxonomy%7C207RC0000X`,
  `%7C` encodes the separator in `system|value`. In the NPI query, replace
  the digits after `%7C` with another NPI. In the specialty query, replace
  `207RC0000X` with another NUCC taxonomy code.
- **Practice ZIP code.** Search `Location` first, then use the returned
  site ID in the [role search by location](#where-does-a-practitioner-work).

## Read a search response

- **Matches and included records.** `entry[].search.mode` distinguishes
  `match` from `include`. Five matching roles plus five included practitioners
  make ten entries. Count distinct practitioner IDs when counting people.
- **More results.** `_count` limits matches per page. Follow the URL in
  `Bundle.link[]` with `relation` equal to `next` until that link disappears.
  A missing `total` does not mean zero.
- **Warnings.** Check for `OperationOutcome` entries even on HTTP 200.
  A server can warn that it skipped a parameter.

For directory-wide Direct and FHIR endpoint queries, see
[Find and count endpoints](Payer%20Queries.md#find-and-count-endpoints).

Examples checked against the live directory on 29 December 2026 UTC.
Records and counts may change. See the [CMS FHIR R4 CapabilityStatement](https://directory.cms.gov/fhir/metadata)
and [FHIR R4 search](https://hl7.org/fhir/R4/search.html).
