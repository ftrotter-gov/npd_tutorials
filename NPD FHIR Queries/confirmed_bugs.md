# Current confirmed bugs

[All tutorials](../README.md#documentation-index) · [Run the examples](https://ftrotter-gov.github.io/npd_tutorials/#bugs)

These examples use the public CMS National Provider Directory. The observations
below are from December 30, 2026. Run each request again to check current
behavior. Inspect the FHIR `OperationOutcome` in the response even when the
HTTP status is 200.

## ePrior Auth by payer

**Which UnitedHealthcare endpoint accepts an electronic prior authorization submission?**
The [payer feed](https://github.com/ftrotter-gov/CMSPayerEndpointSeed/blob/a05a41ae380d0831452ba76cfb2fabbd126ba0a1/payer_index_files/medicare_advantage/unitedhealthcare_insurance_company/unitedhealthcare_insurance_company_d28831a2-bdf3-5dfd-9f36-7fe36ec7dcca.well_known_payer.json#L66-L68)
identifies one endpoint for Prior Authorization Support (PAS). The directory
returns four endpoints for this payer. The search below restricts `_id` to
those four records and asks for the one with the PAS capability.

[FAIL: The directory ignores the ePrior Auth filter](https://ftrotter-gov.github.io/npd_tutorials/#bugs/eprior-auth)

```bash
curl -sS -H 'Accept: application/fhir+json' \
  'https://directory.cms.gov/fhir/Endpoint?endpoint-capability=davinci_pas_submission_endpoint&_id=15c5c7a7-10b1-44de-a486-f9f0bf5f8148,95da3280-3715-4075-af90-942b16e8cec4,99ef569d-f237-46a1-b97e-cdfdf554c864,a2f8c1a7-fb2b-4d8f-97b0-ccb771fe363b'
```

**Expected once supported.** Only the submission endpoint should match.
The proposed [endpoint capability search](https://github.com/ftrotter-gov/npd_endpoint_types/blob/main/capability/README.md#searching-the-npd)
uses `endpoint-capability` to search the `npd-endpoint-capability` extension.
The FHIR REST connection type alone cannot identify a submission endpoint.

**Observed.** The server returned HTTP 200 with an unknown-parameter warning
and all four Endpoint records. It ignored the capability filter. Adding
`-H 'Prefer: handling=strict'` to the curl command returned HTTP 400 with
`not-supported`. The [directory metadata](https://directory.cms.gov/fhir/metadata)
does not advertise this parameter, and the four records lack the extension.
An unfiltered result does not tell you which services a payer offers.

### Compare the addresses with the payer feed

[WORKAROUND: Match the PAS address to the payer feed](https://ftrotter-gov.github.io/npd_tutorials/#bugs/payer-feed)

```bash
curl -sS -H 'Accept: application/fhir+json' \
  'https://directory.cms.gov/fhir/Organization?name:exact=UNITEDHEALTHCARE%20INSURANCE%20COMPANY&_include=Organization:endpoint'
```

Match each `Endpoint.address` against the payer feed. The tutorial adds the
feed’s labels to **Overview** and leaves **JSON** as returned. PAS and
Documentation Templates and Rules (DTR) share
[one address](https://directory.cms.gov/fhir/Endpoint/15c5c7a7-10b1-44de-a486-f9f0bf5f8148).
Coverage Requirements Discovery (CRD) uses a different address. These
template addresses illustrate discovery only. The queries here read the
directory and never send an authorization request.

## Chained practitioner searches

**Which roles link Tara Romero to a practice location in Nevada?**
A chained search follows references from `PractitionerRole` to
`Practitioner` and `Location`. The expected result is the set of roles
matching all three conditions together.

[ORIGINAL: The reported three-filter search](https://ftrotter-gov.github.io/npd_tutorials/#bugs/chained-search)

```bash
curl -sS -H 'Accept: application/fhir+json' \
  'https://directory.cms.gov/fhir/PractitionerRole?practitioner.family=ROMERO&practitioner.given=TARA&location.address-state=NV&_include=PractitionerRole%3Apractitioner&_include=PractitionerRole%3Aorganization&_include=PractitionerRole%3Alocation'
```

**Originally reported.** The server looked up each chained condition
separately and rejected a lookup with more than 100 intermediate matches
before combining the results. The `not-supported` diagnostic named
`Location.address-state`. A given name or an entire state can exceed that
limit even when very few roles match the combined search. Changing the page
size cannot fix a lookup that stops before paging.

**Observed on December 30.** The exact request above returned HTTP 200
with zero matches. The direct role lookup below returned a role without a
location reference. That role cannot establish a Nevada practice location.
The original error did not recur on this exact request.

### Reproduce the current limit

Remove only `practitioner.given=TARA`. The broader search returned HTTP 400
and a `too-costly` OperationOutcome. This response does not specify a numeric
limit.

[FAIL: The server rejects the ROMERO + NV join](https://ftrotter-gov.github.io/npd_tutorials/#bugs/chained-limit)

```bash
curl -sS -H 'Accept: application/fhir+json' \
  'https://directory.cms.gov/fhir/PractitionerRole?practitioner.family=ROMERO&location.address-state=NV&_include=PractitionerRole%3Apractitioner&_include=PractitionerRole%3Aorganization&_include=PractitionerRole%3Alocation'
```

### Workaround in two steps

**1. Search Practitioner directly.** Apply both name fields to the same
resource. Check the names and addresses to choose the right practitioner
before copying the FHIR `id`.

[WORKAROUND: Step 1. Find the practitioner ID](https://ftrotter-gov.github.io/npd_tutorials/#bugs/find-practitioner)

```bash
curl -sS -H 'Accept: application/fhir+json' \
  'https://directory.cms.gov/fhir/Practitioner?family=ROMERO&given=TARA'
```

**2. Search by reference.** Use the chosen ID in `practitioner`. This
example uses `1063714533`. Include the practitioner, organization and
locations with the roles.

[WORKAROUND: Step 2. Look up roles by ID](https://ftrotter-gov.github.io/npd_tutorials/#bugs/roles-by-id)

```bash
curl -sS -H 'Accept: application/fhir+json' \
  'https://directory.cms.gov/fhir/PractitionerRole?practitioner=1063714533&_include=PractitionerRole:practitioner&_include=PractitionerRole:organization&_include=PractitionerRole:location'
```

For each role, follow its `location[].reference` values to the corresponding
included Location records and keep the role if any has `address.state` equal
to `NV`. Check all pages if needed. If no location is linked, the practice
state is unknown. A practitioner's mailing address cannot establish it.
